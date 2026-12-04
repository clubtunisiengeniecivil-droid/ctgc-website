-- CTGC Membership Renewal Workflow
-- Local migration: apply manually in Supabase SQL Editor when ready.

CREATE TABLE IF NOT EXISTS public.membership_renewal_requests (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected', 'completed')),
    requested_at timestamptz NOT NULL DEFAULT now(),
    reviewed_at timestamptz,
    reviewed_by uuid REFERENCES auth.users(id),
    admin_note text,
    completed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_renewal_requests_member
    ON public.membership_renewal_requests(member_id, requested_at DESC);

CREATE INDEX IF NOT EXISTS idx_renewal_requests_status
    ON public.membership_renewal_requests(status, requested_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_open_renewal_request_per_member
    ON public.membership_renewal_requests(member_id)
    WHERE status IN ('pending', 'approved');

ALTER TABLE public.membership_renewal_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members view own renewal requests"
    ON public.membership_renewal_requests;

CREATE POLICY "Members view own renewal requests"
    ON public.membership_renewal_requests
    FOR SELECT TO authenticated
    USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Admins manage renewal requests"
    ON public.membership_renewal_requests;

CREATE POLICY "Admins manage renewal requests"
    ON public.membership_renewal_requests
    FOR ALL TO authenticated
    USING ((SELECT public.is_admin()))
    WITH CHECK ((SELECT public.is_admin()));

-- Members submit requests only for their own eligible membership.
CREATE OR REPLACE FUNCTION public.submit_membership_renewal_request()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_member public.members%ROWTYPE;
    v_request_id uuid;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT *
    INTO v_member
    FROM public.members
    WHERE user_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No membership record found';
    END IF;

    IF v_member.status NOT IN ('active', 'expired') THEN
        RAISE EXCEPTION 'Only active or expired memberships can be renewed';
    END IF;

    IF v_member.membership_number IS NULL THEN
        RAISE EXCEPTION 'Membership number is not assigned';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.membership_renewal_requests
        WHERE member_id = v_member.id
          AND status IN ('pending', 'approved')
    ) THEN
        RAISE EXCEPTION 'An open renewal request already exists';
    END IF;

    INSERT INTO public.membership_renewal_requests (member_id, user_id)
    VALUES (v_member.id, auth.uid())
    RETURNING id INTO v_request_id;

    RETURN jsonb_build_object(
        'success', true,
        'request_id', v_request_id,
        'message', 'Renewal request submitted'
    );
END;
$function$;

-- Admin-only queue. Returns request and member details.
CREATE OR REPLACE FUNCTION public.admin_list_membership_renewal_requests()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_result jsonb;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', r.id,
                'member_id', r.member_id,
                'user_id', r.user_id,
                'status', r.status,
                'requested_at', r.requested_at,
                'reviewed_at', r.reviewed_at,
                'reviewed_by', r.reviewed_by,
                'admin_note', r.admin_note,
                'completed_at', r.completed_at,
                'membership_number', m.membership_number,
                'member_status', m.status,
                'expires_at', m.expires_at,
                'full_name', p.full_name,
                'email', u.email
            )
            ORDER BY r.requested_at DESC
        ),
        '[]'::jsonb
    )
    INTO v_result
    FROM public.membership_renewal_requests r
    JOIN public.members m ON m.id = r.member_id
    LEFT JOIN public.profiles p ON p.id = r.user_id
    LEFT JOIN auth.users u ON u.id = r.user_id;

    RETURN v_result;
END;
$function$;

-- Admin approves or rejects a request. Approval means awaiting payment.
CREATE OR REPLACE FUNCTION public.admin_review_membership_renewal_request(
    p_request_id uuid,
    p_decision text,
    p_admin_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_request public.membership_renewal_requests%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    IF p_decision NOT IN ('approved', 'rejected') THEN
        RAISE EXCEPTION 'Invalid review decision';
    END IF;

    SELECT *
    INTO v_request
    FROM public.membership_renewal_requests
    WHERE id = p_request_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Renewal request not found';
    END IF;

    IF v_request.status <> 'pending' THEN
        RAISE EXCEPTION 'Only pending requests can be reviewed';
    END IF;

    UPDATE public.membership_renewal_requests
    SET status = p_decision,
        reviewed_at = now(),
        reviewed_by = auth.uid(),
        admin_note = NULLIF(left(trim(COALESCE(p_admin_note, '')), 2000), ''),
        updated_at = now()
    WHERE id = p_request_id;

    RETURN jsonb_build_object('success', true, 'status', p_decision);
END;
$function$;

-- Payment confirmation and membership renewal are one transaction.
CREATE OR REPLACE FUNCTION public.admin_complete_membership_renewal(
    p_request_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_request public.membership_renewal_requests%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    SELECT *
    INTO v_request
    FROM public.membership_renewal_requests
    WHERE id = p_request_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Renewal request not found';
    END IF;

    IF v_request.status <> 'approved' THEN
        RAISE EXCEPTION 'Only approved requests can be completed';
    END IF;

    -- Existing function independently verifies administrator privileges.
    PERFORM public.renew_membership(v_request.member_id);

    UPDATE public.membership_renewal_requests
    SET status = 'completed',
        completed_at = now(),
        updated_at = now()
    WHERE id = p_request_id;

    RETURN jsonb_build_object('success', true, 'status', 'completed');
END;
$function$;

REVOKE ALL ON FUNCTION public.submit_membership_renewal_request() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_list_membership_renewal_requests() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_review_membership_renewal_request(uuid, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_complete_membership_renewal(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.submit_membership_renewal_request() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_membership_renewal_requests() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_review_membership_renewal_request(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_complete_membership_renewal(uuid) TO authenticated;

-- Tighten direct table access: all writes must use the guarded RPCs.
DROP POLICY IF EXISTS "Admins manage renewal requests"
    ON public.membership_renewal_requests;

CREATE POLICY "Admins view all renewal requests"
    ON public.membership_renewal_requests
    FOR SELECT TO authenticated
    USING ((SELECT public.is_admin()));

REVOKE ALL ON TABLE public.membership_renewal_requests
    FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE public.membership_renewal_requests
    TO authenticated;

-- Members can read only their own latest request.
CREATE OR REPLACE FUNCTION public.get_my_membership_renewal_request()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_result jsonb;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT jsonb_build_object(
        'id', r.id,
        'status', r.status,
        'requested_at', r.requested_at,
        'reviewed_at', r.reviewed_at,
        'admin_note', r.admin_note,
        'completed_at', r.completed_at
    )
    INTO v_result
    FROM public.membership_renewal_requests r
    WHERE r.user_id = auth.uid()
    ORDER BY r.requested_at DESC
    LIMIT 1;

    RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_my_membership_renewal_request()
    FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_my_membership_renewal_request()
    TO authenticated;
