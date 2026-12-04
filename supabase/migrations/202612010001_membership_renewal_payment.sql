
BEGIN;

-- ============================================================
-- CTGC — MEMBERSHIP RENEWAL PAYMENT INTEGRATION
-- ============================================================

-- 1. Link each completed renewal request to its payment.
ALTER TABLE public.membership_renewal_requests
ADD COLUMN IF NOT EXISTS payment_transaction_id uuid;

-- Ensure one payment cannot be linked to multiple renewals.
CREATE UNIQUE INDEX IF NOT EXISTS
  membership_renewal_requests_payment_transaction_uidx
ON public.membership_renewal_requests (payment_transaction_id)
WHERE payment_transaction_id IS NOT NULL;

-- Add foreign key safely.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'membership_renewal_requests_payment_transaction_fkey'
      AND conrelid = 'public.membership_renewal_requests'::regclass
  ) THEN
    ALTER TABLE public.membership_renewal_requests
    ADD CONSTRAINT membership_renewal_requests_payment_transaction_fkey
    FOREIGN KEY (payment_transaction_id)
    REFERENCES public.financial_transactions(id)
    ON DELETE RESTRICT;
  END IF;
END;
$$;

-- 2. Remove the old completion function to prevent bypassing payment.
DROP FUNCTION IF EXISTS public.admin_complete_membership_renewal(uuid);

-- 3. Create the payment-integrated completion function.
CREATE OR REPLACE FUNCTION public.admin_complete_membership_renewal(
  p_request_id uuid,
  p_amount numeric,
  p_payment_method text,
  p_reference_number text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request public.membership_renewal_requests%ROWTYPE;
  v_member public.members%ROWTYPE;
  v_transaction_id uuid;
  v_membership_number text;
  v_new_expiry date;
  v_period_start date;
  v_period_end date;
  v_reference text;
  v_payment_method text;
BEGIN
  -- Admin authorization.
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: administrator privileges required';
  END IF;

  -- Validate payment details.
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero';
  END IF;

  v_payment_method := NULLIF(trim(p_payment_method), '');
  v_reference := NULLIF(trim(p_reference_number), '');

  IF v_payment_method IS NULL THEN
    RAISE EXCEPTION 'Payment method is required';
  END IF;

  IF v_reference IS NULL THEN
    RAISE EXCEPTION 'Payment reference is required';
  END IF;

  IF length(v_payment_method) > 100 THEN
    RAISE EXCEPTION 'Payment method is too long';
  END IF;

  IF length(v_reference) > 150 THEN
    RAISE EXCEPTION 'Payment reference is too long';
  END IF;

  -- Resolve member ID before locking, then lock member first.
  SELECT member_id
  INTO v_request.member_id
  FROM public.membership_renewal_requests
  WHERE id = p_request_id;

  IF v_request.member_id IS NULL THEN
    RAISE EXCEPTION 'Renewal request not found';
  END IF;

  SELECT *
  INTO v_member
  FROM public.members
  WHERE id = v_request.member_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Member not found';
  END IF;

  -- Lock the renewal request.
  SELECT *
  INTO v_request
  FROM public.membership_renewal_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Renewal request not found';
  END IF;

  IF v_request.status <> 'approved' THEN
    RAISE EXCEPTION 'Only approved renewal requests can be completed';
  END IF;

  IF v_request.payment_transaction_id IS NOT NULL THEN
    RAISE EXCEPTION 'This renewal already has a payment transaction';
  END IF;

  IF v_member.status NOT IN ('active', 'expired') THEN
    RAISE EXCEPTION 'Only active or expired memberships can be renewed';
  END IF;

  IF v_member.membership_number IS NULL THEN
    RAISE EXCEPTION 'Member has no membership number';
  END IF;

  -- Reject reused payment references.
  IF EXISTS (
    SELECT 1
    FROM public.financial_transactions
    WHERE reference_number = v_reference
  ) THEN
    RAISE EXCEPTION 'This payment reference already exists';
  END IF;

  -- Calculate the renewed membership period.
  IF v_member.expires_at IS NOT NULL
     AND v_member.expires_at >= CURRENT_DATE THEN
    v_period_start := v_member.expires_at + 1;
  ELSE
    v_period_start := CURRENT_DATE;
  END IF;

  v_period_end := (v_period_start + interval '12 months')::date - 1;

  -- Renew the membership using the existing trusted function.
  SELECT membership_number, expires_at
  INTO v_membership_number, v_new_expiry
  FROM public.renew_membership(v_member.id);

  -- Record the confirmed membership payment.
  INSERT INTO public.financial_transactions (
    transaction_type,
    direction,
    amount,
    currency,
    category,
    description,
    payment_method,
    reference_number,
    member_id,
    transaction_date,
    recorded_by,
    membership_period_start,
    membership_period_end,
    verification_status,
    donor_type,
    recognition_type
  )
  VALUES (
    'membership_fee',
    'income',
    p_amount,
    'TND',
    'membership_fee',
    'CTGC membership renewal - ' || v_membership_number,
    v_payment_method,
    v_reference,
    v_member.id,
    CURRENT_DATE,
    auth.uid(),
    v_period_start,
    v_period_end,
    'confirmed',
    'individual',
    'name_only'
  )
  RETURNING id INTO v_transaction_id;

  -- Complete the renewal request and attach the transaction.
  UPDATE public.membership_renewal_requests
  SET
    status = 'completed',
    payment_transaction_id = v_transaction_id,
    completed_at = now(),
    updated_at = now()
  WHERE id = p_request_id;

  RETURN jsonb_build_object(
    'success', true,
    'request_id', p_request_id,
    'member_id', v_member.id,
    'membership_number', v_membership_number,
    'expires_at', v_new_expiry,
    'payment_transaction_id', v_transaction_id,
    'amount', p_amount,
    'currency', 'TND',
    'payment_method', v_payment_method,
    'reference_number', v_reference
  );
END;
$$;

-- 4. Restrict execution to authenticated users.
REVOKE ALL ON FUNCTION public.admin_complete_membership_renewal(
  uuid, numeric, text, text
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.admin_complete_membership_renewal(
  uuid, numeric, text, text
) TO authenticated;

COMMIT;
