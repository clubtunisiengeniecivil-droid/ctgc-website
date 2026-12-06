-- Admin view of job applications, with applicant details.
CREATE OR REPLACE FUNCTION public.admin_list_job_applications(
  p_listing_id uuid DEFAULT NULL,
  p_status text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_result jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(a) ORDER BY a.created_at DESC), '[]'::jsonb)
  INTO v_result
  FROM (
    SELECT
      ja.id,
      ja.listing_id,
      ja.full_name,
      ja.email,
      ja.phone,
      ja.cv_path,
      ja.cover_note,
      ja.status,
      ja.created_at,
      jl.title        AS listing_title,
      jl.company_name AS listing_company
    FROM public.job_applications ja
    JOIN public.job_listings jl ON jl.id = ja.listing_id
    WHERE (p_listing_id IS NULL OR ja.listing_id = p_listing_id)
      AND (p_status IS NULL OR ja.status = p_status)
    ORDER BY ja.created_at DESC
    LIMIT 200
  ) a;

  RETURN v_result;
END;
$$;

ALTER FUNCTION public.admin_list_job_applications(uuid, text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.admin_list_job_applications(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_job_applications(uuid, text) TO authenticated;

-- Admin changes an application's status.
CREATE OR REPLACE FUNCTION public.admin_set_job_application_status(
  p_application_id uuid,
  p_status text
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO ''
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  IF p_status NOT IN ('submitted','viewed','shortlisted','rejected','withdrawn') THEN
    RAISE EXCEPTION 'Invalid status';
  END IF;

  UPDATE public.job_applications
  SET status = p_status
  WHERE id = p_application_id;
END;
$$;

ALTER FUNCTION public.admin_set_job_application_status(uuid, text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.admin_set_job_application_status(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_job_application_status(uuid, text) TO authenticated;