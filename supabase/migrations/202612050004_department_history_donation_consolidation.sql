-- ============================================================================
-- CTGC department assignment history and donation consolidation
-- Migration: 202612050004
--
-- Effects:
-- 1. Adds get_department_assignment_history().
-- 2. Adds donation metadata columns to financial_transactions.
-- 3. Migrates legacy donations without deleting them.
-- 4. Replaces submit_donation() so all future submissions use
--    financial_transactions.
-- ============================================================================

BEGIN;

-- ============================================================================
-- PART A: DEPARTMENT ASSIGNMENT HISTORY
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_department_assignment_history(
  p_department_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_result jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Organization-wide history is restricted to administrators.
  IF p_department_id IS NULL AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  -- A department-specific request is available to administrators and the
  -- head of that department.
  IF p_department_id IS NOT NULL
     AND NOT public.is_admin()
     AND NOT public.is_department_head_of(p_department_id) THEN
    RAISE EXCEPTION 'Access denied for this department';
  END IF;

  IF p_department_id IS NOT NULL
     AND NOT EXISTS (
       SELECT 1
       FROM public.departments d
       WHERE d.id = p_department_id
     ) THEN
    RAISE EXCEPTION 'Department not found';
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'assignment_id', h.assignment_id,
        'id', h.assignment_id,
        'department_id', h.department_id,
        'department_name_en', h.department_name_en,
        'department_name_fr', h.department_name_fr,
        'member_id', h.member_id,
        'full_name', h.full_name,
        'membership_number', h.membership_number,
        'position_id', h.position_id,
        'position_code', h.position_code,
        'position_name_en', h.position_name_en,
        'position_name_fr', h.position_name_fr,
        'is_leadership', h.is_leadership,
        'start_date', h.start_date,
        'end_date', h.end_date,
        'is_primary', h.is_primary,
        'notes', h.notes,
        'assigned_by', h.assigned_by,
        'assigned_by_name', h.assigned_by_name,
        'created_at', h.created_at,
        'status', CASE
          WHEN h.end_date IS NULL OR h.end_date >= CURRENT_DATE
            THEN 'active'
          ELSE 'ended'
        END
      )
      ORDER BY h.start_date DESC, h.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_result
  FROM (
    SELECT
      ta.id AS assignment_id,
      ta.department_id,
      d.name_en AS department_name_en,
      d.name_fr AS department_name_fr,
      ta.member_id,
      COALESCE(
        NULLIF(btrim(member_profile.full_name), ''),
        'Unnamed member'
      ) AS full_name,
      m.membership_number,
      ta.position_id,
      pos.code AS position_code,
      pos.name_en AS position_name_en,
      pos.name_fr AS position_name_fr,
      pos.is_leadership,
      ta.start_date,
      ta.end_date,
      ta.is_primary,
      ta.notes,
      ta.assigned_by,
      NULLIF(btrim(assigner_profile.full_name), '') AS assigned_by_name,
      ta.created_at
    FROM public.team_assignments ta
    LEFT JOIN public.departments d
      ON d.id = ta.department_id
    JOIN public.members m
      ON m.id = ta.member_id
    LEFT JOIN public.profiles member_profile
      ON member_profile.id = m.user_id
    JOIN public.positions pos
      ON pos.id = ta.position_id
    LEFT JOIN public.profiles assigner_profile
      ON assigner_profile.id = ta.assigned_by
    WHERE
      p_department_id IS NULL
      OR ta.department_id = p_department_id
  ) h;

  RETURN v_result;
END;
$function$;

ALTER FUNCTION public.get_department_assignment_history(uuid)
  OWNER TO postgres;

REVOKE ALL
  ON FUNCTION public.get_department_assignment_history(uuid)
  FROM PUBLIC;

GRANT EXECUTE
  ON FUNCTION public.get_department_assignment_history(uuid)
  TO authenticated;

-- ============================================================================
-- PART B: FINANCIAL TRANSACTION DONATION METADATA
-- ============================================================================

ALTER TABLE public.financial_transactions
  ADD COLUMN IF NOT EXISTS donor_email text;

ALTER TABLE public.financial_transactions
  ADD COLUMN IF NOT EXISTS donor_message text;

ALTER TABLE public.financial_transactions
  ADD COLUMN IF NOT EXISTS legacy_donation_id uuid;

CREATE UNIQUE INDEX IF NOT EXISTS
  financial_transactions_legacy_donation_id_key
ON public.financial_transactions (legacy_donation_id)
WHERE legacy_donation_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS
  financial_transactions_donor_email_idx
