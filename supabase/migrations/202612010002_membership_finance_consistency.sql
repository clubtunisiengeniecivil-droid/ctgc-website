
BEGIN;

-- =========================================================
-- 1. MANUAL MEMBERSHIP PAYMENT
-- Annual fee: 30 TND
-- Membership period end: inclusive
-- Verification: explicitly confirmed
-- =========================================================

CREATE OR REPLACE FUNCTION public.admin_record_membership_payment(
    p_member_id uuid,
    p_amount numeric DEFAULT 30,
    p_period_start date DEFAULT CURRENT_DATE,
    p_period_end date DEFAULT (
        (CURRENT_DATE + INTERVAL '1 year')::date - 1
    ),
    p_payment_method text DEFAULT 'cash',
    p_reference_number text DEFAULT NULL,
    p_transaction_date date DEFAULT CURRENT_DATE,
    p_description text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_transaction_id uuid;
    v_membership_number text;
    v_existing_expires_at date;
    v_payment_method text;
    v_reference text;
BEGIN
    -- Authorization
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    -- Annual fee validation
    IF p_amount IS NULL OR p_amount <> 30 THEN
        RAISE EXCEPTION
            'The annual CTGC membership fee must be exactly 30 TND';
    END IF;

    -- Payment method and reference validation
    v_payment_method := NULLIF(btrim(p_payment_method), '');
    v_reference := NULLIF(btrim(p_reference_number), '');

    IF v_payment_method IS NULL THEN
        RAISE EXCEPTION 'Payment method is required';
    END IF;

    IF length(v_payment_method) > 100 THEN
        RAISE EXCEPTION 'Payment method is too long';
    END IF;

    IF v_reference IS NOT NULL AND length(v_reference) > 150 THEN
        RAISE EXCEPTION 'Payment reference is too long';
    END IF;

    -- Date validation
    IF p_member_id IS NULL
       OR p_period_start IS NULL
       OR p_period_end IS NULL
       OR p_transaction_date IS NULL
       OR p_period_end < p_period_start THEN
        RAISE EXCEPTION 'Invalid payment or membership dates';
    END IF;

    -- Require exactly one annual period, inclusive
    IF p_period_end <>
       ((p_period_start + INTERVAL '1 year')::date - 1) THEN
        RAISE EXCEPTION
            'Membership period must cover exactly 12 months';
    END IF;

    -- Lock member
    SELECT membership_number, expires_at
    INTO v_membership_number, v_existing_expires_at
    FROM public.members
    WHERE id = p_member_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Member not found';
    END IF;

    -- Prevent overlapping membership payments
    IF EXISTS (
        SELECT 1
        FROM public.financial_transactions
        WHERE member_id = p_member_id
          AND transaction_type = 'membership_fee'
          AND direction = 'income'
          AND membership_period_start <= p_period_end
          AND membership_period_end >= p_period_start
    ) THEN
        RAISE EXCEPTION
            'A payment already covers part or all of this membership period';
    END IF;

    -- Renewal must begin after an existing unexpired membership
    IF v_existing_expires_at IS NOT NULL
       AND v_existing_expires_at >= CURRENT_DATE
       AND p_period_start <= v_existing_expires_at THEN
        RAISE EXCEPTION
            'Renewal must start after the current membership expiry date: %',
            v_existing_expires_at;
    END IF;

    -- Record payment as confirmed because the administrator
    -- is recording payment that has actually been received.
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
        verification_status
    )
    VALUES (
        'membership_fee',
        'income',
        30,
        'TND',
        'membership_fee',
        COALESCE(
            p_description,
            'Annual CTGC membership fee'
        ),
        v_payment_method,
        v_reference,
        p_member_id,
        p_transaction_date,
        auth.uid(),
        p_period_start,
        p_period_end,
        'confirmed'
    )
    RETURNING id INTO v_transaction_id;

    -- Update membership dates consistently
    UPDATE public.members
    SET
        joined_at = CASE
            WHEN joined_at IS NULL OR joined_at > p_period_start
            THEN p_period_start
            ELSE joined_at
        END,
        expires_at = GREATEST(
            COALESCE(expires_at, p_period_end),
            p_period_end
        ),
        status = CASE
            WHEN p_period_start <= CURRENT_DATE
             AND p_period_end >= CURRENT_DATE
            THEN 'active'
            ELSE status
        END,
        updated_at = now()
    WHERE id = p_member_id;

    RETURN jsonb_build_object(
        'success', true,
        'transaction_id', v_transaction_id,
        'membership_number', v_membership_number,
        'amount', 30,
        'currency', 'TND',
        'verification_status', 'confirmed',
        'membership_period_start', p_period_start,
        'membership_period_end', p_period_end,
        'message',
        'Confirmed annual CTGC membership payment recorded successfully'
    );

EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION
            'A payment reference or membership payment already exists';
END;
$function$;


-- =========================================================
-- 2. MEMBERSHIP RENEWAL COMPLETION
-- Annual fee: 30 TND
-- Period end matches actual membership expiry
-- Verification: explicitly confirmed
-- =========================================================

CREATE OR REPLACE FUNCTION public.admin_complete_membership_renewal(
    p_request_id uuid,
    p_amount numeric,
    p_payment_method text,
    p_reference_number text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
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
    -- Administrator authorization
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION
            'Access denied: administrator privileges required';
    END IF;

    -- Enforce official annual fee
    IF p_amount IS NULL OR p_amount <> 30 THEN
        RAISE EXCEPTION
            'The annual CTGC membership fee must be exactly 30 TND';
    END IF;

    -- Validate payment details
    v_payment_method := NULLIF(btrim(p_payment_method), '');
    v_reference := NULLIF(btrim(p_reference_number), '');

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

    -- Resolve member before locking, maintaining lock order
    SELECT member_id
    INTO v_request.member_id
    FROM public.membership_renewal_requests
    WHERE id = p_request_id;

    IF v_request.member_id IS NULL THEN
        RAISE EXCEPTION 'Renewal request not found';
    END IF;

    -- Lock member first
    SELECT *
    INTO v_member
    FROM public.members
    WHERE id = v_request.member_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Member not found';
    END IF;

    -- Lock renewal request second
    SELECT *
    INTO v_request
    FROM public.membership_renewal_requests
    WHERE id = p_request_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Renewal request not found';
    END IF;

    IF v_request.status <> 'approved' THEN
        RAISE EXCEPTION
            'Only approved renewal requests can be completed';
    END IF;

    IF v_request.payment_transaction_id IS NOT NULL THEN
        RAISE EXCEPTION
            'This renewal already has a payment transaction';
    END IF;

    IF v_member.status NOT IN ('active', 'expired') THEN
        RAISE EXCEPTION
            'Only active or expired memberships can be renewed';
    END IF;

    IF v_member.membership_number IS NULL THEN
        RAISE EXCEPTION 'Member has no membership number';
    END IF;

    -- Reject reused payment references
    IF EXISTS (
        SELECT 1
        FROM public.financial_transactions
        WHERE reference_number = v_reference
    ) THEN
        RAISE EXCEPTION
            'This payment reference already exists';
    END IF;

    -- Calculate period start
    IF v_member.expires_at IS NOT NULL
       AND v_member.expires_at >= CURRENT_DATE THEN
        v_period_start := v_member.expires_at + 1;
    ELSE
        v_period_start := CURRENT_DATE;
    END IF;

    -- Renew membership using existing trusted function
    SELECT membership_number, expires_at
    INTO v_membership_number, v_new_expiry
    FROM public.renew_membership(v_member.id);

    -- Use the actual membership expiry as the inclusive
    -- financial period end, avoiding the previous one-day mismatch.
    v_period_end := v_new_expiry;

    -- Record confirmed payment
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
        30,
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

    -- Complete request and link payment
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
        'amount', 30,
        'currency', 'TND',
        'verification_status', 'confirmed',
        'payment_method', v_payment_method,
        'reference_number', v_reference,
        'membership_period_start', v_period_start,
        'membership_period_end', v_period_end
    );
END;
$function$;


-- Preserve intended authenticated execution permissions.
REVOKE ALL ON FUNCTION public.admin_record_membership_payment(
    uuid, numeric, date, date, text, text, date, text
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.admin_record_membership_payment(
    uuid, numeric, date, date, text, text, date, text
) TO authenticated;


REVOKE ALL ON FUNCTION public.admin_complete_membership_renewal(
    uuid, numeric, text, text
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.admin_complete_membership_renewal(
    uuid, numeric, text, text
) TO authenticated;

COMMIT;
