-- CTGC Department Leader Workspace
-- Adds scoped department-head access without granting global administration rights.
-- Apply this migration to the CTGC Supabase project before using the new route.

CREATE OR REPLACE FUNCTION public.is_department_head_of(p_department_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT
    p_department_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.team_assignments AS ta
      JOIN public.members AS m
        ON m.id = ta.member_id
      JOIN public.positions AS pos
        ON pos.id = ta.position_id
      JOIN public.departments AS d
        ON d.id = ta.department_id
      WHERE m.user_id = (SELECT auth.uid())
        AND m.status = 'active'
        AND ta.department_id = p_department_id
        AND pos.code = 'department_head'
        AND pos.is_active = true
        AND d.is_active = true
        AND ta.start_date <= ((now() AT TIME ZONE 'Africa/Tunis')::date)
        AND (ta.end_date IS NULL OR ta.end_date >= ((now() AT TIME ZONE 'Africa/Tunis')::date))
    );
$function$;

REVOKE ALL ON FUNCTION public.is_department_head_of(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_department_head_of(uuid) TO authenticated;

-- Department heads may read only the department(s) they currently lead.
DROP POLICY IF EXISTS department_heads_view_managed_departments ON public.departments;
CREATE POLICY department_heads_view_managed_departments
  ON public.departments
  FOR SELECT
  TO authenticated
  USING (public.is_department_head_of(id));

-- Department heads may read assignment records belonging to their own department(s).
-- Writes are intentionally routed through the validated SECURITY DEFINER RPCs below.
DROP POLICY IF EXISTS department_heads_view_own_team_assignments ON public.team_assignments;
CREATE POLICY department_heads_view_own_team_assignments
  ON public.team_assignments
  FOR SELECT
  TO authenticated
  USING (
    department_id IS NOT NULL
    AND public.is_department_head_of(department_id)
  );

CREATE OR REPLACE FUNCTION public.get_my_department_workspace()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_today date := ((now() AT TIME ZONE 'Africa/Tunis')::date);
  v_departments jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT COALESCE(jsonb_agg(department_row.payload ORDER BY department_row.name_en), '[]'::jsonb)
    INTO v_departments
  FROM (
    SELECT
      d.name_en,
      jsonb_build_object(
        'id', d.id,
        'name_en', d.name_en,
        'name_fr', d.name_fr,
        'slug', d.slug,
        'description_en', d.description_en,
        'description_fr', d.description_fr,
        'team', (
          SELECT COALESCE(
            jsonb_agg(
              jsonb_build_object(
                'assignment_id', team_row.assignment_id,
                'member_id', team_row.member_id,
                'full_name', team_row.full_name,
                'membership_number', team_row.membership_number,
                'position_name_en', team_row.position_name_en,
                'start_date', team_row.start_date
              ) ORDER BY team_row.full_name
            ),
            '[]'::jsonb
          )
          FROM (
            SELECT
              ta.id AS assignment_id,
              m.id AS member_id,
              COALESCE(NULLIF(btrim(pr.full_name), ''), 'Unnamed member') AS full_name,
              m.membership_number,
              pos.name_en AS position_name_en,
              ta.start_date
            FROM public.team_assignments AS ta
            JOIN public.members AS m ON m.id = ta.member_id
            JOIN public.positions AS pos ON pos.id = ta.position_id
            LEFT JOIN public.profiles AS pr ON pr.id = m.user_id
            WHERE ta.department_id = d.id
              AND pos.code = 'department_member'
              AND pos.is_active = true
              AND m.status = 'active'
              AND ta.start_date <= v_today
              AND (ta.end_date IS NULL OR ta.end_date >= v_today)
          ) AS team_row
        ),
        'candidates', (
          SELECT COALESCE(
            jsonb_agg(
              jsonb_build_object(
                'member_id', candidate_row.member_id,
                'full_name', candidate_row.full_name,
                'membership_number', candidate_row.membership_number
              ) ORDER BY candidate_row.full_name
            ),
            '[]'::jsonb
          )
          FROM (
            SELECT
              m.id AS member_id,
              COALESCE(NULLIF(btrim(pr.full_name), ''), 'Unnamed member') AS full_name,
              m.membership_number
            FROM public.members AS m
            LEFT JOIN public.profiles AS pr ON pr.id = m.user_id
            WHERE m.status = 'active'
              AND NOT EXISTS (
                SELECT 1
                FROM public.team_assignments AS ta
                WHERE ta.member_id = m.id
                  AND ta.department_id = d.id
                  AND ta.start_date <= v_today
                  AND (ta.end_date IS NULL OR ta.end_date >= v_today)
              )
            ORDER BY COALESCE(NULLIF(btrim(pr.full_name), ''), 'Unnamed member')
            LIMIT 100
          ) AS candidate_row
        )
      ) AS payload
    FROM public.departments AS d
    WHERE d.is_active = true
      AND public.is_department_head_of(d.id)
  ) AS department_row;

  RETURN jsonb_build_object('departments', COALESCE(v_departments, '[]'::jsonb));
END;
$function$;

REVOKE ALL ON FUNCTION public.get_my_department_workspace() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_department_workspace() TO authenticated;

CREATE OR REPLACE FUNCTION public.assign_department_member(
  p_department_id uuid,
  p_member_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_today date := ((now() AT TIME ZONE 'Africa/Tunis')::date);
  v_position_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Authentication required.');
  END IF;

  IF NOT public.is_department_head_of(p_department_id) THEN
    RETURN jsonb_build_object('success', false, 'message', 'You are not authorized to manage this department.');
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.members AS m
    WHERE m.id = p_member_id
      AND m.status = 'active'
  ) THEN
    RETURN jsonb_build_object('success', false, 'message', 'Only active CTGC members can be assigned.');
  END IF;

  SELECT pos.id
    INTO v_position_id
  FROM public.positions AS pos
  WHERE pos.code = 'department_member'
    AND pos.is_active = true
  LIMIT 1;

  IF v_position_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'The department member position is not configured.');
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.team_assignments AS ta
    WHERE ta.member_id = p_member_id
      AND ta.department_id = p_department_id
      AND ta.start_date <= v_today
      AND (ta.end_date IS NULL OR ta.end_date >= v_today)
  ) THEN
    RETURN jsonb_build_object('success', false, 'message', 'This member already belongs to this department.');
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.team_assignments AS ta
    WHERE ta.member_id = p_member_id
      AND ta.department_id = p_department_id
      AND ta.position_id = v_position_id
      AND ta.end_date IS NULL
  ) THEN
    RETURN jsonb_build_object('success', false, 'message', 'This member already has an open assignment in this department.');
  END IF;

  INSERT INTO public.team_assignments (
    member_id,
    department_id,
    position_id,
    start_date,
    end_date,
    is_primary,
    assigned_by
  ) VALUES (
    p_member_id,
    p_department_id,
    v_position_id,
    v_today,
    NULL,
    false,
    auth.uid()
  );

  RETURN jsonb_build_object('success', true, 'message', 'Member added to your department.');
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('success', false, 'message', 'An active or scheduled assignment already exists for this member.');
END;
$function$;