ON public.financial_transactions (lower(donor_email))
WHERE donor_email IS NOT NULL
  AND transaction_type = 'donation';

COMMENT ON COLUMN public.financial_transactions.legacy_donation_id IS
  'ID of the source row in the legacy donations table. Used to prevent duplicate migration.';

-- ============================================================================
-- PART C: MIGRATE LEGACY DONATIONS
--
-- The old rows remain in public.donations. This only copies rows that have not
-- already been copied.
-- ============================================================================

INSERT INTO public.financial_transactions (
  transaction_type,
  direction,
  amount,
  currency,
  category,
  description,
  payment_method,
  donor_name,
  donor_email,
  donor_message,
  is_anonymous,
  member_id,
  transaction_date,
  recorded_by,
  verification_status,
  donor_type,
  recognition_type,
  public_name,
  campaign_label,
  campaign_id,
  legacy_donation_id,
  created_at,
  updated_at
)
SELECT
  'donation',
  'income',
  d.amount,
  'TND',
  'Donation',
  NULLIF(btrim(d.donor_message), ''),
  COALESCE(NULLIF(btrim(d.payment_method), ''), 'manual'),
  NULLIF(btrim(d.donor_name), ''),
  NULLIF(lower(btrim(d.donor_email)), ''),
  NULLIF(btrim(d.donor_message), ''),
  COALESCE(d.is_anonymous, false),
  (
    SELECT m.id
    FROM public.members m
    WHERE m.user_id = d.donor_user_id
    LIMIT 1
  ),
  COALESCE(d.created_at::date, CURRENT_DATE),
  d.verified_by,
  CASE d.payment_status
    WHEN 'verified' THEN 'confirmed'
    WHEN 'confirmed' THEN 'confirmed'
    WHEN 'rejected' THEN 'rejected'
    WHEN 'refunded' THEN 'refunded'
    ELSE 'pending'
  END,
  CASE
    WHEN d.donor_type = 'corporate' THEN 'corporate'
    ELSE 'individual'
  END,
  CASE
    WHEN COALESCE(d.is_anonymous, false) THEN 'anonymous'
    WHEN COALESCE(d.hide_amount, false) THEN 'name_only'
    ELSE 'name_amount'
  END,
  CASE
    WHEN COALESCE(d.is_anonymous, false) THEN NULL
    ELSE NULLIF(btrim(d.donor_name), '')
  END,
  dc.title_en,
  d.campaign_id,
  d.id,
  COALESCE(d.created_at, now()),
  COALESCE(d.updated_at, d.created_at, now())
FROM public.donations d
LEFT JOIN public.donation_campaigns dc
  ON dc.id = d.campaign_id
WHERE NOT EXISTS (
  SELECT 1
  FROM public.financial_transactions ft
  WHERE ft.legacy_donation_id = d.id
);

-- ============================================================================
-- PART D: REPLACE PUBLIC DONATION SUBMISSION
--
-- The function signature remains unchanged, so the current form can continue
-- calling submit_donation().
-- ============================================================================

