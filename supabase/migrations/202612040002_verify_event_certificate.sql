-- CTGC Event Certificate Verification RPC
-- Aligns database function with /certificates/verify/[code] verification client.

CREATE OR REPLACE FUNCTION public.verify_event_certificate(
  p_verification_code uuid
)
RETURNS TABLE (
  certificate_number text,
  recipient_name text,
  certificate_type text,
  certificate_status text,
  issued_at timestamptz,
  event_title_fr text,
  event_title_en text,
  event_start_date timestamptz,
  event_end_date timestamptz,
  event_location_fr text,
  event_location_en text,
  event_is_online boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT
    c.certificate_number,
    c.recipient_name,
    c.certificate_type,
    c.status AS certificate_status,
    c.issued_at,
    e.title_fr AS event_title_fr,
    e.title_en AS event_title_en,
    e.start_date AS event_start_date,
    e.end_date AS event_end_date,
    e.location_fr AS event_location_fr,
    e.location_en AS event_location_en,
    COALESCE(e.is_online, false) AS event_is_online
  FROM public.event_certificates AS c
  JOIN public.event_registrations AS r
    ON r.id = c.registration_id
  JOIN public.events AS e
    ON e.id = r.event_id
  WHERE c.verification_code = p_verification_code;
$function$;

REVOKE ALL ON FUNCTION public.verify_event_certificate(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_event_certificate(uuid) TO anon, authenticated;