REVOKE ALL ON FUNCTION public.assign_department_member(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.assign_department_member(uuid, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.end_department_member_assignment(p_assignment_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_department_id uuid;
  v_start_date date;
  v_end_date date;
  v_position_code text;
  v_today date := ((now() AT TIME ZONE 'Africa/Tunis')::date);
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Authentication required.');
  END IF;

  SELECT ta.department_id, ta.start_date, ta.end_date, pos.code
    INTO v_department_id, v_start_date, v_end_date, v_position_code
  FROM public.team_assignments AS ta
  JOIN public.positions AS pos ON pos.id = ta.position_id
  WHERE ta.id = p_assignment_id
  FOR UPDATE OF ta;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Assignment not found.');
  END IF;

  IF v_position_code <> 'department_member'
     OR v_department_id IS NULL
     OR NOT public.is_department_head_of(v_department_id) THEN
    RETURN jsonb_build_object('success', false, 'message', 'You are not authorized to end this assignment.');
  END IF;

  IF v_start_date > v_today THEN
    RETURN jsonb_build_object('success', false, 'message', 'A future assignment cannot be ended before its start date.');
  END IF;

  IF v_end_date IS NOT NULL AND v_end_date < v_today THEN
    RETURN jsonb_build_object('success', false, 'message', 'This assignment has already ended.');
  END IF;

  UPDATE public.team_assignments
  SET end_date = v_today
  WHERE id = p_assignment_id;

  RETURN jsonb_build_object('success', true, 'message', 'Department assignment ended.');
END;
$function$;

REVOKE ALL ON FUNCTION public.end_department_member_assignment(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.end_department_member_assignment(uuid) TO authenticated;