CREATE OR REPLACE FUNCTION public.submit_donation(
  p_campaign_id uuid,
  p_donor_name text,
  p_donor_email text,
  p_donor_type text,
  p_amount numeric,
  p_payment_method text DEFAULT 'manual',
  p_is_anonymous boolean DEFAULT false,
  p_hide_amount boolean DEFAULT false,
  p_donor_message text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_campaign public.donation_campaigns%ROWTYPE;
  v_transaction_id uuid;
  v_member_id uuid;
  v_name text;
  v_email text;
  v_message text;
  v_payment_method text;
  v_recognition_type text;
  v_recent_submissions integer;
BEGIN
  v_name := NULLIF(btrim(p_donor_name), '');
  v_email := lower(NULLIF(btrim(p_donor_email), ''));
  v_message := NULLIF(btrim(p_donor_message), '');
  v_payment_method := COALESCE(
    NULLIF(btrim(p_payment_method), ''),
    'manual'
  );

  IF v_name IS NULL
     OR char_length(v_name) < 2
     OR char_length(v_name) > 150 THEN
    RAISE EXCEPTION 'Donor name must contain between 2 and 150 characters';
  END IF;

  IF v_email IS NULL
     OR char_length(v_email) > 254
     OR v_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' THEN
    RAISE EXCEPTION 'A valid donor email address is required';
  END IF;

  IF p_donor_type NOT IN ('individual', 'corporate') THEN
    RAISE EXCEPTION 'Invalid donor type';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 OR p_amount > 1000000 THEN
    RAISE EXCEPTION 'Donation amount must be greater than zero';
  END IF;

  IF char_length(v_payment_method) > 100 THEN
    RAISE EXCEPTION 'Payment method is too long';
  END IF;

  IF v_message IS NOT NULL AND char_length(v_message) > 2000 THEN
    RAISE EXCEPTION 'Donor message cannot exceed 2,000 characters';
  END IF;

  IF p_campaign_id IS NOT NULL THEN
    SELECT *
    INTO v_campaign
    FROM public.donation_campaigns
    WHERE id = p_campaign_id
    FOR SHARE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Donation campaign not found';
    END IF;

    IF v_campaign.status <> 'open' THEN
      RAISE EXCEPTION 'This donation campaign is not open';
    END IF;

    IF CURRENT_DATE < v_campaign.starts_at
       OR CURRENT_DATE > v_campaign.ends_at THEN
      RAISE EXCEPTION 'This donation campaign is outside its active dates';
    END IF;
  END IF;

  -- Basic abuse control: at most three submissions from the same email
  -- within one hour. These are pending contribution records, not payments.
  SELECT count(*)
  INTO v_recent_submissions
  FROM public.financial_transactions ft
  WHERE ft.transaction_type = 'donation'
    AND lower(ft.donor_email) = v_email
    AND ft.created_at >= now() - interval '1 hour';

  IF v_recent_submissions >= 3 THEN
    RAISE EXCEPTION
      'Too many recent donation submissions. Please try again later';
  END IF;

  IF auth.uid() IS NOT NULL THEN
    SELECT m.id
    INTO v_member_id
    FROM public.members m
    WHERE m.user_id = auth.uid()
    LIMIT 1;
  END IF;

  v_recognition_type := CASE
    WHEN COALESCE(p_is_anonymous, false) THEN 'anonymous'
    WHEN COALESCE(p_hide_amount, false) THEN 'name_only'
    ELSE 'name_amount'
  END;

  INSERT INTO public.financial_transactions (
    transaction_type,
    direction,
    amount,
    currency,
    category,
    description,
    payment_method,
    reference_number,
    donor_name,
    donor_email,
    donor_message,
    is_anonymous,
    member_id,
    transaction_date,
    recorded_by,
    verification_status,
    donor_type,
    recognition_type,
    public_name,
    campaign_label,
    campaign_id
  )
  VALUES (
    'donation',
    'income',
    p_amount,
    'TND',
    'Donation',
    v_message,
    v_payment_method,
    NULL,
    v_name,
    v_email,
    v_message,
    COALESCE(p_is_anonymous, false),
    v_member_id,
    CURRENT_DATE,
    auth.uid(),
    'pending',
    p_donor_type,
    v_recognition_type,
    CASE
      WHEN v_recognition_type = 'anonymous' THEN NULL
      ELSE v_name
    END,
    CASE
      WHEN p_campaign_id IS NULL THEN NULL
      ELSE v_campaign.title_en
    END,
    p_campaign_id
  )
  RETURNING id INTO v_transaction_id;

  RETURN jsonb_build_object(
    'success', true,
    'donation_id', v_transaction_id,
    'transaction_id', v_transaction_id,
    'verification_status', 'pending',
    'message',
      'Your contribution was submitted and is awaiting payment verification.'
  );
END;
$function$;

ALTER FUNCTION public.submit_donation(
  uuid,
  text,
  text,
  text,
  numeric,
  text,
  boolean,
  boolean,
  text
) OWNER TO postgres;

REVOKE ALL ON FUNCTION public.submit_donation(
  uuid,
  text,
  text,
  text,
  numeric,
  text,
  boolean,
  boolean,
  text
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.submit_donation(
  uuid,
  text,
  text,
  text,
  numeric,
  text,
  boolean,
  boolean,
  text
) TO anon, authenticated;

-- ============================================================================
-- PART E: MARK THE OLD MODEL AS LEGACY
-- ============================================================================

COMMENT ON TABLE public.donations IS
  'Legacy donation records. New submissions are stored in financial_transactions. Do not drop until migration results and backups are verified.';

COMMENT ON FUNCTION public.admin_get_donation_summary() IS
  'Legacy donation summary. Current pages should use financial_transactions-based reporting.';

COMMENT ON FUNCTION public.admin_verify_donation(uuid, text) IS
  'Legacy verification function. Current administration uses financial_transactions verification.';

COMMIT;