


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE OR REPLACE FUNCTION "public"."academy_set_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."academy_set_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_assign_role"("p_user_id" "uuid", "p_role_name" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_role_id BIGINT;
    v_role_name TEXT;
BEGIN
    IF auth.uid() IS NULL
       OR NOT public.has_role('super_admin') THEN
        RAISE EXCEPTION 'Access denied: super_admin required';
    END IF;

    IF p_user_id IS NULL
       OR p_role_name IS NULL
       OR btrim(p_role_name) = '' THEN
        RAISE EXCEPTION 'User ID and role name are required';
    END IF;

    -- Serialize role changes, especially super-admin changes.
    PERFORM pg_catalog.pg_advisory_xact_lock(918273645);

    IF NOT EXISTS (
        SELECT 1
        FROM auth.users
        WHERE id = p_user_id
    ) THEN
        RAISE EXCEPTION 'Target user does not exist';
    END IF;

    SELECT id, name
    INTO v_role_id, v_role_name
    FROM public.roles
    WHERE lower(name) = lower(btrim(p_role_name));

    IF v_role_id IS NULL THEN
        RAISE EXCEPTION 'Role does not exist: %', p_role_name;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE user_id = p_user_id
          AND role_id = v_role_id
    ) THEN
        RETURN jsonb_build_object(
            'success', TRUE,
            'action', 'unchanged',
            'user_id', p_user_id,
            'role', v_role_name
        );
    END IF;

    INSERT INTO public.user_roles(user_id, role_id)
    VALUES (p_user_id, v_role_id);

    INSERT INTO public.user_role_history(
        target_user_id,
        role_id,
        role_name,
        action,
        changed_by
    )
    VALUES (
        p_user_id,
        v_role_id,
        v_role_name,
        'assigned',
        auth.uid()
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'action', 'assigned',
        'user_id', p_user_id,
        'role', v_role_name
    );
END;
$$;


ALTER FUNCTION "public"."admin_assign_role"("p_user_id" "uuid", "p_role_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_create_drop_campaign"("p_title_fr" "text", "p_title_en" "text", "p_description_fr" "text", "p_description_en" "text", "p_image_url" "text", "p_price_tnd" numeric, "p_interest_target" integer, "p_paid_order_target" integer, "p_member_priority_hours" integer, "p_preorder_deadline" timestamp with time zone, "p_publish" boolean DEFAULT false) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare v_product uuid; v_campaign uuid;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if char_length(trim(coalesce(p_title_fr,'')))<3 or char_length(trim(coalesce(p_title_en,'')))<3
    or p_price_tnd<0 or p_interest_target<1 or p_paid_order_target<1
    or p_member_priority_hours not between 0 and 720 then
    return jsonb_build_object('success',false,'message','Invalid campaign details.');
  end if;
  insert into public.store_products(title_fr,title_en,description_fr,description_en,image_url,created_by)
  values(trim(p_title_fr),trim(p_title_en),nullif(trim(p_description_fr),''),nullif(trim(p_description_en),''),nullif(trim(p_image_url),''),auth.uid())
  returning id into v_product;
  insert into public.store_campaigns(product_id,status,price_tnd,interest_target,paid_order_target,member_priority_hours,preorder_deadline,created_by)
  values(v_product,case when p_publish then 'collecting_interest' else 'draft' end,p_price_tnd,p_interest_target,p_paid_order_target,p_member_priority_hours,p_preorder_deadline,auth.uid())
  returning id into v_campaign;
  return jsonb_build_object('success',true,'campaign_id',v_campaign);
end;
$$;


ALTER FUNCTION "public"."admin_create_drop_campaign"("p_title_fr" "text", "p_title_en" "text", "p_description_fr" "text", "p_description_en" "text", "p_image_url" "text", "p_price_tnd" numeric, "p_interest_target" integer, "p_paid_order_target" integer, "p_member_priority_hours" integer, "p_preorder_deadline" timestamp with time zone, "p_publish" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_create_financial_transaction"("p_transaction_type" "text", "p_amount" numeric, "p_category" "text", "p_description" "text" DEFAULT NULL::"text", "p_payment_method" "text" DEFAULT NULL::"text", "p_reference_number" "text" DEFAULT NULL::"text", "p_donor_name" "text" DEFAULT NULL::"text", "p_is_anonymous" boolean DEFAULT false, "p_member_id" "uuid" DEFAULT NULL::"uuid", "p_transaction_date" "date" DEFAULT CURRENT_DATE) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
  v_direction text;
  v_transaction public.financial_transactions%ROWTYPE;
  v_category_type text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Amount must be greater than zero';
  END IF;

  IF p_transaction_type NOT IN (
    'membership_fee', 'donation', 'expense', 'other_income'
  ) THEN
    RAISE EXCEPTION 'Invalid transaction type';
  END IF;

  v_direction := CASE
    WHEN p_transaction_type = 'expense' THEN 'expense'
    ELSE 'income'
  END;

  SELECT category_type
  INTO v_category_type
  FROM public.financial_categories
  WHERE name = p_category
    AND is_active = true;

  IF v_category_type IS NULL OR v_category_type <> v_direction THEN
    RAISE EXCEPTION 'Invalid or inactive financial category';
  END IF;

  IF p_member_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.members WHERE id = p_member_id
  ) THEN
    RAISE EXCEPTION 'Member not found';
  END IF;

  INSERT INTO public.financial_transactions (
    transaction_type,
    direction,
    amount,
    category,
    description,
    payment_method,
    reference_number,
    donor_name,
    is_anonymous,
    member_id,
    transaction_date,
    recorded_by
  )
  VALUES (
    p_transaction_type,
    v_direction,
    p_amount,
    p_category,
    NULLIF(trim(p_description), ''),
    NULLIF(trim(p_payment_method), ''),
    NULLIF(trim(p_reference_number), ''),
    CASE
      WHEN COALESCE(p_is_anonymous, false) THEN NULL
      ELSE NULLIF(trim(p_donor_name), '')
    END,
    COALESCE(p_is_anonymous, false),
    p_member_id,
    COALESCE(p_transaction_date, CURRENT_DATE),
    auth.uid()
  )
  RETURNING * INTO v_transaction;

  RETURN jsonb_build_object(
    'success', true,
    'transaction', to_jsonb(v_transaction)
  );
END;
$$;


ALTER FUNCTION "public"."admin_create_financial_transaction"("p_transaction_type" "text", "p_amount" numeric, "p_category" "text", "p_description" "text", "p_payment_method" "text", "p_reference_number" "text", "p_donor_name" "text", "p_is_anonymous" boolean, "p_member_id" "uuid", "p_transaction_date" "date") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_fundraising_campaign_report"("p_campaign_id" "uuid" DEFAULT NULL::"uuid", "p_start_date" "date" DEFAULT NULL::"date", "p_end_date" "date" DEFAULT NULL::"date") RETURNS TABLE("campaign_id" "uuid", "campaign_title" "text", "campaign_status" "text", "target_amount" numeric, "collected_amount" numeric, "remaining_amount" numeric, "progress_percent" numeric, "donation_count" bigint, "pending_amount" numeric, "pending_count" bigint, "rejected_amount" numeric, "refunded_amount" numeric, "individual_amount" numeric, "corporate_amount" numeric, "unassigned_amount" numeric)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN QUERY
  WITH campaigns AS (
    SELECT
      c.id,
      c.title_en,
      c.status,
      c.target_amount
    FROM public.donation_campaigns c
    WHERE p_campaign_id IS NULL OR c.id = p_campaign_id
  ),
  totals AS (
    SELECT
      ft.campaign_id AS cid,

      COALESCE(SUM(ft.amount) FILTER (
        WHERE ft.verification_status = 'confirmed'
          AND ft.currency = 'TND'
      ), 0)::numeric AS collected,

      COUNT(*) FILTER (
        WHERE ft.verification_status = 'confirmed'
          AND ft.currency = 'TND'
      ) AS confirmed_count,

      COALESCE(SUM(ft.amount) FILTER (
        WHERE ft.verification_status = 'pending'
          AND ft.currency = 'TND'
      ), 0)::numeric AS pending,

      COUNT(*) FILTER (
        WHERE ft.verification_status = 'pending'
          AND ft.currency = 'TND'
      ) AS pending_count,

      COALESCE(SUM(ft.amount) FILTER (
        WHERE ft.verification_status = 'rejected'
          AND ft.currency = 'TND'
      ), 0)::numeric AS rejected,

      COALESCE(SUM(ft.amount) FILTER (
        WHERE ft.verification_status = 'refunded'
          AND ft.currency = 'TND'
      ), 0)::numeric AS refunded,

      COALESCE(SUM(ft.amount) FILTER (
        WHERE ft.verification_status = 'confirmed'
          AND ft.donor_type = 'individual'
          AND ft.currency = 'TND'
      ), 0)::numeric AS individual,

      COALESCE(SUM(ft.amount) FILTER (
        WHERE ft.verification_status = 'confirmed'
          AND ft.donor_type = 'corporate'
          AND ft.currency = 'TND'
      ), 0)::numeric AS corporate

    FROM public.financial_transactions ft
    WHERE ft.transaction_type = 'donation'
      AND (p_start_date IS NULL OR ft.transaction_date >= p_start_date)
      AND (p_end_date IS NULL OR ft.transaction_date <= p_end_date)
    GROUP BY ft.campaign_id
  ),
  unassigned AS (
    SELECT COALESCE(SUM(ft.amount), 0)::numeric AS amount
    FROM public.financial_transactions ft
    WHERE ft.transaction_type = 'donation'
      AND ft.campaign_id IS NULL
      AND ft.verification_status = 'confirmed'
      AND ft.currency = 'TND'
      AND (p_start_date IS NULL OR ft.transaction_date >= p_start_date)
      AND (p_end_date IS NULL OR ft.transaction_date <= p_end_date)
  )
  SELECT
    c.id,
    c.title_en::text,
    c.status::text,
    c.target_amount::numeric,
    COALESCE(t.collected, 0),
    GREATEST(c.target_amount - COALESCE(t.collected, 0), 0),
    CASE
      WHEN c.target_amount > 0
      THEN ROUND(COALESCE(t.collected, 0) / c.target_amount * 100, 2)
      ELSE 0
    END,
    COALESCE(t.confirmed_count, 0),
    COALESCE(t.pending, 0),
    COALESCE(t.pending_count, 0),
    COALESCE(t.rejected, 0),
    COALESCE(t.refunded, 0),
    COALESCE(t.individual, 0),
    COALESCE(t.corporate, 0),
    (SELECT amount FROM unassigned)
  FROM campaigns c
  LEFT JOIN totals t ON t.cid = c.id
  ORDER BY c.title_en;
END;
$$;


ALTER FUNCTION "public"."admin_fundraising_campaign_report"("p_campaign_id" "uuid", "p_start_date" "date", "p_end_date" "date") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_fundraising_contribution_report"("p_campaign_id" "uuid" DEFAULT NULL::"uuid", "p_start_date" "date" DEFAULT NULL::"date", "p_end_date" "date" DEFAULT NULL::"date", "p_status" "text" DEFAULT NULL::"text", "p_limit" integer DEFAULT 1000, "p_offset" integer DEFAULT 0) RETURNS TABLE("transaction_id" "uuid", "campaign_id" "uuid", "campaign_title" "text", "transaction_date" "date", "amount" numeric, "currency" "text", "verification_status" "text", "donor_type" "text", "recognition_type" "text", "donor_display" "text", "payment_method" "text", "reference_number" "text", "description" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  IF p_status IS NOT NULL AND p_status NOT IN (
    'pending', 'confirmed', 'rejected', 'refunded'
  ) THEN
    RAISE EXCEPTION 'Invalid verification status';
  END IF;

  RETURN QUERY
  SELECT
    ft.id,
    ft.campaign_id,
    COALESCE(c.title_en, ft.campaign_label, 'Unassigned')::text,
    ft.transaction_date,
    ft.amount::numeric,
    ft.currency::text,
    ft.verification_status::text,
    ft.donor_type::text,
    ft.recognition_type::text,

    CASE
      WHEN COALESCE(ft.is_anonymous, true)
        OR COALESCE(ft.recognition_type, 'anonymous') = 'anonymous'
      THEN 'Anonymous'
      ELSE COALESCE(
        NULLIF(ft.public_name, ''),
        NULLIF(ft.donor_name, ''),
        'Name not recorded'
      )
    END::text,

    ft.payment_method::text,
    ft.reference_number::text,
    ft.description::text

  FROM public.financial_transactions ft
  LEFT JOIN public.donation_campaigns c
    ON c.id = ft.campaign_id

  WHERE ft.transaction_type = 'donation'
    AND (p_campaign_id IS NULL OR ft.campaign_id = p_campaign_id)
    AND (p_start_date IS NULL OR ft.transaction_date >= p_start_date)
    AND (p_end_date IS NULL OR ft.transaction_date <= p_end_date)
    AND (p_status IS NULL OR ft.verification_status = p_status)

  ORDER BY ft.transaction_date DESC, ft.created_at DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 1000), 1), 5000)
  OFFSET GREATEST(COALESCE(p_offset, 0), 0);
END;
$$;


ALTER FUNCTION "public"."admin_fundraising_contribution_report"("p_campaign_id" "uuid", "p_start_date" "date", "p_end_date" "date", "p_status" "text", "p_limit" integer, "p_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_fundraising_reconciliation"() RETURNS TABLE("metric" "text", "transaction_count" bigint, "amount" numeric)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  RETURN QUERY
  SELECT
    'Confirmed donations in TND'::text,
    COUNT(*)::bigint,
    COALESCE(SUM(ft.amount), 0)::numeric
  FROM public.financial_transactions ft
  WHERE ft.transaction_type = 'donation'
    AND ft.verification_status = 'confirmed'
    AND ft.currency = 'TND'

  UNION ALL

  SELECT
    'Confirmed donations assigned to campaigns'::text,
    COUNT(*)::bigint,
    COALESCE(SUM(ft.amount), 0)::numeric
  FROM public.financial_transactions ft
  WHERE ft.transaction_type = 'donation'
    AND ft.verification_status = 'confirmed'
    AND ft.currency = 'TND'
    AND ft.campaign_id IS NOT NULL

  UNION ALL

  SELECT
    'Confirmed donations without campaign'::text,
    COUNT(*)::bigint,
    COALESCE(SUM(ft.amount), 0)::numeric
  FROM public.financial_transactions ft
  WHERE ft.transaction_type = 'donation'
    AND ft.verification_status = 'confirmed'
    AND ft.currency = 'TND'
    AND ft.campaign_id IS NULL

  UNION ALL

  SELECT
    'Pending donations'::text,
    COUNT(*)::bigint,
    COALESCE(SUM(ft.amount), 0)::numeric
  FROM public.financial_transactions ft
  WHERE ft.transaction_type = 'donation'
    AND ft.verification_status = 'pending'
    AND ft.currency = 'TND';
END;
$$;


ALTER FUNCTION "public"."admin_fundraising_reconciliation"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_get_donation_summary"() RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_result jsonb;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Not authorized';
    END IF;

    SELECT jsonb_build_object(
        'total_verified',
        COALESCE(SUM(amount) FILTER (
            WHERE payment_status = 'verified'
        ), 0),

        'total_pending',
        COALESCE(SUM(amount) FILTER (
            WHERE payment_status = 'pending'
        ), 0),

        'total_rejected',
        COALESCE(SUM(amount) FILTER (
            WHERE payment_status = 'rejected'
        ), 0),

        'donation_count',
        COUNT(*),

        'verified_count',
        COUNT(*) FILTER (
            WHERE payment_status = 'verified'
        ),

        'pending_count',
        COUNT(*) FILTER (
            WHERE payment_status = 'pending'
        )
    )
    INTO v_result
    FROM public.donations;

    RETURN v_result;
END;
$$;


ALTER FUNCTION "public"."admin_get_donation_summary"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_get_drop_dashboard"() RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare v_campaigns jsonb; v_suggestions jsonb; v_orders jsonb;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',c.id,'product_id',p.id,'title_fr',p.title_fr,'title_en',p.title_en,
    'description_fr',p.description_fr,'description_en',p.description_en,'image_url',p.image_url,
    'status',case when c.status='interest_target_reached' and c.priority_until<=now() then 'preorder_open' else c.status end,'price_tnd',c.price_tnd,'interest_target',c.interest_target,
    'paid_order_target',c.paid_order_target,'member_priority_hours',c.member_priority_hours,
    'preorder_deadline',c.preorder_deadline,'priority_until',c.priority_until,
    'interest_count',c.interest_count,'paid_quantity',c.paid_quantity,
    'pending_quantity',coalesce((select sum(o.quantity) from public.store_preorders o where o.campaign_id=c.id and o.status='pending_payment'),0),
    'created_at',c.created_at
  ) order by c.created_at desc),'[]'::jsonb) into v_campaigns
  from public.store_campaigns c join public.store_products p on p.id=c.product_id;
  select coalesce(jsonb_agg(to_jsonb(s) order by s.created_at desc),'[]'::jsonb) into v_suggestions
  from (select id,title,description,suggested_by,email,status,admin_note,created_at from public.store_suggestions order by created_at desc limit 100) s;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',o.id,'campaign_id',o.campaign_id,'product_title',p.title_fr,
    'full_name',o.full_name,'email',o.email,'quantity',o.quantity,
    'unit_price_tnd',o.unit_price_tnd,'status',o.status,'payment_method',o.payment_method,
    'payment_reference',o.payment_reference,'payment_note',o.payment_note,'created_at',o.created_at
  ) order by o.created_at desc),'[]'::jsonb) into v_orders
  from public.store_preorders o join public.store_campaigns c on c.id=o.campaign_id
  join public.store_products p on p.id=c.product_id;
  return jsonb_build_object('success',true,'campaigns',v_campaigns,'suggestions',v_suggestions,'orders',v_orders);
end;
$$;


ALTER FUNCTION "public"."admin_get_drop_dashboard"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_get_drop_fulfillment_orders"() RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
  v_orders jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required.';
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', o.id,
        'campaign_id', o.campaign_id,
        'product_title', p.title_en,
        'product_title_fr', p.title_fr,
        'campaign_title', p.title_en,
        'full_name', o.full_name,
        'email', o.email,
        'quantity', o.quantity,
        'unit_price_tnd', o.unit_price_tnd,
        'status', o.status,
        'payment_method', o.payment_method,
        'payment_reference', o.payment_reference,
        'payment_note', o.payment_note,
        'created_at', o.created_at,
        'fulfillment_status', o.fulfillment_status,
        'fulfillment_note', o.fulfillment_note,
        'fulfilled_at', o.fulfilled_at,
        'fulfilled_by', o.fulfilled_by
      )
      ORDER BY o.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_orders
  FROM public.store_preorders o
  JOIN public.store_campaigns c ON c.id = o.campaign_id
  JOIN public.store_products p ON p.id = c.product_id
  WHERE o.status = 'paid';

  RETURN jsonb_build_object(
    'success', true,
    'orders', v_orders
  );
END;
$$;


ALTER FUNCTION "public"."admin_get_drop_fulfillment_orders"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_get_financial_dashboard"() RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
  v_income numeric(12,3);
  v_expenses numeric(12,3);
  v_month_income numeric(12,3);
  v_month_expenses numeric(12,3);
  v_count bigint;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  SELECT
    COALESCE(SUM(amount) FILTER (WHERE direction = 'income'), 0),
    COALESCE(SUM(amount) FILTER (WHERE direction = 'expense'), 0),
    COALESCE(SUM(amount) FILTER (
      WHERE direction = 'income'
      AND transaction_date >= date_trunc('month', CURRENT_DATE)::date
    ), 0),
    COALESCE(SUM(amount) FILTER (
      WHERE direction = 'expense'
      AND transaction_date >= date_trunc('month', CURRENT_DATE)::date
    ), 0),
    count(*)
  INTO
    v_income,
    v_expenses,
    v_month_income,
    v_month_expenses,
    v_count
  FROM public.financial_transactions;

  RETURN jsonb_build_object(
    'success', true,
    'currency', 'TND',
    'total_income', v_income,
    'total_expenses', v_expenses,
    'balance', v_income - v_expenses,
    'monthly_income', v_month_income,
    'monthly_expenses', v_month_expenses,
    'monthly_balance', v_month_income - v_month_expenses,
    'transaction_count', v_count
  );
END;
$$;


ALTER FUNCTION "public"."admin_get_financial_dashboard"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_get_member_details"("p_member_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_member jsonb;
    v_history jsonb;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Unauthorized: administrator access required';
    END IF;

    SELECT to_jsonb(m) || jsonb_build_object(
        'full_name', p.full_name,
        'phone', p.phone,
        'avatar_url', p.avatar_url,
        'locale', p.locale,
        'email', u.email
    )
    INTO v_member
    FROM public.members m
    JOIN public.profiles p ON p.id = m.user_id
    LEFT JOIN auth.users u ON u.id = m.user_id
    WHERE m.id = p_member_id;

    IF v_member IS NULL THEN
        RAISE EXCEPTION 'Member not found';
    END IF;

    SELECT COALESCE(
        jsonb_agg(
            to_jsonb(h) || jsonb_build_object(
                'changed_by_name', actor.full_name,
                'changed_by_email', actor_user.email
            )
            ORDER BY h.created_at DESC
        ),
        '[]'::jsonb
    )
    INTO v_history
    FROM public.membership_history h
    LEFT JOIN public.profiles actor
        ON actor.id = h.changed_by
    LEFT JOIN auth.users actor_user
        ON actor_user.id = h.changed_by
    WHERE h.member_id = p_member_id;

    RETURN jsonb_build_object(
        'success', true,
        'member', v_member,
        'history', v_history
    );
END;
$$;


ALTER FUNCTION "public"."admin_get_member_details"("p_member_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_get_member_payment_history"("p_member_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_payments jsonb;
    v_member jsonb;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    SELECT jsonb_build_object(
        'id', m.id,
        'membership_number', m.membership_number,
        'full_name', COALESCE(p.full_name, 'Unknown member'),
        'status', m.status,
        'expires_at', m.expires_at
    )
    INTO v_member
    FROM public.members m
    LEFT JOIN public.profiles p ON p.id = m.user_id
    WHERE m.id = p_member_id;

    IF v_member IS NULL THEN
        RAISE EXCEPTION 'Member not found';
    END IF;

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', t.id,
                'amount', t.amount,
                'currency', t.currency,
                'payment_method', t.payment_method,
                'reference_number', t.reference_number,
                'transaction_date', t.transaction_date,
                'period_start', t.membership_period_start,
                'period_end', t.membership_period_end,
                'description', t.description,
                'recorded_at', t.created_at
            )
            ORDER BY t.transaction_date DESC
        ),
        '[]'::jsonb
    )
    INTO v_payments
    FROM public.financial_transactions t
    WHERE t.member_id = p_member_id
      AND t.transaction_type = 'membership_fee'
      AND t.direction = 'income';

    RETURN jsonb_build_object(
        'success', true,
        'member', v_member,
        'payments', v_payments
    );
END;
$$;


ALTER FUNCTION "public"."admin_get_member_payment_history"("p_member_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_get_membership_payment_overview"() RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_members jsonb;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'member_id', m.id,
                'membership_number', m.membership_number,
                'full_name', COALESCE(p.full_name, 'Unknown member'),
                'status', m.status,
                'joined_at', m.joined_at,
                'expires_at', m.expires_at,
                'paid_amount', COALESCE((
                    SELECT SUM(t.amount)
                    FROM public.financial_transactions t
                    WHERE t.member_id = m.id
                      AND t.transaction_type = 'membership_fee'
                      AND t.direction = 'income'
                      AND t.membership_period_start <= CURRENT_DATE
                      AND t.membership_period_end >= CURRENT_DATE
                ), 0),
                'paid', COALESCE((
                    SELECT SUM(t.amount)
                    FROM public.financial_transactions t
                    WHERE t.member_id = m.id
                      AND t.transaction_type = 'membership_fee'
                      AND t.direction = 'income'
                      AND t.membership_period_start <= CURRENT_DATE
                      AND t.membership_period_end >= CURRENT_DATE
                ), 0) >= 30
            )
            ORDER BY p.full_name
        ),
        '[]'::jsonb
    )
    INTO v_members
    FROM public.members m
    LEFT JOIN public.profiles p ON p.id = m.user_id;

    RETURN jsonb_build_object(
        'success', true,
        'annual_fee', 30,
        'currency', 'TND',
        'members', v_members
    );
END;
$$;


ALTER FUNCTION "public"."admin_get_membership_payment_overview"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_get_recent_membership_activity"("p_limit" integer DEFAULT 10) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
  v_activity jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', h.id,
        'member_id', m.id,
        'member_name', COALESCE(p.full_name, 'Unknown member'),
        'membership_number', h.membership_number,
        'old_status', h.old_status,
        'new_status', h.new_status,
        'note', h.note,
        'created_at', h.created_at,
        'actor_name', actor.full_name
      )
      ORDER BY h.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_activity
  FROM (
    SELECT *
    FROM public.membership_history
    ORDER BY created_at DESC
    LIMIT LEAST(GREATEST(COALESCE(p_limit, 10), 1), 50)
  ) h
  JOIN public.members m ON m.id = h.member_id
  LEFT JOIN public.profiles p ON p.id = m.user_id
  LEFT JOIN public.profiles actor ON actor.id = h.changed_by;

  RETURN jsonb_build_object(
    'success', true,
    'activity', v_activity
  );
END;
$$;


ALTER FUNCTION "public"."admin_get_recent_membership_activity"("p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_list_donation_campaigns"() RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_result jsonb;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Unauthorized';
  end if;

  select coalesce(
    jsonb_agg(
      to_jsonb(c)
      || jsonb_build_object(
        'collected_amount', coalesce(d.collected_amount, 0),
        'donation_count', coalesce(d.donation_count, 0),
        'progress_percent',
          case
            when c.target_amount > 0 then
              round(
                (coalesce(d.collected_amount, 0)
                  / c.target_amount) * 100,
                1
              )
            else 0
          end
      )
      order by c.created_at desc
    ),
    '[]'::jsonb
  )
  into v_result
  from public.donation_campaigns c
  left join lateral (
    select
      sum(ft.amount) as collected_amount,
      count(*) as donation_count
    from public.financial_transactions ft
    where ft.campaign_id = c.id
      and ft.transaction_type = 'donation'
      and ft.verification_status = 'confirmed'
      and ft.currency = 'TND'
  ) d on true;

  return v_result;
end;
$$;


ALTER FUNCTION "public"."admin_list_donation_campaigns"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_list_donations"("p_limit" integer DEFAULT 100, "p_offset" integer DEFAULT 0) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
  v_total bigint;
  v_donations jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  SELECT count(*)
  INTO v_total
  FROM public.financial_transactions
  WHERE transaction_type = 'donation';

  SELECT COALESCE(jsonb_agg(to_jsonb(d)), '[]'::jsonb)
  INTO v_donations
  FROM (
    SELECT *
    FROM public.financial_transactions
    WHERE transaction_type = 'donation'
    ORDER BY transaction_date DESC, created_at DESC
    LIMIT LEAST(GREATEST(COALESCE(p_limit, 100), 1), 100)
    OFFSET GREATEST(COALESCE(p_offset, 0), 0)
  ) d;

  RETURN jsonb_build_object(
    'success', true,
    'total', v_total,
    'donations', v_donations
  );
END;
$$;


ALTER FUNCTION "public"."admin_list_donations"("p_limit" integer, "p_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_list_financial_audit_log"("p_limit" integer DEFAULT 30, "p_offset" integer DEFAULT 0) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
  v_total integer;
  v_logs jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  SELECT COUNT(*)::integer
  INTO v_total
  FROM public.financial_audit_log;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', a.id,
        'transaction_id', a.transaction_id,
        'action', a.action,
        'old_data', a.old_data,
        'new_data', a.new_data,
        'performed_by', a.performed_by,
        'actor_name', COALESCE(p.full_name, 'Unknown administrator'),
        'created_at', a.created_at
      )
      ORDER BY a.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_logs
  FROM (
    SELECT *
    FROM public.financial_audit_log
    ORDER BY created_at DESC
    LIMIT LEAST(GREATEST(COALESCE(p_limit, 30), 1), 100)
    OFFSET GREATEST(COALESCE(p_offset, 0), 0)
  ) a
  LEFT JOIN public.profiles p ON p.id = a.performed_by;

  RETURN jsonb_build_object(
    'success', true,
    'total', v_total,
    'audit_logs', v_logs
  );
END;
$$;


ALTER FUNCTION "public"."admin_list_financial_audit_log"("p_limit" integer, "p_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_list_financial_transactions"("p_limit" integer DEFAULT 20, "p_offset" integer DEFAULT 0) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
  v_transactions jsonb;
  v_total bigint;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  SELECT count(*)
  INTO v_total
  FROM public.financial_transactions;

  SELECT COALESCE(jsonb_agg(to_jsonb(t)), '[]'::jsonb)
  INTO v_transactions
  FROM (
    SELECT *
    FROM public.financial_transactions
    ORDER BY transaction_date DESC, created_at DESC
    LIMIT LEAST(GREATEST(COALESCE(p_limit, 20), 1), 100)
    OFFSET GREATEST(COALESCE(p_offset, 0), 0)
  ) t;

  RETURN jsonb_build_object(
    'success', true,
    'total', v_total,
    'transactions', v_transactions
  );
END;
$$;


ALTER FUNCTION "public"."admin_list_financial_transactions"("p_limit" integer, "p_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_list_user_role_history"("p_limit" integer DEFAULT 100) RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_result jsonb;
BEGIN
    IF auth.uid() IS NULL
       OR NOT public.has_role('super_admin') THEN
        RAISE EXCEPTION 'Access denied: super_admin required';
    END IF;

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', h.id,
                'target_user_id', h.target_user_id,
                'target_name', target_profile.full_name,
                'role_name', h.role_name,
                'action', h.action,
                'changed_by', h.changed_by,
                'changed_by_name', actor_profile.full_name,
                'changed_at', h.changed_at
            )
            ORDER BY h.changed_at DESC
        ),
        '[]'::jsonb
    )
    INTO v_result
    FROM (
        SELECT *
        FROM public.user_role_history
        ORDER BY changed_at DESC
        LIMIT LEAST(GREATEST(COALESCE(p_limit, 100), 1), 500)
    ) h
    LEFT JOIN public.profiles target_profile
        ON target_profile.id = h.target_user_id
    LEFT JOIN public.profiles actor_profile
        ON actor_profile.id = h.changed_by;

    RETURN v_result;
END;
$$;


ALTER FUNCTION "public"."admin_list_user_role_history"("p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_list_user_roles"("p_search" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_result jsonb;
BEGIN
    IF auth.uid() IS NULL
       OR NOT public.has_role('super_admin') THEN
        RAISE EXCEPTION 'Access denied: super_admin required';
    END IF;

    SELECT jsonb_build_object(
        'total_users', (
            SELECT COUNT(*)
            FROM public.profiles p
            WHERE
                p_search IS NULL
                OR btrim(p_search) = ''
                OR p.full_name ILIKE '%' || btrim(p_search) || '%'
                OR p.id::text ILIKE '%' || btrim(p_search) || '%'
        ),
        'users', COALESCE((
            SELECT jsonb_agg(
                jsonb_build_object(
                    'user_id', u.id,
                    'full_name', u.full_name,
                    'roles', u.roles
                )
                ORDER BY u.full_name NULLS LAST
            )
            FROM (
                SELECT
                    p.id,
                    p.full_name,
                    COALESCE(
                        jsonb_agg(
                            jsonb_build_object(
                                'role_id', r.id,
                                'role_name', r.name,
                                'assigned_at', ur.assigned_at
                            )
                            ORDER BY r.name
                        ) FILTER (WHERE r.id IS NOT NULL),
                        '[]'::jsonb
                    ) AS roles
                FROM public.profiles p
                LEFT JOIN public.user_roles ur
                    ON ur.user_id = p.id
                LEFT JOIN public.roles r
                    ON r.id = ur.role_id
                WHERE
                    p_search IS NULL
                    OR btrim(p_search) = ''
                    OR p.full_name ILIKE '%' || btrim(p_search) || '%'
                    OR p.id::text ILIKE '%' || btrim(p_search) || '%'
                GROUP BY p.id, p.full_name
            ) u
        ), '[]'::jsonb),
        'available_roles', COALESCE((
            SELECT jsonb_agg(
                jsonb_build_object(
                    'role_id', r.id,
                    'role_name', r.name
                )
                ORDER BY r.name
            )
            FROM public.roles r
        ), '[]'::jsonb)
    )
    INTO v_result;

    RETURN v_result;
END;
$$;


ALTER FUNCTION "public"."admin_list_user_roles"("p_search" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_record_membership_payment"("p_member_id" "uuid", "p_amount" numeric DEFAULT 30, "p_period_start" "date" DEFAULT CURRENT_DATE, "p_period_end" "date" DEFAULT ((CURRENT_DATE + '1 year'::interval))::"date", "p_payment_method" "text" DEFAULT 'cash'::"text", "p_reference_number" "text" DEFAULT NULL::"text", "p_transaction_date" "date" DEFAULT CURRENT_DATE, "p_description" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_transaction_id uuid;
    v_membership_number text;
    v_existing_expires_at date;
BEGIN
    -- Authorization
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    -- Enforce the annual membership fee
    IF p_amount IS NULL OR p_amount <> 30 THEN
        RAISE EXCEPTION 'The annual CTGC membership fee must be exactly 30 TND';
    END IF;

    -- Validate dates
    IF p_period_start IS NULL
       OR p_period_end IS NULL
       OR p_transaction_date IS NULL
       OR p_period_end < p_period_start THEN
        RAISE EXCEPTION 'Invalid payment or membership dates';
    END IF;

    -- Enforce a full annual period
    IF p_period_end <> (p_period_start + INTERVAL '1 year')::date THEN
        RAISE EXCEPTION 'Membership period must cover exactly one year';
    END IF;

    -- Lock member record
    SELECT membership_number, expires_at
    INTO v_membership_number, v_existing_expires_at
    FROM public.members
    WHERE id = p_member_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Member not found';
    END IF;

    -- Prevent overlapping membership periods
    IF EXISTS (
        SELECT 1
        FROM public.financial_transactions
        WHERE member_id = p_member_id
          AND transaction_type = 'membership_fee'
          AND direction = 'income'
          AND membership_period_start <= p_period_end
          AND membership_period_end >= p_period_start
    ) THEN
        RAISE EXCEPTION 'A payment already covers part or all of this membership period';
    END IF;

    -- Renewal must start after an unexpired membership
    IF v_existing_expires_at IS NOT NULL
       AND v_existing_expires_at >= CURRENT_DATE
       AND p_period_start <= v_existing_expires_at THEN
        RAISE EXCEPTION 'Renewal must start after the current membership expiry date: %',
            v_existing_expires_at;
    END IF;

    -- Record the complete payment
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
        membership_period_end
    )
    VALUES (
        'membership_fee',
        'income',
        30,
        'TND',
        'Membership fees',
        COALESCE(p_description, 'Annual CTGC membership fee'),
        p_payment_method,
        p_reference_number,
        p_member_id,
        p_transaction_date,
        auth.uid(),
        p_period_start,
        p_period_end
    )
    RETURNING id INTO v_transaction_id;

    -- Update membership dates and status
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
        'message', 'Full annual membership payment recorded successfully'
    );

EXCEPTION
    WHEN unique_violation THEN
        RAISE EXCEPTION 'A payment already exists for this member and membership period';
END;
$$;


ALTER FUNCTION "public"."admin_record_membership_payment"("p_member_id" "uuid", "p_amount" numeric, "p_period_start" "date", "p_period_end" "date", "p_payment_method" "text", "p_reference_number" "text", "p_transaction_date" "date", "p_description" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_review_drop_suggestion"("p_suggestion_id" "uuid", "p_status" "text", "p_admin_note" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if p_status not in ('reviewing','accepted','declined') then return jsonb_build_object('success',false,'message','Invalid suggestion status.'); end if;
  update public.store_suggestions set status=p_status,admin_note=nullif(trim(p_admin_note),''),reviewed_at=now(),reviewed_by=auth.uid()
  where id=p_suggestion_id;
  if not found then return jsonb_build_object('success',false,'message','Suggestion not found.'); end if;
  return jsonb_build_object('success',true);
end;
$$;


ALTER FUNCTION "public"."admin_review_drop_suggestion"("p_suggestion_id" "uuid", "p_status" "text", "p_admin_note" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_revoke_role"("p_user_id" "uuid", "p_role_name" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_role_id BIGINT;
    v_role_name TEXT;
    v_remaining_super_admins BIGINT;
BEGIN
    IF auth.uid() IS NULL
       OR NOT public.has_role('super_admin') THEN
        RAISE EXCEPTION 'Access denied: super_admin required';
    END IF;

    IF p_user_id IS NULL
       OR p_role_name IS NULL
       OR btrim(p_role_name) = '' THEN
        RAISE EXCEPTION 'User ID and role name are required';
    END IF;

    -- Serialize role changes to prevent concurrent last-admin removal.
    PERFORM pg_catalog.pg_advisory_xact_lock(918273645);

    SELECT id, name
    INTO v_role_id, v_role_name
    FROM public.roles
    WHERE lower(name) = lower(btrim(p_role_name));

    IF v_role_id IS NULL THEN
        RAISE EXCEPTION 'Role does not exist: %', p_role_name;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE user_id = p_user_id
          AND role_id = v_role_id
    ) THEN
        RETURN jsonb_build_object(
            'success', TRUE,
            'action', 'unchanged',
            'user_id', p_user_id,
            'role', v_role_name
        );
    END IF;

    IF v_role_name = 'super_admin' THEN
        SELECT COUNT(*)
        INTO v_remaining_super_admins
        FROM public.user_roles ur
        JOIN public.roles r ON r.id = ur.role_id
        WHERE r.name = 'super_admin';

        IF v_remaining_super_admins <= 1 THEN
            RAISE EXCEPTION
                'Cannot revoke the last super_admin account';
        END IF;
    END IF;

    DELETE FROM public.user_roles
    WHERE user_id = p_user_id
      AND role_id = v_role_id;

    INSERT INTO public.user_role_history(
        target_user_id,
        role_id,
        role_name,
        action,
        changed_by
    )
    VALUES (
        p_user_id,
        v_role_id,
        v_role_name,
        'revoked',
        auth.uid()
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'action', 'revoked',
        'user_id', p_user_id,
        'role', v_role_name
    );
END;
$$;


ALTER FUNCTION "public"."admin_revoke_role"("p_user_id" "uuid", "p_role_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_save_donation_campaign"("p_campaign_id" "uuid", "p_title_fr" "text", "p_title_en" "text", "p_title_ar" "text", "p_description_fr" "text", "p_description_en" "text", "p_description_ar" "text", "p_target_amount" numeric, "p_starts_at" "date", "p_ends_at" "date", "p_status" "text", "p_cover_image_url" "text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_id uuid;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Unauthorized';
  end if;

  if nullif(trim(p_title_fr), '') is null
     or nullif(trim(p_title_en), '') is null
     or nullif(trim(p_title_ar), '') is null then
    raise exception 'Campaign titles are required in all languages';
  end if;

  if p_target_amount is null or p_target_amount <= 0 then
    raise exception 'Target amount must be greater than zero';
  end if;

  if p_starts_at is null or p_ends_at is null
     or p_ends_at < p_starts_at then
    raise exception 'Invalid campaign dates';
  end if;

  if p_status not in (
    'draft', 'open', 'paused', 'completed', 'closed'
  ) then
    raise exception 'Invalid campaign status';
  end if;

  if p_campaign_id is null then
    insert into public.donation_campaigns (
      title_fr,
      title_en,
      title_ar,
      description_fr,
      description_en,
      description_ar,
      target_amount,
      starts_at,
      ends_at,
      status,
      cover_image_url,
      created_by
    )
    values (
      trim(p_title_fr),
      trim(p_title_en),
      trim(p_title_ar),
      coalesce(p_description_fr, ''),
      coalesce(p_description_en, ''),
      coalesce(p_description_ar, ''),
      p_target_amount,
      p_starts_at,
      p_ends_at,
      p_status,
      nullif(trim(coalesce(p_cover_image_url, '')), ''),
      auth.uid()
    )
    returning id into v_id;
  else
    update public.donation_campaigns
    set
      title_fr = trim(p_title_fr),
      title_en = trim(p_title_en),
      title_ar = trim(p_title_ar),
      description_fr = coalesce(p_description_fr, ''),
      description_en = coalesce(p_description_en, ''),
      description_ar = coalesce(p_description_ar, ''),
      target_amount = p_target_amount,
      starts_at = p_starts_at,
      ends_at = p_ends_at,
      status = p_status,
      cover_image_url =
        nullif(trim(coalesce(p_cover_image_url, '')), '')
    where id = p_campaign_id
    returning id into v_id;

    if v_id is null then
      raise exception 'Campaign not found';
    end if;
  end if;

  return v_id;
end;
$$;


ALTER FUNCTION "public"."admin_save_donation_campaign"("p_campaign_id" "uuid", "p_title_fr" "text", "p_title_en" "text", "p_title_ar" "text", "p_description_fr" "text", "p_description_en" "text", "p_description_ar" "text", "p_target_amount" numeric, "p_starts_at" "date", "p_ends_at" "date", "p_status" "text", "p_cover_image_url" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_search_members"("p_search" "text" DEFAULT NULL::"text", "p_status" "text" DEFAULT NULL::"text", "p_limit" integer DEFAULT 15, "p_offset" integer DEFAULT 0) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_total bigint;
    v_members jsonb;
    v_search text;
BEGIN
    -- Administrator authorization
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Unauthorized: administrator access required';
    END IF;

    -- Validate pagination
    IF p_limit < 1 OR p_limit > 100 OR p_offset < 0 THEN
        RAISE EXCEPTION 'Invalid pagination parameters';
    END IF;

    -- Validate status filter
    IF p_status IS NOT NULL AND p_status NOT IN (
        'pending',
        'active',
        'suspended',
        'expired',
        'rejected'
    ) THEN
        RAISE EXCEPTION 'Invalid membership status';
    END IF;

    v_search := NULLIF(trim(p_search), '');

    -- Count matching members
    SELECT COUNT(*)
    INTO v_total
    FROM public.members AS m
    JOIN public.profiles AS p
        ON p.id = m.user_id
    LEFT JOIN auth.users AS u
        ON u.id = m.user_id
    WHERE
        (p_status IS NULL OR m.status = p_status)
        AND (
            v_search IS NULL
            OR p.full_name ILIKE '%' || v_search || '%'
            OR p.phone ILIKE '%' || v_search || '%'
            OR m.membership_number ILIKE '%' || v_search || '%'
            OR u.email ILIKE '%' || v_search || '%'
        );

    -- Retrieve paginated members
    SELECT COALESCE(
        jsonb_agg(
            to_jsonb(result)
            ORDER BY result.created_at DESC
        ),
        '[]'::jsonb
    )
    INTO v_members
    FROM (
        SELECT
            m.id,
            m.user_id,
            m.membership_number,
            m.status,
            m.joined_at,
            m.expires_at,
            m.internal_notes,
            m.created_at,
            m.updated_at,
            p.full_name,
            p.phone,
            p.avatar_url,
            u.email
        FROM public.members AS m
        JOIN public.profiles AS p
            ON p.id = m.user_id
        LEFT JOIN auth.users AS u
            ON u.id = m.user_id
        WHERE
            (p_status IS NULL OR m.status = p_status)
            AND (
                v_search IS NULL
                OR p.full_name ILIKE '%' || v_search || '%'
                OR p.phone ILIKE '%' || v_search || '%'
                OR m.membership_number ILIKE '%' || v_search || '%'
                OR u.email ILIKE '%' || v_search || '%'
            )
        ORDER BY m.created_at DESC, m.id
        LIMIT p_limit
        OFFSET p_offset
    ) AS result;

    RETURN jsonb_build_object(
        'success', true,
        'total', v_total,
        'limit', p_limit,
        'offset', p_offset,
        'members', v_members
    );
END;
$$;


ALTER FUNCTION "public"."admin_search_members"("p_search" "text", "p_status" "text", "p_limit" integer, "p_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_set_donation_campaign"("p_transaction_id" "uuid", "p_campaign_id" "uuid") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_campaign_title text;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Unauthorized';
  end if;

  if p_campaign_id is not null then
    select title_fr
    into v_campaign_title
    from public.donation_campaigns
    where id = p_campaign_id;

    if v_campaign_title is null then
      raise exception 'Campaign not found';
    end if;
  end if;

  update public.financial_transactions
  set
    campaign_id = p_campaign_id,
    campaign_label = v_campaign_title
  where id = p_transaction_id
    and transaction_type = 'donation';

  if not found then
    raise exception 'Donation transaction not found';
  end if;

  return true;
end;
$$;


ALTER FUNCTION "public"."admin_set_donation_campaign"("p_transaction_id" "uuid", "p_campaign_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_set_drop_campaign_status"("p_campaign_id" "uuid", "p_status" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_current_status text;
  v_paid integer;
  v_target integer;
  v_priority_until timestamptz;
  v_deadline timestamptz;
  v_valid boolean := false;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required';
  end if;

  if p_status is null then
    return jsonb_build_object(
      'success', false,
      'message', 'Invalid campaign status.'
    );
  end if;

  select
    status,
    paid_quantity,
    paid_order_target,
    priority_until,
    preorder_deadline
  into
    v_current_status,
    v_paid,
    v_target,
    v_priority_until,
    v_deadline
  from public.store_campaigns
  where id = p_campaign_id
  for update;

  if not found then
    return jsonb_build_object(
      'success', false,
      'message', 'Campaign not found.'
    );
  end if;

  -- Explicitly permitted transitions only.
  if v_current_status = 'draft'
     and p_status in ('collecting_interest', 'expired') then
    v_valid := true;

  elsif v_current_status = 'collecting_interest'
        and p_status = 'expired' then
    v_valid := true;

  elsif v_current_status = 'interest_target_reached'
        and p_status = 'preorder_open' then

    if coalesce(v_priority_until, '-infinity'::timestamptz) > now() then
      return jsonb_build_object(
        'success', false,
        'message', 'The member priority period is still active.'
      );
    end if;

    if v_deadline is not null and v_deadline <= now() then
      return jsonb_build_object(
        'success', false,
        'message', 'The preorder deadline has passed.'
      );
    end if;

    v_valid := true;

  elsif v_current_status in ('preorder_open', 'order_confirmed')
        and p_status = 'in_production' then

    if v_paid < v_target then
      return jsonb_build_object(
        'success', false,
        'message', 'The paid-order target has not been reached.',
        'paid_quantity', v_paid,
        'paid_order_target', v_target
      );
    end if;

    v_valid := true;

  elsif v_current_status = 'in_production'
        and p_status = 'ready_for_delivery' then
    v_valid := true;

  elsif v_current_status = 'ready_for_delivery'
        and p_status = 'completed' then
    v_valid := true;
  end if;

  if not v_valid then
    return jsonb_build_object(
      'success', false,
      'message', 'This campaign status transition is not permitted.',
      'current_status', v_current_status,
      'requested_status', p_status
    );
  end if;

  update public.store_campaigns
  set
    status = p_status,
    updated_at = now()
  where id = p_campaign_id;

  return jsonb_build_object(
    'success', true,
    'previous_status', v_current_status,
    'status', p_status
  );
end;
$$;


ALTER FUNCTION "public"."admin_set_drop_campaign_status"("p_campaign_id" "uuid", "p_status" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_set_event_attendance"("p_registration_id" "uuid", "p_attendance_status" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
  v_registration public.event_registrations%ROWTYPE;
BEGIN
  IF NOT public.is_event_admin() THEN
    RETURN jsonb_build_object('success', false, 'code', 'unauthorized');
  END IF;

  IF p_attendance_status IS NULL OR p_attendance_status NOT IN (
    'not_checked_in', 'checked_in', 'no_show'
  ) THEN
    RETURN jsonb_build_object('success', false, 'code', 'invalid_attendance_status');
  END IF;

  SELECT *
  INTO v_registration
  FROM public.event_registrations
  WHERE id = p_registration_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'code', 'registration_not_found');
  END IF;

  IF v_registration.registration_status IS DISTINCT FROM 'confirmed' THEN
    RETURN jsonb_build_object('success', false, 'code', 'registration_not_confirmed');
  END IF;

  UPDATE public.event_registrations
  SET attendance_status = p_attendance_status,
      checked_in_at = CASE
        WHEN p_attendance_status = 'checked_in' THEN now()
        ELSE NULL
      END,
      checked_in_by = CASE
        WHEN p_attendance_status = 'checked_in' THEN auth.uid()
        ELSE NULL
      END,
      updated_at = now()
  WHERE id = p_registration_id;

  RETURN jsonb_build_object('success', true, 'code', 'attendance_updated');
END;
$$;


ALTER FUNCTION "public"."admin_set_event_attendance"("p_registration_id" "uuid", "p_attendance_status" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_update_donation"("p_transaction_id" "uuid", "p_verification_status" "text", "p_donor_type" "text", "p_recognition_type" "text", "p_public_name" "text" DEFAULT NULL::"text", "p_campaign_label" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
  v_transaction public.financial_transactions%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  IF p_verification_status NOT IN ('pending', 'confirmed', 'rejected', 'refunded') THEN
    RAISE EXCEPTION 'Invalid verification status';
  END IF;

  IF p_donor_type NOT IN ('individual', 'corporate') THEN
    RAISE EXCEPTION 'Invalid donor type';
  END IF;

  IF p_recognition_type NOT IN ('name_amount', 'name_only', 'anonymous') THEN
    RAISE EXCEPTION 'Invalid recognition type';
  END IF;

  IF p_recognition_type <> 'anonymous'
     AND NULLIF(trim(COALESCE(p_public_name, '')), '') IS NULL THEN
    RAISE EXCEPTION 'A public name is required for this recognition option';
  END IF;

  UPDATE public.financial_transactions
  SET
    verification_status = p_verification_status,
    donor_type = p_donor_type,
    recognition_type = p_recognition_type,
    public_name = CASE
      WHEN p_recognition_type = 'anonymous' THEN NULL
      ELSE NULLIF(trim(p_public_name), '')
    END,
    is_anonymous = (p_recognition_type = 'anonymous'),
    campaign_label = NULLIF(trim(p_campaign_label), '')
  WHERE id = p_transaction_id
    AND transaction_type = 'donation'
  RETURNING * INTO v_transaction;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Donation not found';
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'donation_id', v_transaction.id,
    'verification_status', v_transaction.verification_status
  );
END;
$$;


ALTER FUNCTION "public"."admin_update_donation"("p_transaction_id" "uuid", "p_verification_status" "text", "p_donor_type" "text", "p_recognition_type" "text", "p_public_name" "text", "p_campaign_label" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_update_drop_campaign"("p_campaign_id" "uuid", "p_title_fr" "text", "p_title_en" "text", "p_description_fr" "text", "p_description_en" "text", "p_image_url" "text", "p_price_tnd" numeric, "p_interest_target" integer, "p_paid_order_target" integer, "p_member_priority_hours" integer, "p_preorder_deadline" timestamp with time zone) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare v_product_id uuid; v_status text; v_priority integer; v_count integer; v_paid integer;
begin
  if not public.is_admin() then raise exception 'Administrator access required'; end if;
  if char_length(trim(coalesce(p_title_fr,'')))<3 or char_length(trim(coalesce(p_title_en,'')))<3
    or p_price_tnd<0 or p_interest_target<1 or p_paid_order_target<1
    or p_member_priority_hours not between 0 and 720 then
    return jsonb_build_object('success',false,'message','Invalid campaign details.');
  end if;
  select product_id,status,interest_count,paid_quantity into v_product_id,v_status,v_count,v_paid
  from public.store_campaigns where id=p_campaign_id for update;
  if not found then return jsonb_build_object('success',false,'message','Campaign not found.'); end if;
  if p_paid_order_target < v_paid then return jsonb_build_object('success',false,'message','The paid target cannot be lower than the quantity already paid.'); end if;
  update public.store_products set title_fr=trim(p_title_fr),title_en=trim(p_title_en),
    description_fr=nullif(trim(p_description_fr),''),description_en=nullif(trim(p_description_en),''),
    image_url=nullif(trim(p_image_url),''),updated_at=now() where id=v_product_id;
  update public.store_campaigns set price_tnd=p_price_tnd,interest_target=p_interest_target,
    paid_order_target=p_paid_order_target,member_priority_hours=p_member_priority_hours,
    preorder_deadline=p_preorder_deadline,updated_at=now()
  where id=p_campaign_id;
  if v_status='collecting_interest' and v_count>=p_interest_target then
    update public.store_campaigns set
      status=case when p_member_priority_hours=0 then 'preorder_open' else 'interest_target_reached' end,
      priority_until=case when p_member_priority_hours=0 then now() else now()+make_interval(hours=>p_member_priority_hours) end,
      updated_at=now() where id=p_campaign_id;
  end if;
  return jsonb_build_object('success',true);
end;
$$;


ALTER FUNCTION "public"."admin_update_drop_campaign"("p_campaign_id" "uuid", "p_title_fr" "text", "p_title_en" "text", "p_description_fr" "text", "p_description_en" "text", "p_image_url" "text", "p_price_tnd" numeric, "p_interest_target" integer, "p_paid_order_target" integer, "p_member_priority_hours" integer, "p_preorder_deadline" timestamp with time zone) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_update_drop_fulfillment"("p_preorder_id" "uuid", "p_status" "text", "p_note" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
  v_order public.store_preorders%ROWTYPE;
  v_note text;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required.';
  END IF;

  IF p_status NOT IN (
    'not_started',
    'preparing',
    'ready_for_collection',
    'delivered',
    'cancelled'
  ) THEN
    RAISE EXCEPTION 'Invalid fulfillment status.';
  END IF;

  v_note := NULLIF(btrim(p_note), '');

  IF length(COALESCE(v_note, '')) > 2000 THEN
    RAISE EXCEPTION 'Fulfillment note cannot exceed 2000 characters.';
  END IF;

  SELECT *
  INTO v_order
  FROM public.store_preorders
  WHERE id = p_preorder_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Preorder not found.';
  END IF;

  IF v_order.status <> 'paid' THEN
    RAISE EXCEPTION 'Only verified paid orders can be fulfilled.';
  END IF;

  IF v_order.fulfillment_status IS DISTINCT FROM p_status
     OR v_order.fulfillment_note IS DISTINCT FROM v_note THEN

    INSERT INTO public.store_preorder_fulfillment_history (
      preorder_id,
      old_status,
      new_status,
      note,
      changed_by
    )
    VALUES (
      v_order.id,
      v_order.fulfillment_status,
      p_status,
      v_note,
      auth.uid()
    );
  END IF;

  UPDATE public.store_preorders
  SET
    fulfillment_status = p_status,
    fulfillment_note = v_note,
    fulfilled_at = CASE
      WHEN p_status = 'delivered' THEN COALESCE(fulfilled_at, now())
      ELSE NULL
    END,
    fulfilled_by = CASE
      WHEN p_status = 'delivered' THEN COALESCE(fulfilled_by, auth.uid())
      ELSE NULL
    END,
    updated_at = now()
  WHERE id = p_preorder_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Fulfillment updated.'
  );
END;
$$;


ALTER FUNCTION "public"."admin_update_drop_fulfillment"("p_preorder_id" "uuid", "p_status" "text", "p_note" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_update_event_registration_status"("p_registration_id" "uuid", "p_status" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
  v_event_id uuid;
  v_event public.events%ROWTYPE;
  v_registration public.event_registrations%ROWTYPE;
  v_confirmed integer;
  v_promoted_id uuid;
BEGIN
  IF NOT public.is_event_admin() THEN
    RETURN jsonb_build_object('success', false, 'code', 'unauthorized');
  END IF;

  IF p_status IS NULL OR p_status NOT IN (
    'pending', 'confirmed', 'waitlisted', 'cancelled'
  ) THEN
    RETURN jsonb_build_object('success', false, 'code', 'invalid_status');
  END IF;

  SELECT r.event_id
  INTO v_event_id
  FROM public.event_registrations r
  WHERE r.id = p_registration_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'code', 'registration_not_found');
  END IF;

  SELECT *
  INTO v_event
  FROM public.events
  WHERE id = v_event_id
  FOR UPDATE;

  SELECT *
  INTO v_registration
  FROM public.event_registrations
  WHERE id = p_registration_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'code', 'registration_not_found');
  END IF;

  IF p_status = 'confirmed'
     AND v_registration.registration_status IS DISTINCT FROM 'confirmed' THEN

    SELECT count(*)::integer
    INTO v_confirmed
    FROM public.event_registrations
    WHERE event_id = v_event_id
      AND registration_status = 'confirmed';

    IF v_event.capacity IS NOT NULL
       AND v_confirmed >= v_event.capacity THEN
      RETURN jsonb_build_object('success', false, 'code', 'event_full');
    END IF;
  END IF;

  UPDATE public.event_registrations
  SET registration_status = p_status,
      updated_at = now(),
      attendance_status = CASE
        WHEN p_status = 'confirmed' THEN attendance_status
        ELSE 'not_checked_in'
      END,
      checked_in_at = CASE
        WHEN p_status = 'confirmed' THEN checked_in_at
        ELSE NULL
      END,
      checked_in_by = CASE
        WHEN p_status = 'confirmed' THEN checked_in_by
        ELSE NULL
      END
  WHERE id = p_registration_id;

  IF v_registration.registration_status = 'confirmed'
     AND p_status <> 'confirmed' THEN

    SELECT count(*)::integer
    INTO v_confirmed
    FROM public.event_registrations
    WHERE event_id = v_event_id
      AND registration_status = 'confirmed';

    IF v_event.capacity IS NULL OR v_confirmed < v_event.capacity THEN
      SELECT id
      INTO v_promoted_id
      FROM public.event_registrations
      WHERE event_id = v_event_id
        AND registration_status = 'waitlisted'
      ORDER BY registered_at ASC NULLS LAST, id ASC
      LIMIT 1
      FOR UPDATE;

      IF v_promoted_id IS NOT NULL THEN
        UPDATE public.event_registrations
        SET registration_status = 'confirmed',
            attendance_status = 'not_checked_in',
            checked_in_at = NULL,
            checked_in_by = NULL,
            updated_at = now()
        WHERE id = v_promoted_id;
      END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'code', 'updated',
    'promoted_registration_id', v_promoted_id
  );
END;
$$;


ALTER FUNCTION "public"."admin_update_event_registration_status"("p_registration_id" "uuid", "p_status" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_update_member_notes"("p_member_id" "uuid", "p_notes" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Unauthorized: administrator access required';
    END IF;

    IF p_notes IS NOT NULL AND length(p_notes) > 5000 THEN
        RAISE EXCEPTION 'Notes must be 5,000 characters or fewer';
    END IF;

    UPDATE public.members
    SET internal_notes = NULLIF(trim(p_notes), '')
    WHERE id = p_member_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Member not found';
    END IF;

    RETURN jsonb_build_object('success', true);
END;
$$;


ALTER FUNCTION "public"."admin_update_member_notes"("p_member_id" "uuid", "p_notes" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_update_member_status"("p_member_id" "uuid", "p_new_status" "text", "p_note" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_admin_id UUID;
    v_old_status TEXT;
    v_membership_number TEXT;
    v_joined_at DATE;
    v_expires_at DATE;
BEGIN
    -- Verify administrator
    v_admin_id := auth.uid();

    IF v_admin_id IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Unauthorized: administrator access required';
    END IF;

    -- Validate target status
    IF p_new_status NOT IN ('active', 'suspended', 'rejected') THEN
        RAISE EXCEPTION 'Invalid target membership status';
    END IF;

    -- Lock membership
    SELECT status, membership_number, joined_at, expires_at
    INTO v_old_status, v_membership_number, v_joined_at, v_expires_at
    FROM public.members
    WHERE id = p_member_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Membership not found';
    END IF;

    -- Validate allowed transitions
    IF NOT (
        (v_old_status = 'active' AND p_new_status = 'suspended')
        OR
        (v_old_status = 'suspended' AND p_new_status = 'active')
        OR
        (v_old_status = 'pending' AND p_new_status = 'rejected')
    ) THEN
        RAISE EXCEPTION 'Invalid membership transition: % -> %',
            v_old_status, p_new_status;
    END IF;

    -- Reactivation starts a fresh 12-month validity period
    IF v_old_status = 'suspended' AND p_new_status = 'active' THEN
        UPDATE public.members
        SET
            status = p_new_status,
            joined_at = COALESCE(v_joined_at, CURRENT_DATE),
            expires_at = (CURRENT_DATE + INTERVAL '12 months')::DATE
        WHERE id = p_member_id;
    ELSE
        UPDATE public.members
        SET status = p_new_status
        WHERE id = p_member_id;
    END IF;

    -- Attach the administrator's reason to the history
    UPDATE public.membership_history
    SET note = COALESCE(
        NULLIF(TRIM(p_note), ''),
        note
    )
    WHERE id = (
        SELECT h.id
        FROM public.membership_history h
        WHERE h.member_id = p_member_id
          AND h.changed_by = v_admin_id
          AND h.old_status IS NOT DISTINCT FROM v_old_status
          AND h.new_status = p_new_status
        ORDER BY h.created_at DESC, h.id DESC
        LIMIT 1
    );

    -- Return updated membership
    SELECT membership_number, joined_at, expires_at
    INTO v_membership_number, v_joined_at, v_expires_at
    FROM public.members
    WHERE id = p_member_id;

    RETURN jsonb_build_object(
        'success', TRUE,
        'member_id', p_member_id,
        'old_status', v_old_status,
        'new_status', p_new_status,
        'membership_number', v_membership_number,
        'joined_at', v_joined_at,
        'expires_at', v_expires_at
    );
END;
$$;


ALTER FUNCTION "public"."admin_update_member_status"("p_member_id" "uuid", "p_new_status" "text", "p_note" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_verify_donation"("p_donation_id" "uuid", "p_status" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_donation public.donations%ROWTYPE;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Not authorized';
    END IF;

    IF p_status NOT IN ('verified', 'rejected', 'refunded') THEN
        RAISE EXCEPTION 'Invalid status';
    END IF;

    SELECT *
    INTO v_donation
    FROM public.donations
    WHERE id = p_donation_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Donation not found';
    END IF;

    UPDATE public.donations
    SET
        payment_status = p_status,
        verified_by = CASE
            WHEN p_status = 'verified' THEN auth.uid()
            ELSE verified_by
        END,
        verified_at = CASE
            WHEN p_status = 'verified' THEN now()
            ELSE verified_at
        END
    WHERE id = p_donation_id;

    RETURN jsonb_build_object(
        'success', true,
        'donation_id', p_donation_id,
        'status', p_status
    );
END;
$$;


ALTER FUNCTION "public"."admin_verify_donation"("p_donation_id" "uuid", "p_status" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."admin_verify_drop_payment"("p_preorder_id" "uuid", "p_paid" boolean, "p_payment_reference" "text" DEFAULT NULL::"text", "p_payment_note" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_campaign_id uuid;
  v_order_campaign_id uuid;
  v_order_status text;
  v_campaign_status text;
  v_paid integer;
  v_target integer;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required';
  end if;

  if p_paid is null then
    return jsonb_build_object(
      'success', false,
      'message', 'Payment verification decision is required.'
    );
  end if;

  -- Find the campaign associated with this preorder.
  select campaign_id
  into v_campaign_id
  from public.store_preorders
  where id = p_preorder_id;

  if v_campaign_id is null then
    return jsonb_build_object(
      'success', false,
      'message', 'Preorder not found.'
    );
  end if;

  -- Lock campaign first to serialize payment updates
  -- belonging to the same campaign.
  select status
  into v_campaign_status
  from public.store_campaigns
  where id = v_campaign_id
  for update;

  if not found then
    return jsonb_build_object(
      'success', false,
      'message', 'Campaign not found.'
    );
  end if;

  -- Lock and validate the preorder.
  select campaign_id, status
  into v_order_campaign_id, v_order_status
  from public.store_preorders
  where id = p_preorder_id
  for update;

  if not found
     or v_order_campaign_id <> v_campaign_id
     or v_order_status <> 'pending_payment' then
    return jsonb_build_object(
      'success', false,
      'message', 'Preorder not found or already processed.'
    );
  end if;

  -- Only pending payments can be verified or cancelled.
  update public.store_preorders
  set
    status = case
      when p_paid then 'paid'
      else 'cancelled'
    end,
    payment_reference = coalesce(
      nullif(trim(p_payment_reference), ''),
      payment_reference
    ),
    payment_note = coalesce(
      nullif(trim(p_payment_note), ''),
      payment_note
    ),
    paid_at = case
      when p_paid then now()
      else null
    end,
    verified_by = auth.uid(),
    updated_at = now()
  where id = p_preorder_id;

  -- Recalculate from actual paid preorder records.
  select coalesce(sum(quantity), 0)::integer
  into v_paid
  from public.store_preorders
  where campaign_id = v_campaign_id
    and status = 'paid';

  select paid_order_target
  into v_target
  from public.store_campaigns
  where id = v_campaign_id;

  update public.store_campaigns
  set
    paid_quantity = v_paid,
    status = case
      when v_paid >= v_target
        and status in ('interest_target_reached', 'preorder_open')
      then 'order_confirmed'
      else status
    end,
    updated_at = now()
  where id = v_campaign_id;

  return jsonb_build_object(
    'success', true,
    'paid_quantity', v_paid,
    'paid_order_target', v_target,
    'target_reached', v_paid >= v_target,
    'payment_status', case
      when p_paid then 'paid'
      else 'cancelled'
    end
  );
end;
$$;


ALTER FUNCTION "public"."admin_verify_drop_payment"("p_preorder_id" "uuid", "p_paid" boolean, "p_payment_reference" "text", "p_payment_note" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."approve_application"("p_application_id" "uuid", "p_reviewer_notes" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_reviewer_id UUID;
    v_applicant_user_id UUID;
    v_profile_id UUID;
    v_application_status TEXT;
    v_application_full_name TEXT;
    v_application_phone TEXT;

    v_application_id UUID;
    v_member_id UUID;
    v_membership_number TEXT;
    v_joined_at DATE;
    v_expires_at DATE;
BEGIN
    -- 1. Verify administrator permissions.
    v_reviewer_id := auth.uid();

    IF v_reviewer_id IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Permission denied: administrator access required';
    END IF;

    -- 2. Lock and retrieve the application.
    SELECT
        a.applicant_user_id,
        a.status,
        a.full_name,
        a.phone
    INTO
        v_applicant_user_id,
        v_application_status,
        v_application_full_name,
        v_application_phone
    FROM public.applications AS a
    WHERE a.id = p_application_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Application not found';
    END IF;

    -- 3. Verify application status.
    IF v_application_status NOT IN (
        'submitted',
        'under_review',
        'interview'
    ) THEN
        RAISE EXCEPTION
            'Application cannot be approved from status: %',
            v_application_status;
    END IF;

    -- 4. Verify applicant account.
    IF v_applicant_user_id IS NULL THEN
        RAISE EXCEPTION
            'Cannot approve: applicant has no linked account';
    END IF;

    -- 5. Verify applicant profile.
    SELECT p.id
    INTO v_profile_id
    FROM public.profiles AS p
    WHERE p.id = v_applicant_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Cannot approve: applicant profile does not exist';
    END IF;

    -- 6. Preserve existing profile information; fill missing values.
    UPDATE public.profiles AS p
    SET
        full_name = COALESCE(
            NULLIF(BTRIM(p.full_name), ''),
            NULLIF(BTRIM(v_application_full_name), '')
        ),
        phone = COALESCE(
            NULLIF(BTRIM(p.phone), ''),
            NULLIF(BTRIM(v_application_phone), '')
        ),
        updated_at = NOW()
    WHERE p.id = v_profile_id
      AND (
          NULLIF(BTRIM(p.full_name), '') IS NULL
          OR NULLIF(BTRIM(p.phone), '') IS NULL
      );

    -- 7. Prevent duplicate memberships.
    IF EXISTS (
        SELECT 1
        FROM public.members AS m
        WHERE m.user_id = v_profile_id
    ) THEN
        RAISE EXCEPTION 'Applicant already has a membership';
    END IF;

    -- 8. Accept the application.
    UPDATE public.applications AS a
    SET
        status = 'accepted',
        reviewed_by = v_reviewer_id,
        reviewed_at = NOW(),
        reviewer_notes = COALESCE(
            p_reviewer_notes,
            a.reviewer_notes
        )
    WHERE a.id = p_application_id
    RETURNING a.id INTO v_application_id;

    -- 9. Create an active membership.
    INSERT INTO public.members (
        user_id,
        status,
        created_by
    )
    VALUES (
        v_profile_id,
        'active',
        v_reviewer_id
    )
    RETURNING
        id,
        membership_number,
        joined_at,
        expires_at
    INTO
        v_member_id,
        v_membership_number,
        v_joined_at,
        v_expires_at;

    -- 10. Return confirmation.
    RETURN jsonb_build_object(
        'success', TRUE,
        'application_id', v_application_id,
        'application_status', 'accepted',
        'member_id', v_member_id,
        'membership_number', v_membership_number,
        'membership_status', 'active',
        'joined_at', v_joined_at,
        'expires_at', v_expires_at,
        'reviewed_by', v_reviewer_id
    );
END;
$$;


ALTER FUNCTION "public"."approve_application"("p_application_id" "uuid", "p_reviewer_notes" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."audit_financial_transaction"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.financial_audit_log (
      transaction_id, action, new_data, performed_by
    )
    VALUES (
      NEW.id, 'created', to_jsonb(NEW), auth.uid()
    );
    RETURN NEW;

  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.financial_audit_log (
      transaction_id, action, old_data, new_data, performed_by
    )
    VALUES (
      NEW.id, 'updated', to_jsonb(OLD), to_jsonb(NEW), auth.uid()
    );
    RETURN NEW;

  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.financial_audit_log (
      transaction_id, action, old_data, performed_by
    )
    VALUES (
      OLD.id, 'deleted', to_jsonb(OLD), auth.uid()
    );
    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$$;


ALTER FUNCTION "public"."audit_financial_transaction"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."can_access_project"("p_project_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.projects p
        WHERE p.id = p_project_id
          AND (
              public.is_admin()
              OR p.manager_id = (SELECT auth.uid())
              OR p.created_by = (SELECT auth.uid())
              OR (
                  p.department_id IS NOT NULL
                  AND public.is_department_head_of(p.department_id)
              )
              OR EXISTS (
                  SELECT 1
                  FROM public.project_members pm
                  JOIN public.members m ON m.id = pm.member_id
                  WHERE pm.project_id = p.id
                    AND m.user_id = (SELECT auth.uid())
              )
          )
    );
$$;


ALTER FUNCTION "public"."can_access_project"("p_project_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."can_access_task"("p_task_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.tasks t
        WHERE t.id = p_task_id
          AND (
              public.is_admin()
              OR t.assigned_to = (SELECT auth.uid())
              OR t.created_by = (SELECT auth.uid())
              OR public.can_access_project(t.project_id)
          )
    );
$$;


ALTER FUNCTION "public"."can_access_task"("p_task_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."can_manage_finance"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT
        public.is_admin()
        OR public.has_role('treasurer');
$$;


ALTER FUNCTION "public"."can_manage_finance"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."cancel_interview"("p_interview_id" "uuid", "p_reason" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_interview public.interviews%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Unauthorized: administrator access required';
    END IF;

    IF NULLIF(trim(p_reason), '') IS NULL THEN
        RAISE EXCEPTION 'Cancellation reason is required';
    END IF;

    SELECT *
    INTO v_interview
    FROM public.interviews
    WHERE id = p_interview_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Interview not found';
    END IF;

    IF v_interview.status <> 'scheduled' THEN
        RAISE EXCEPTION 'Only scheduled interviews can be cancelled';
    END IF;

    UPDATE public.interviews
    SET
        status = 'cancelled',
        feedback = concat_ws(
            E'\n',
            NULLIF(feedback, ''),
            'Cancellation reason: ' || trim(p_reason)
        )
    WHERE id = p_interview_id
    RETURNING * INTO v_interview;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Interview cancelled successfully',
        'interview_id', v_interview.id,
        'status', v_interview.status,
        'reason', trim(p_reason),
        'updated_at', v_interview.updated_at
    );
END;
$$;


ALTER FUNCTION "public"."cancel_interview"("p_interview_id" "uuid", "p_reason" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."check_application_rate_limit"("p_ip_hash" "text", "p_max_requests" integer DEFAULT 5, "p_window_minutes" integer DEFAULT 60) RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_started_at TIMESTAMPTZ;
    v_count INTEGER;
BEGIN
    INSERT INTO public.application_submission_limits (
        ip_hash, window_started_at, request_count
    )
    VALUES (p_ip_hash, NOW(), 1)
    ON CONFLICT (ip_hash) DO NOTHING;

    SELECT window_started_at, request_count
    INTO v_started_at, v_count
    FROM public.application_submission_limits
    WHERE ip_hash = p_ip_hash
    FOR UPDATE;

    IF v_started_at <= NOW() - make_interval(mins => p_window_minutes) THEN
        UPDATE public.application_submission_limits
        SET window_started_at = NOW(), request_count = 1
        WHERE ip_hash = p_ip_hash;

        RETURN TRUE;
    END IF;

    IF v_count >= p_max_requests THEN
        RETURN FALSE;
    END IF;

    UPDATE public.application_submission_limits
    SET request_count = request_count + 1
    WHERE ip_hash = p_ip_hash;

    RETURN TRUE;
END;
$$;


ALTER FUNCTION "public"."check_application_rate_limit"("p_ip_hash" "text", "p_max_requests" integer, "p_window_minutes" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_department"("p_name_fr" "text", "p_name_en" "text", "p_slug" "text", "p_description_fr" "text" DEFAULT NULL::"text", "p_description_en" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
DECLARE
    v_id UUID;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    IF NULLIF(BTRIM(p_name_fr), '') IS NULL
       OR NULLIF(BTRIM(p_name_en), '') IS NULL
       OR NULLIF(BTRIM(p_slug), '') IS NULL THEN
        RAISE EXCEPTION 'French name, English name and slug are required';
    END IF;

    IF BTRIM(p_slug) !~ '^[a-z0-9]+([_-][a-z0-9]+)*$' THEN
        RAISE EXCEPTION 'Invalid slug format';
    END IF;

    INSERT INTO public.departments (
        name_fr,
        name_en,
        slug,
        description_fr,
        description_en,
        is_active
    )
    VALUES (
        BTRIM(p_name_fr),
        BTRIM(p_name_en),
        BTRIM(p_slug),
        NULLIF(BTRIM(p_description_fr), ''),
        NULLIF(BTRIM(p_description_en), ''),
        TRUE
    )
    RETURNING id INTO v_id;

    RETURN jsonb_build_object(
        'success', TRUE,
        'message', 'Department created',
        'department_id', v_id
    );
END;
$_$;


ALTER FUNCTION "public"."create_department"("p_name_fr" "text", "p_name_en" "text", "p_slug" "text", "p_description_fr" "text", "p_description_en" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_recruitment_campaign"("p_name_fr" "text", "p_name_en" "text", "p_description_fr" "text" DEFAULT NULL::"text", "p_description_en" "text" DEFAULT NULL::"text", "p_start_date" "date" DEFAULT NULL::"date", "p_end_date" "date" DEFAULT NULL::"date") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_campaign public.recruitment_campaigns%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    IF NULLIF(TRIM(p_name_fr), '') IS NULL
       OR NULLIF(TRIM(p_name_en), '') IS NULL THEN
        RAISE EXCEPTION 'Campaign names in French and English are required';
    END IF;

    IF p_start_date IS NOT NULL
       AND p_end_date IS NOT NULL
       AND p_end_date < p_start_date THEN
        RAISE EXCEPTION 'Campaign end date cannot precede start date';
    END IF;

    INSERT INTO public.recruitment_campaigns (
        name_fr,
        name_en,
        description_fr,
        description_en,
        start_date,
        end_date,
        status,
        created_by
    )
    VALUES (
        TRIM(p_name_fr),
        TRIM(p_name_en),
        p_description_fr,
        p_description_en,
        p_start_date,
        p_end_date,
        'draft',
        auth.uid()
    )
    RETURNING * INTO v_campaign;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Recruitment campaign created successfully',
        'campaign', to_jsonb(v_campaign)
    );
END;
$$;


ALTER FUNCTION "public"."create_recruitment_campaign"("p_name_fr" "text", "p_name_en" "text", "p_description_fr" "text", "p_description_en" "text", "p_start_date" "date", "p_end_date" "date") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."delete_recruitment_campaign"("p_campaign_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_campaign public.recruitment_campaigns%ROWTYPE;
    v_application_count INTEGER;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    SELECT *
    INTO v_campaign
    FROM public.recruitment_campaigns
    WHERE id = p_campaign_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Recruitment campaign not found';
    END IF;

    SELECT COUNT(*)
    INTO v_application_count
    FROM public.applications
    WHERE campaign_id = p_campaign_id;

    IF v_application_count > 0 THEN
        RAISE EXCEPTION
            'Cannot delete campaign: % application(s) are attached',
            v_application_count;
    END IF;

    DELETE FROM public.recruitment_campaigns
    WHERE id = p_campaign_id;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Recruitment campaign deleted successfully',
        'campaign_id', p_campaign_id
    );
END;
$$;


ALTER FUNCTION "public"."delete_recruitment_campaign"("p_campaign_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enforce_registration_self_update"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  if public.is_event_admin() then
    return new; -- admins can change anything
  end if;

  if new.event_id              is distinct from old.event_id
     or new.user_id             is distinct from old.user_id
     or new.full_name           is distinct from old.full_name
     or new.email               is distinct from old.email
     or new.phone               is distinct from old.phone
     or new.institution         is distinct from old.institution
     or new.registered_at       is distinct from old.registered_at
  then
    raise exception 'Only registration_status may be changed, and only to cancelled.';
  end if;

  if new.registration_status is distinct from old.registration_status
     and new.registration_status <> 'cancelled'
  then
    raise exception 'Members may only cancel their registration, not set status %.', new.registration_status;
  end if;

  return new;
end;
$$;


ALTER FUNCTION "public"."enforce_registration_self_update"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."expire_memberships"() RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    expired_count INTEGER;
BEGIN
    -- 1. Send membership expiry reminders.
    INSERT INTO public.notifications (
        user_id,
        type,
        title,
        message
    )
    SELECT
        m.user_id,
        reminder.type,
        reminder.title,
        reminder.message
    FROM public.members m
    CROSS JOIN LATERAL (
        VALUES
        (
            30,
            'membership_expiry_30',
            'Membership expires in 30 days',
            'Your CTGC membership ('
              || m.membership_number
              || ') will expire in 30 days, on '
              || TO_CHAR(m.expires_at, 'DD/MM/YYYY')
              || '. Renew your membership to remain active.'
        ),
        (
            7,
            'membership_expiry_7',
            'Membership expires in 7 days',
            'Your CTGC membership ('
              || m.membership_number
              || ') will expire in 7 days, on '
              || TO_CHAR(m.expires_at, 'DD/MM/YYYY')
              || '. Please renew your membership.'
        ),
        (
            0,
            'membership_expiry_today',
            'Membership expires today',
            'Your CTGC membership ('
              || m.membership_number
              || ') expires today. Please renew your membership.'
        )
    ) AS reminder(days_before, type, title, message)
    WHERE m.status = 'active'
      AND m.user_id IS NOT NULL
      AND m.expires_at = CURRENT_DATE + reminder.days_before
      AND NOT EXISTS (
          SELECT 1
          FROM public.notifications n
          WHERE n.user_id = m.user_id
            AND n.type = reminder.type
            AND n.message = reminder.message
            AND n.created_at::date = CURRENT_DATE
      );

    -- 2. Automatically expire memberships past their expiry date.
    UPDATE public.members
    SET
        status = 'expired',
        updated_at = now()
    WHERE status = 'active'
      AND expires_at IS NOT NULL
      AND expires_at < CURRENT_DATE;

    GET DIAGNOSTICS expired_count = ROW_COUNT;

    RETURN expired_count;
END;
$$;


ALTER FUNCTION "public"."expire_memberships"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."generate_membership_number"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_year INTEGER;
    v_number INTEGER;
BEGIN
    -- Generate a number only for active memberships
    IF NEW.status = 'active'
       AND NEW.membership_number IS NULL THEN

        v_year := EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER;

        -- Atomic yearly counter update
        INSERT INTO public.membership_number_counters
            (membership_year, last_number)
        VALUES
            (v_year, 1)
        ON CONFLICT (membership_year)
        DO UPDATE SET
            last_number =
                public.membership_number_counters.last_number + 1
        RETURNING last_number INTO v_number;

        NEW.membership_number :=
            'CTGC-' ||
            v_year::TEXT ||
            '-' ||
            LPAD(v_number::TEXT, 5, '0');
    END IF;

    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."generate_membership_number"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_ctgc_admin_dashboard"() RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_membership JSONB;
    v_recruitment JSONB;
    v_events JSONB;
    v_departments JSONB;
    v_recent_activity JSONB;
    v_overview JSONB;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    v_membership := public.get_membership_dashboard();
    v_recruitment := public.get_recruitment_campaign_dashboard();
    v_events := public.get_event_dashboard();
    v_departments := public.get_departments_admin();

    SELECT jsonb_build_object(
        'total_members', (SELECT COUNT(*) FROM public.members),
        'active_members', (SELECT COUNT(*) FROM public.members WHERE status = 'active'),
        'total_applications', (SELECT COUNT(*) FROM public.applications),
        'pending_applications', (SELECT COUNT(*) FROM public.applications WHERE status = 'submitted'),
        'total_campaigns', (SELECT COUNT(*) FROM public.recruitment_campaigns),
        'open_campaigns', (SELECT COUNT(*) FROM public.recruitment_campaigns WHERE status = 'open'),
        'total_interviews', (SELECT COUNT(*) FROM public.interviews),
        'upcoming_interviews', (
            SELECT COUNT(*) FROM public.interviews
            WHERE status = 'scheduled' AND scheduled_at >= NOW()
        ),
        'total_events', (SELECT COUNT(*) FROM public.events),
        'published_events', (SELECT COUNT(*) FROM public.events WHERE status = 'published'),
        'total_registrations', (SELECT COUNT(*) FROM public.event_registrations),
        'total_departments', (SELECT COUNT(*) FROM public.departments),
        'active_departments', (SELECT COUNT(*) FROM public.departments WHERE is_active = TRUE)
    )
    INTO v_overview;

    -- Corrected: sort and limit in the subquery,
    -- then aggregate the resulting rows.
    SELECT COALESCE(
        jsonb_agg(
            to_jsonb(activity)
            ORDER BY activity.occurred_at DESC
        ),
        '[]'::JSONB
    )
    INTO v_recent_activity
    FROM (
        SELECT *
        FROM (
            SELECT
                'membership'::TEXT AS activity_type,
                mh.id AS activity_id,
                mh.member_id AS record_id,
                mh.changed_by,
                mh.created_at AS occurred_at,
                jsonb_build_object(
                    'old_status', mh.old_status,
                    'new_status', mh.new_status,
                    'membership_number', mh.membership_number,
                    'note', mh.note
                ) AS details
            FROM public.membership_history mh

            UNION ALL

            SELECT
                'application',
                ah.id,
                ah.application_id,
                ah.changed_by,
                ah.created_at,
                jsonb_build_object(
                    'old_status', ah.old_status,
                    'new_status', ah.new_status,
                    'note', ah.note
                )
            FROM public.application_history ah

            UNION ALL

            SELECT
                'interview',
                ih.id,
                ih.interview_id,
                ih.changed_by,
                ih.changed_at,
                jsonb_build_object(
                    'action', ih.action,
                    'old_values', ih.old_values,
                    'new_values', ih.new_values
                )
            FROM public.interview_history ih

            UNION ALL

            SELECT
                'recruitment_campaign',
                ch.id,
                ch.campaign_id,
                ch.changed_by,
                ch.changed_at,
                jsonb_build_object(
                    'campaign_name', ch.campaign_name,
                    'action', ch.action,
                    'old_values', ch.old_values,
                    'new_values', ch.new_values
                )
            FROM public.recruitment_campaign_history ch
        ) AS all_activity
        ORDER BY occurred_at DESC
        LIMIT 20
    ) AS activity;

    RETURN jsonb_build_object(
        'success', TRUE,
        'generated_at', NOW(),
        'overview', v_overview,
        'modules', jsonb_build_object(
            'membership', v_membership,
            'recruitment', v_recruitment,
            'events', v_events,
            'departments', v_departments
        ),
        'recent_activity', v_recent_activity,
        'recent_activity_sources', jsonb_build_array(
            'membership_history',
            'application_history',
            'interview_history',
            'recruitment_campaign_history'
        )
    );
END;
$$;


ALTER FUNCTION "public"."get_ctgc_admin_dashboard"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_departments_admin"() RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    RETURN jsonb_build_object(
        'success', TRUE,
        'total', (SELECT COUNT(*) FROM public.departments),
        'active', (
            SELECT COUNT(*) FROM public.departments WHERE is_active
        ),
        'inactive', (
            SELECT COUNT(*) FROM public.departments WHERE NOT is_active
        ),
        'departments', (
            SELECT COALESCE(
                jsonb_agg(to_jsonb(d) ORDER BY d.name_fr),
                '[]'::JSONB
            )
            FROM public.departments d
        )
    );
END;
$$;


ALTER FUNCTION "public"."get_departments_admin"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_drop_order_tracking"("p_tracking_token" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_order record;
BEGIN
    IF p_tracking_token IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Invalid tracking reference.'
        );
    END IF;

    SELECT
        sp.id,
        sp.quantity,
        sp.unit_price_tnd,
        sp.status,
        COALESCE(sp.fulfillment_status, 'not_started') AS fulfillment_status,
        sp.fulfilled_at,
        sp.created_at,
        COALESCE(prod.title_en, prod.title_fr, 'Community Drop') AS product_title,
        sc.status AS campaign_status
    INTO v_order
    FROM public.store_preorders sp
    JOIN public.store_campaigns sc
      ON sc.id = sp.campaign_id
    JOIN public.store_products prod
      ON prod.id = sc.product_id
    WHERE sp.tracking_token = p_tracking_token;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Order not found.'
        );
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'order', jsonb_build_object(
            'order_id', v_order.id,
            'product_title', v_order.product_title,
            'quantity', v_order.quantity,
            'unit_price_tnd', v_order.unit_price_tnd,
            'total_tnd', v_order.quantity * v_order.unit_price_tnd,
            'payment_status', v_order.status,
            'fulfillment_status', v_order.fulfillment_status,
            'fulfilled_at', v_order.fulfilled_at,
            'created_at', v_order.created_at,
            'campaign_status', v_order.campaign_status
        )
    );
END;
$$;


ALTER FUNCTION "public"."get_drop_order_tracking"("p_tracking_token" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_event_dashboard"() RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_event_admin() THEN
        RAISE EXCEPTION 'Event administrator access required';
    END IF;

    RETURN jsonb_build_object(
        'success', TRUE,

        'events', (
            SELECT jsonb_build_object(
                'total', COUNT(*),
                'draft', COUNT(*) FILTER (WHERE status = 'draft'),
                'published', COUNT(*) FILTER (WHERE status = 'published'),
                'completed', COUNT(*) FILTER (WHERE status = 'completed'),
                'cancelled', COUNT(*) FILTER (WHERE status = 'cancelled'),
                'upcoming', COUNT(*) FILTER (
                    WHERE status = 'published'
                    AND start_date > NOW()
                )
            )
            FROM public.events
        ),

        'registrations', (
            SELECT jsonb_build_object(
                'total', COUNT(*),
                'confirmed', COUNT(*) FILTER (
                    WHERE registration_status = 'confirmed'
                ),
                'pending', COUNT(*) FILTER (
                    WHERE registration_status = 'pending'
                ),
                'waitlisted', COUNT(*) FILTER (
                    WHERE registration_status = 'waitlisted'
                ),
                'cancelled', COUNT(*) FILTER (
                    WHERE registration_status = 'cancelled'
                )
            )
            FROM public.event_registrations
        ),

        'attendance', (
            SELECT jsonb_build_object(
                'present', COUNT(*) FILTER (
                    WHERE attendance_status = 'present'
                ),
                'late', COUNT(*) FILTER (
                    WHERE attendance_status = 'late'
                ),
                'absent', COUNT(*) FILTER (
                    WHERE attendance_status = 'absent'
                ),
                'excused', COUNT(*) FILTER (
                    WHERE attendance_status = 'excused'
                )
            )
            FROM public.event_attendance
        ),

        'certificates', (
            SELECT jsonb_build_object(
                'issued', COUNT(*) FILTER (WHERE status = 'issued'),
                'revoked', COUNT(*) FILTER (WHERE status = 'revoked')
            )
            FROM public.event_certificates
        )
    );
END;
$$;


ALTER FUNCTION "public"."get_event_dashboard"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_event_registrations"("p_event_id" "uuid", "p_search" "text" DEFAULT NULL::"text", "p_status" "text" DEFAULT NULL::"text", "p_limit" integer DEFAULT 25, "p_offset" integer DEFAULT 0) RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_total BIGINT;
    v_rows JSONB;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_event_admin() THEN
        RAISE EXCEPTION 'Event administrator access required';
    END IF;

    IF p_event_id IS NULL THEN
        RAISE EXCEPTION 'Event ID is required';
    END IF;

    IF p_status IS NOT NULL AND p_status NOT IN (
        'pending', 'confirmed', 'cancelled', 'waitlisted'
    ) THEN
        RAISE EXCEPTION 'Invalid registration status';
    END IF;

    IF p_limit NOT BETWEEN 1 AND 100
       OR p_offset < 0 THEN
        RAISE EXCEPTION 'Invalid pagination parameters';
    END IF;

    SELECT COUNT(*)
    INTO v_total
    FROM public.event_registrations r
    WHERE r.event_id = p_event_id
      AND (p_status IS NULL OR r.registration_status = p_status)
      AND (
          NULLIF(BTRIM(p_search), '') IS NULL
          OR r.full_name ILIKE '%' || BTRIM(p_search) || '%'
          OR r.email ILIKE '%' || BTRIM(p_search) || '%'
          OR r.phone ILIKE '%' || BTRIM(p_search) || '%'
      );

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'registration', to_jsonb(r),
                'attendance', to_jsonb(a)
            )
            ORDER BY r.registered_at DESC
        ),
        '[]'::JSONB
    )
    INTO v_rows
    FROM (
        SELECT *
        FROM public.event_registrations r
        WHERE r.event_id = p_event_id
          AND (p_status IS NULL OR r.registration_status = p_status)
          AND (
              NULLIF(BTRIM(p_search), '') IS NULL
              OR r.full_name ILIKE '%' || BTRIM(p_search) || '%'
              OR r.email ILIKE '%' || BTRIM(p_search) || '%'
              OR r.phone ILIKE '%' || BTRIM(p_search) || '%'
          )
        ORDER BY r.registered_at DESC
        LIMIT p_limit OFFSET p_offset
    ) r
    LEFT JOIN public.event_attendance a
        ON a.registration_id = r.id;

    RETURN jsonb_build_object(
        'success', TRUE,
        'total', v_total,
        'limit', p_limit,
        'offset', p_offset,
        'registrations', v_rows
    );
END;
$$;


ALTER FUNCTION "public"."get_event_registrations"("p_event_id" "uuid", "p_search" "text", "p_status" "text", "p_limit" integer, "p_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_membership_dashboard"() RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_result JSONB;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    SELECT jsonb_build_object(
        'total_members', COUNT(*),

        'active_members',
            COUNT(*) FILTER (WHERE status = 'active'),

        'pending_members',
            COUNT(*) FILTER (WHERE status = 'pending'),

        'suspended_members',
            COUNT(*) FILTER (WHERE status = 'suspended'),

        'expired_members',
            COUNT(*) FILTER (WHERE status = 'expired'),

        'rejected_members',
            COUNT(*) FILTER (WHERE status = 'rejected'),

        'expiring_within_7_days',
            COUNT(*) FILTER (
                WHERE status = 'active'
                  AND expires_at BETWEEN CURRENT_DATE
                                      AND CURRENT_DATE + 7
            ),

        'expiring_within_30_days',
            COUNT(*) FILTER (
                WHERE status = 'active'
                  AND expires_at BETWEEN CURRENT_DATE
                                      AND CURRENT_DATE + 30
            ),

        'expiring_within_60_days',
            COUNT(*) FILTER (
                WHERE status = 'active'
                  AND expires_at BETWEEN CURRENT_DATE
                                      AND CURRENT_DATE + 60
            ),

        'past_expiry_date',
            COUNT(*) FILTER (
                WHERE status = 'active'
                  AND expires_at < CURRENT_DATE
            ),

        'new_members_last_12_months',
            COUNT(*) FILTER (
                WHERE created_at >= CURRENT_DATE - INTERVAL '12 months'
            ),

        'monthly_membership_growth',
            (
                SELECT COALESCE(
                    jsonb_agg(
                        jsonb_build_object(
                            'month', TO_CHAR(month_start, 'YYYY-MM'),
                            'new_members', member_count
                        )
                        ORDER BY month_start
                    ),
                    '[]'::JSONB
                )
                FROM (
                    SELECT
                        date_trunc('month', created_at)::DATE AS month_start,
                        COUNT(*) AS member_count
                    FROM public.members
                    WHERE created_at >=
                        date_trunc('month', CURRENT_DATE)
                        - INTERVAL '11 months'
                    GROUP BY date_trunc('month', created_at)
                ) monthly
            )
    )
    INTO v_result
    FROM public.members;

    RETURN jsonb_build_object(
        'success', TRUE,
        'generated_at', NOW(),
        'statistics', v_result
    );
END;
$$;


ALTER FUNCTION "public"."get_membership_dashboard"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_monthly_donor_rankings"("p_year" integer DEFAULT (EXTRACT("year" FROM CURRENT_DATE))::integer, "p_month" integer DEFAULT (EXTRACT("month" FROM CURRENT_DATE))::integer) RETURNS TABLE("donor_name" "text", "donor_type" "text", "total_donated" numeric, "rank_position" bigint)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT
        ranked.donor_name,
        ranked.donor_type,

        CASE
            WHEN settings.show_amounts THEN ranked.total_donated
            ELSE NULL
        END,

        ranked.rank_position

    FROM (
        SELECT
            d.donor_name,
            d.donor_type,
            SUM(d.amount)::numeric AS total_donated,

            DENSE_RANK() OVER (
                ORDER BY SUM(d.amount) DESC
            ) AS rank_position

        FROM public.donations d

        WHERE d.payment_status = 'verified'
          AND d.is_anonymous = false
          AND d.created_at >= make_date(p_year, p_month, 1)
          AND d.created_at < (
              make_date(p_year, p_month, 1) + interval '1 month'
          )

        GROUP BY d.donor_name, d.donor_type
    ) ranked

    CROSS JOIN LATERAL (
        SELECT
            COALESCE(
                (
                    SELECT s.show_amounts
                    FROM public.donation_recognition_settings s
                    ORDER BY s.updated_at DESC
                    LIMIT 1
                ),
                false
            ) AS show_amounts
    ) settings

    WHERE ranked.rank_position <= 3

    ORDER BY ranked.rank_position;
$$;


ALTER FUNCTION "public"."get_monthly_donor_rankings"("p_year" integer, "p_month" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_public_donation_campaigns"() RETURNS TABLE("campaign_id" "uuid", "title_fr" "text", "title_en" "text", "title_ar" "text", "description_fr" "text", "description_en" "text", "description_ar" "text", "target_amount" numeric, "currency" "text", "starts_at" "date", "ends_at" "date", "status" "text", "collected_amount" numeric, "donor_count" bigint)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT
        c.id,
        c.title_fr,
        c.title_en,
        c.title_ar,
        c.description_fr,
        c.description_en,
        c.description_ar,
        c.target_amount,
        c.currency,
        c.starts_at,
        c.ends_at,
        c.status,
        COALESCE(SUM(d.amount), 0)::numeric,
        COUNT(d.id)::bigint

    FROM public.donation_campaigns c

    LEFT JOIN public.donations d
        ON d.campaign_id = c.id
       AND d.payment_status = 'verified'

    WHERE c.status IN ('active', 'completed')

    GROUP BY c.id

    ORDER BY c.created_at DESC;
$$;


ALTER FUNCTION "public"."get_public_donation_campaigns"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_public_donor_leaderboard"("p_limit" integer DEFAULT 10) RETURNS TABLE("donor_name" "text", "donor_type" "text", "total_donated" numeric, "donation_count" bigint)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT
        d.donor_name,
        d.donor_type,

        CASE
            WHEN bool_or(d.hide_amount) THEN NULL
            ELSE SUM(d.amount)::numeric
        END,

        COUNT(*)::bigint

    FROM public.donations d

    WHERE d.payment_status = 'verified'
      AND d.is_anonymous = false

    GROUP BY d.donor_name, d.donor_type

    ORDER BY SUM(d.amount) DESC

    LIMIT LEAST(GREATEST(COALESCE(p_limit, 10), 1), 100);
$$;


ALTER FUNCTION "public"."get_public_donor_leaderboard"("p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_public_drop_campaigns"() RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select jsonb_build_object(
    'campaigns', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', c.id,
          'status', case
            when c.status = 'interest_target_reached'
              and c.priority_until is not null
              and c.priority_until <= now()
            then 'preorder_open'
            else c.status
          end,
          'price_tnd', c.price_tnd,
          'interest_target', c.interest_target,
          'paid_order_target', c.paid_order_target,
          'member_priority_hours', c.member_priority_hours,
          'priority_until', c.priority_until,
          'preorder_deadline', c.preorder_deadline,
          'interest_count', c.interest_count,
          'paid_quantity', c.paid_quantity,
          'created_at', c.created_at,
          'title_fr', p.title_fr,
          'title_en', p.title_en,
          'description_fr', p.description_fr,
          'description_en', p.description_en,
          'image_url', p.image_url,
          'category', p.category,
          'member_priority_access', exists (
            select 1
            from public.members m
            where m.user_id = auth.uid()
              and m.status = 'active'
              and (m.expires_at is null or m.expires_at::date >= current_date)
          ),
          'pending_preorders', (
            select count(*)
            from public.store_preorders o
            where o.campaign_id = c.id
              and o.status = 'pending_payment'
          )
        ) order by c.created_at desc
      )
      from public.store_campaigns c
      join public.store_products p on p.id = c.product_id
      where c.status not in ('draft', 'expired')
        and p.is_active = true
    ), '[]'::jsonb)
  );
$$;


ALTER FUNCTION "public"."get_public_drop_campaigns"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_public_event_registration_stats"() RETURNS TABLE("event_id" "uuid", "confirmed_count" integer, "waitlisted_count" integer, "spots_remaining" integer)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  SELECT
    e.id,
    count(r.id) FILTER (
      WHERE r.registration_status = 'confirmed'
    )::integer,
    count(r.id) FILTER (
      WHERE r.registration_status = 'waitlisted'
    )::integer,
    CASE
      WHEN e.capacity IS NULL THEN NULL
      ELSE greatest(
        e.capacity - count(r.id) FILTER (
          WHERE r.registration_status = 'confirmed'
        )::integer,
        0
      )
    END
  FROM public.events e
  LEFT JOIN public.event_registrations r
    ON r.event_id = e.id
  WHERE e.status = 'published'
  GROUP BY e.id, e.capacity;
$$;


ALTER FUNCTION "public"."get_public_event_registration_stats"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_recruitment_application_details"("p_application_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
DECLARE
    v_result jsonb;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Unauthorized';
    END IF;

    SELECT jsonb_build_object(
        'success', true,
        'application', to_jsonb(a),
        'applicant_profile', CASE
            WHEN p.id IS NOT NULL THEN jsonb_build_object(
                'id', p.id,
                'full_name', p.full_name,
                'phone', p.phone,
                'avatar_url', p.avatar_url,
                'locale', p.locale
            )
            ELSE NULL
        END,
        'campaign', CASE
            WHEN c.id IS NOT NULL THEN jsonb_build_object(
                'id', c.id,
                'name_fr', c.name_fr,
                'name_en', c.name_en,
                'status', c.status,
                'start_date', c.start_date,
                'end_date', c.end_date
            )
            ELSE NULL
        END,
        'department', CASE
            WHEN d.id IS NOT NULL THEN jsonb_build_object(
                'id', d.id,
                'name_fr', d.name_fr,
                'name_en', d.name_en,
                'slug', d.slug
            )
            ELSE NULL
        END,
        'history', COALESCE((
            SELECT jsonb_agg(
                to_jsonb(h) ORDER BY h.created_at DESC
            )
            FROM public.application_history h
            WHERE h.application_id = a.id
        ), '[]'::jsonb)
    )
    INTO v_result
    FROM public.applications a
    LEFT JOIN public.profiles p ON p.id = a.applicant_user_id
    LEFT JOIN public.recruitment_campaigns c ON c.id = a.campaign_id
    LEFT JOIN public.departments d ON d.id = a.preferred_department_id
    WHERE a.id = p_application_id;

    IF v_result IS NULL THEN
        RAISE EXCEPTION 'Application not found';
    END IF;

    RETURN v_result;
END;
$$;


ALTER FUNCTION "public"."get_recruitment_application_details"("p_application_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_recruitment_campaign_dashboard"() RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_result JSONB;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', c.id,
                'name_fr', c.name_fr,
                'name_en', c.name_en,
                'description_fr', c.description_fr,
                'description_en', c.description_en,
                'status', c.status,
                'start_date', c.start_date,
                'end_date', c.end_date,
                'created_at', c.created_at,
                'updated_at', c.updated_at,
                'total_applications', a.total,
                'submitted', a.submitted,
                'under_review', a.under_review,
                'interview', a.interview,
                'accepted', a.accepted,
                'rejected', a.rejected,
                'waitlisted', a.waitlisted,
                'withdrawn', a.withdrawn
            )
            ORDER BY c.created_at DESC
        ),
        '[]'::JSONB
    )
    INTO v_result
    FROM public.recruitment_campaigns c
    CROSS JOIN LATERAL (
        SELECT
            COUNT(*) AS total,
            COUNT(*) FILTER (WHERE status = 'submitted') AS submitted,
            COUNT(*) FILTER (WHERE status = 'under_review') AS under_review,
            COUNT(*) FILTER (WHERE status = 'interview') AS interview,
            COUNT(*) FILTER (WHERE status = 'accepted') AS accepted,
            COUNT(*) FILTER (WHERE status = 'rejected') AS rejected,
            COUNT(*) FILTER (WHERE status = 'waitlisted') AS waitlisted,
            COUNT(*) FILTER (WHERE status = 'withdrawn') AS withdrawn
        FROM public.applications
        WHERE campaign_id = c.id
    ) a;

    RETURN jsonb_build_object(
        'success', true,
        'total_campaigns', jsonb_array_length(v_result),
        'campaigns', v_result
    );
END;
$$;


ALTER FUNCTION "public"."get_recruitment_campaign_dashboard"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name)
    VALUES (
        NEW.id,
        NEW.raw_user_meta_data ->> 'full_name'
    );

    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."has_role"("p_role_name" "text") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.user_roles ur
        JOIN public.roles r ON r.id = ur.role_id
        WHERE ur.user_id = (SELECT auth.uid())
          AND r.name = p_role_name
    );
$$;


ALTER FUNCTION "public"."has_role"("p_role_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_active_member"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select exists (
    select 1
    from members m
    where m.user_id = auth.uid()
      and m.status = 'active'
  );
$$;


ALTER FUNCTION "public"."is_active_member"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_admin"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT
        public.has_role('super_admin')
        OR public.has_role('president');
$$;


ALTER FUNCTION "public"."is_admin"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_department_head_of"("p_department_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.team_assignments ta
        JOIN public.members m ON m.id = ta.member_id
        WHERE m.user_id = (SELECT auth.uid())
          AND ta.department_id = p_department_id
          AND ta.start_date <= CURRENT_DATE
          AND (
              ta.end_date IS NULL
              OR ta.end_date >= CURRENT_DATE
          )
    )
    AND public.has_role('department_head');
$$;


ALTER FUNCTION "public"."is_department_head_of"("p_department_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_event_admin"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT
        public.is_admin()
        OR public.has_role('secretary')
        OR public.has_role('department_head');
$$;


ALTER FUNCTION "public"."is_event_admin"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_registration_open"("p_event_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select exists (
    select 1 from events e
    where e.id = p_event_id
      and e.status = 'published'
      and (e.registration_open_at  is null or e.registration_open_at  <= now())
      and (e.registration_close_at is null or e.registration_close_at >= now())
  );
$$;


ALTER FUNCTION "public"."is_registration_open"("p_event_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."issue_event_certificate"("p_registration_id" "uuid", "p_certificate_type" "text" DEFAULT 'participation'::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_name TEXT;
    v_status TEXT;
    v_certificate UUID;
    v_number TEXT;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_event_admin() THEN
        RAISE EXCEPTION 'Event administrator access required';
    END IF;

    IF p_certificate_type NOT IN (
        'participation', 'completion', 'achievement', 'speaker'
    ) THEN
        RAISE EXCEPTION 'Invalid certificate type';
    END IF;

    SELECT r.full_name, a.attendance_status
    INTO v_name, v_status
    FROM public.event_registrations r
    LEFT JOIN public.event_attendance a
        ON a.registration_id = r.id
    WHERE r.id = p_registration_id
    FOR UPDATE OF r;

    IF v_name IS NULL THEN
        RAISE EXCEPTION 'Registration not found';
    END IF;

    IF v_status NOT IN ('present', 'late') THEN
        RAISE EXCEPTION 'Attendance must be present or late before certificate issuance';
    END IF;

    v_number :=
        'CTGC-' ||
        TO_CHAR(CURRENT_DATE, 'YYYY') ||
        '-' ||
        UPPER(SUBSTRING(
            REPLACE(gen_random_uuid()::TEXT, '-', ''),
            1, 10
        ));

    INSERT INTO public.event_certificates (
        registration_id,
        certificate_number,
        recipient_name,
        certificate_type,
        issued_by
    )
    VALUES (
        p_registration_id,
        v_number,
        v_name,
        p_certificate_type,
        auth.uid()
    )
    RETURNING id INTO v_certificate;

    RETURN jsonb_build_object(
        'success', TRUE,
        'certificate_id', v_certificate,
        'certificate_number', v_number,
        'recipient_name', v_name
    );
END;
$$;


ALTER FUNCTION "public"."issue_event_certificate"("p_registration_id" "uuid", "p_certificate_type" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."link_application_to_verified_account"("p_application_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_application public.applications%ROWTYPE;
    v_user_id uuid;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Unauthorized';
    END IF;

    SELECT *
    INTO v_application
    FROM public.applications
    WHERE id = p_application_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Application not found'
        );
    END IF;

    IF v_application.applicant_user_id IS NOT NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Application is already linked to an account'
        );
    END IF;

    SELECT id
    INTO v_user_id
    FROM auth.users
    WHERE lower(email) = lower(v_application.email)
      AND email_confirmed_at IS NOT NULL
    LIMIT 1;

    IF v_user_id IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'No verified CTGC account found with this email'
        );
    END IF;

    -- Populate missing profile information without overwriting
    -- existing non-empty user profile values.
    UPDATE public.profiles
    SET
        full_name = COALESCE(
            NULLIF(BTRIM(full_name), ''),
            NULLIF(BTRIM(v_application.full_name), '')
        ),
        phone = COALESCE(
            NULLIF(BTRIM(phone), ''),
            NULLIF(BTRIM(v_application.phone), '')
        ),
        updated_at = NOW()
    WHERE id = v_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Account profile does not exist';
    END IF;

    UPDATE public.applications
    SET applicant_user_id = v_user_id
    WHERE id = p_application_id;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Application successfully linked to verified account',
        'application_id', p_application_id,
        'user_id', v_user_id
    );
END;
$$;


ALTER FUNCTION "public"."link_application_to_verified_account"("p_application_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."log_interview_history"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_action TEXT;
BEGIN
    IF TG_OP = 'INSERT' THEN
        v_action := 'created';

        INSERT INTO public.interview_history (
            interview_id,
            changed_by,
            action,
            old_values,
            new_values
        )
        VALUES (
            NEW.id,
            auth.uid(),
            v_action,
            NULL,
            to_jsonb(NEW)
        );

        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        IF OLD IS DISTINCT FROM NEW THEN
            v_action := 'updated';

            INSERT INTO public.interview_history (
                interview_id,
                changed_by,
                action,
                old_values,
                new_values
            )
            VALUES (
                NEW.id,
                auth.uid(),
                v_action,
                to_jsonb(OLD),
                to_jsonb(NEW)
            );
        END IF;

        RETURN NEW;
    END IF;

    RETURN NULL;
END;
$$;


ALTER FUNCTION "public"."log_interview_history"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."log_membership_history"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN

    -- Record initial membership registration
    IF TG_OP = 'INSERT' THEN

        INSERT INTO public.membership_history (
            member_id,
            old_status,
            new_status,
            membership_number,
            changed_by,
            note
        )
        VALUES (
            NEW.id,
            NULL,
            NEW.status,
            NEW.membership_number,
            (SELECT auth.uid()),
            'Initial membership registration'
        );

        RETURN NEW;
    END IF;

    -- Record status or membership number changes
    IF OLD.status IS DISTINCT FROM NEW.status
       OR OLD.membership_number IS DISTINCT FROM NEW.membership_number
    THEN

        INSERT INTO public.membership_history (
            member_id,
            old_status,
            new_status,
            membership_number,
            changed_by,
            note
        )
        VALUES (
            NEW.id,
            OLD.status,
            NEW.status,
            NEW.membership_number,
            (SELECT auth.uid()),
            CASE
                WHEN OLD.status IS DISTINCT FROM NEW.status
                THEN 'Membership status changed'
                ELSE 'Membership number changed'
            END
        );

    END IF;

    RETURN NEW;

END;
$$;


ALTER FUNCTION "public"."log_membership_history"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."log_recruitment_campaign_deletion"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
    INSERT INTO public.recruitment_campaign_history (
        campaign_id,
        campaign_name,
        changed_by,
        action,
        old_values,
        new_values
    )
    VALUES (
        OLD.id,
        OLD.name_fr,
        auth.uid(),
        'deleted',
        to_jsonb(OLD),
        NULL
    );

    RETURN OLD;
END;
$$;


ALTER FUNCTION "public"."log_recruitment_campaign_deletion"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."log_recruitment_campaign_history"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_action TEXT;
BEGIN
    IF TG_OP = 'INSERT' THEN
        v_action := 'created';

        INSERT INTO public.recruitment_campaign_history (
            campaign_id,
            campaign_name,
            changed_by,
            action,
            old_values,
            new_values
        )
        VALUES (
            NEW.id,
            NEW.name_fr,
            auth.uid(),
            v_action,
            NULL,
            to_jsonb(NEW)
        );

        RETURN NEW;

    ELSIF TG_OP = 'UPDATE' THEN
        IF NEW IS NOT DISTINCT FROM OLD THEN
            RETURN NEW;
        END IF;

        IF OLD.status IS DISTINCT FROM NEW.status
           AND NEW.status = 'open' THEN
            v_action := 'opened';

        ELSIF OLD.status IS DISTINCT FROM NEW.status
           AND NEW.status = 'closed' THEN
            v_action := 'closed';

        ELSE
            v_action := 'updated';
        END IF;

        INSERT INTO public.recruitment_campaign_history (
            campaign_id,
            campaign_name,
            changed_by,
            action,
            old_values,
            new_values
        )
        VALUES (
            NEW.id,
            NEW.name_fr,
            auth.uid(),
            v_action,
            to_jsonb(OLD),
            to_jsonb(NEW)
        );

        RETURN NEW;
    END IF;

    RETURN NULL;
END;
$$;


ALTER FUNCTION "public"."log_recruitment_campaign_history"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."mark_event_attendance"("p_registration_id" "uuid", "p_attendance_status" "text", "p_notes" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_registration UUID;
    v_attendance UUID;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_event_admin() THEN
        RAISE EXCEPTION 'Event administrator access required';
    END IF;

    IF p_attendance_status NOT IN (
        'not_marked', 'present', 'absent', 'late', 'excused'
    ) THEN
        RAISE EXCEPTION 'Invalid attendance status';
    END IF;

    SELECT id INTO v_registration
    FROM public.event_registrations
    WHERE id = p_registration_id
    FOR UPDATE;

    IF v_registration IS NULL THEN
        RAISE EXCEPTION 'Registration not found';
    END IF;

    INSERT INTO public.event_attendance (
        registration_id,
        attendance_status,
        check_in_time,
        checked_by,
        notes
    )
    VALUES (
        p_registration_id,
        p_attendance_status,
        CASE
            WHEN p_attendance_status IN ('present', 'late')
            THEN NOW()
            ELSE NULL
        END,
        auth.uid(),
        p_notes
    )
    ON CONFLICT (registration_id)
    DO UPDATE SET
        attendance_status = EXCLUDED.attendance_status,
        check_in_time = EXCLUDED.check_in_time,
        checked_by = EXCLUDED.checked_by,
        notes = EXCLUDED.notes,
        updated_at = NOW()
    RETURNING id INTO v_attendance;

    RETURN jsonb_build_object(
        'success', TRUE,
        'attendance_id', v_attendance,
        'registration_id', p_registration_id,
        'attendance_status', p_attendance_status
    );
END;
$$;


ALTER FUNCTION "public"."mark_event_attendance"("p_registration_id" "uuid", "p_attendance_status" "text", "p_notes" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."notify_admins_new_application"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
  INSERT INTO public.notifications (
    user_id,
    type,
    title,
    message,
    href
  )
  SELECT DISTINCT
    ur.user_id,
    'new_application',
    'New membership application',
    'A new application has been submitted by '
      || COALESCE(NULLIF(BTRIM(NEW.full_name), ''), 'an applicant')
      || '.',
    '/protected/applications/' || NEW.id::text
  FROM public.user_roles ur
  WHERE ur.role_id IN (5, 6, 8, 9);

  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."notify_admins_new_application"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."notify_applicant_on_application_decision"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
  -- Only notify applicants with linked accounts.
  IF NEW.applicant_user_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Notify when an application is accepted.
  IF NEW.status = 'accepted' THEN
    INSERT INTO public.notifications (
      user_id,
      type,
      title,
      message
    )
    VALUES (
      NEW.applicant_user_id,
      'application_accepted',
      'Application accepted',
      'Congratulations! Your CTGC application has been accepted and your membership has been created.'
    );

  -- Notify when an application is rejected.
  ELSIF NEW.status = 'rejected' THEN
    INSERT INTO public.notifications (
      user_id,
      type,
      title,
      message
    )
    VALUES (
      NEW.applicant_user_id,
      'application_rejected',
      'Application update',
      'After reviewing your application, CTGC is unable to accept your application at this time.'
    );
  END IF;

  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."notify_applicant_on_application_decision"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."notify_media_submission_decision"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
  IF OLD.status = 'pending'
     AND NEW.status IN ('approved', 'rejected')
     AND OLD.status IS DISTINCT FROM NEW.status THEN

    INSERT INTO public.notifications (
      user_id,
      type,
      title,
      message,
      href,
      is_read,
      created_at
    )
    VALUES (
      NEW.uploaded_by,
      CASE
        WHEN NEW.status = 'approved' THEN 'media_approved'
        ELSE 'media_rejected'
      END,
      CASE
        WHEN NEW.status = 'approved' THEN 'Media approved · Média approuvé'
        ELSE 'Media not approved · Média refusé'
      END,
      CASE
        WHEN NEW.status = 'approved' THEN
          'Your submission "' || NEW.title_fr || '" has been approved. Approval does not automatically publish it.'
        ELSE
          'Your submission "' || NEW.title_fr || '" was not approved. You may review it in your contributions.'
      END,
      '/member/media',
      FALSE,
      now()
    );
  END IF;

  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."notify_media_submission_decision"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."notify_membership_activation"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
  IF NEW.status = 'active' AND NEW.user_id IS NOT NULL THEN
    INSERT INTO public.notifications (
      user_id, type, title, message
    )
    VALUES (
      NEW.user_id,
      'membership_activated',
      'CTGC membership activated',
      'Your CTGC membership is now active. Welcome to the organization!'
    );
  END IF;

  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."notify_membership_activation"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."notify_membership_payment"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
  v_member_user_id uuid;
  v_member_name text;
  v_message text;
BEGIN
  IF NEW.transaction_type <> 'membership_fee'
     OR NEW.direction <> 'income'
     OR NEW.member_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT m.user_id, p.full_name
  INTO v_member_user_id, v_member_name
  FROM public.members m
  LEFT JOIN public.profiles p ON p.id = m.user_id
  WHERE m.id = NEW.member_id;

  v_message :=
    'A membership payment of '
    || NEW.amount::text || ' ' || NEW.currency
    || ' was recorded for '
    || COALESCE(v_member_name, 'a CTGC member')
    || '.';

  -- Notify the member.
  IF v_member_user_id IS NOT NULL THEN
    INSERT INTO public.notifications (
      user_id, type, title, message
    )
    VALUES (
      v_member_user_id,
      'membership_payment',
      'Membership payment recorded',
      'Your payment of '
      || NEW.amount::text || ' ' || NEW.currency
      || ' has been recorded successfully.'
    );
  END IF;

  -- Notify Treasurer, President and Super Admins.
  INSERT INTO public.notifications (
    user_id, type, title, message, href
  )
  SELECT DISTINCT
    ur.user_id,
    'membership_payment_admin',
    'Membership payment recorded',
    v_message,
    '/protected/finance'
  FROM public.user_roles ur
  WHERE ur.role_id IN (6, 8, 9)
    AND ur.user_id IS DISTINCT FROM v_member_user_id;

  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."notify_membership_payment"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."notify_membership_renewal"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
  IF NEW.user_id IS NULL
     OR NEW.expires_at IS NULL
     OR OLD.expires_at IS NOT DISTINCT FROM NEW.expires_at THEN
    RETURN NEW;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.financial_transactions t
    WHERE t.member_id = NEW.id
      AND t.transaction_type = 'membership_fee'
      AND t.direction = 'income'
      AND t.membership_period_end = NEW.expires_at
  ) THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (
    user_id, type, title, message
  )
  VALUES (
    NEW.user_id,
    'membership_renewed',
    'Membership renewed',
    'Your CTGC membership has been renewed. Your new expiry date is '
    || TO_CHAR(NEW.expires_at, 'DD/MM/YYYY') || '.'
  );

  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."notify_membership_renewal"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."prepare_financial_donation_metadata"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
BEGIN
  IF NEW.transaction_type = 'donation' THEN
    IF NEW.verification_status = 'not_applicable' THEN
      NEW.verification_status := 'pending';
    END IF;

    IF NEW.recognition_type = 'anonymous' THEN
      NEW.public_name := NULL;
      NEW.is_anonymous := true;
    ELSE
      NEW.is_anonymous := false;
    END IF;
  ELSE
    NEW.verification_status := 'not_applicable';
  END IF;

  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."prepare_financial_donation_metadata"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."public_get_donation_summary"() RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
WITH confirmed AS (
  SELECT *
  FROM public.financial_transactions
  WHERE transaction_type = 'donation'
    AND verification_status = 'confirmed'
    AND direction = 'income'
),
individuals AS (
  SELECT
    min(public_name) AS donor_name,
    sum(amount) AS total_amount,
    count(*)::integer AS donation_count,
    bool_and(recognition_type = 'name_amount') AS show_amount
  FROM confirmed
  WHERE donor_type = 'individual'
    AND recognition_type <> 'anonymous'
    AND public_name IS NOT NULL
  GROUP BY lower(trim(public_name))
),
companies AS (
  SELECT
    min(public_name) AS donor_name,
    sum(amount) AS total_amount,
    count(*)::integer AS donation_count,
    bool_and(recognition_type = 'name_amount') AS show_amount
  FROM confirmed
  WHERE donor_type = 'corporate'
    AND recognition_type <> 'anonymous'
    AND public_name IS NOT NULL
  GROUP BY lower(trim(public_name))
),
monthly AS (
  SELECT
    min(public_name) AS donor_name,
    donor_type,
    sum(amount) AS total_amount,
    count(*)::integer AS donation_count,
    bool_and(recognition_type = 'name_amount') AS show_amount
  FROM confirmed
  WHERE transaction_date >= date_trunc('month', CURRENT_DATE)::date
    AND transaction_date < (date_trunc('month', CURRENT_DATE) + interval '1 month')::date
    AND recognition_type <> 'anonymous'
    AND public_name IS NOT NULL
  GROUP BY lower(trim(public_name)), donor_type
)
SELECT jsonb_build_object(
  'currency', 'TND',
  'total_confirmed', COALESCE((SELECT sum(amount) FROM confirmed), 0),
  'confirmed_donation_count', (SELECT count(*) FROM confirmed),
  'individual_leaderboard', COALESCE((
    SELECT jsonb_agg(
      jsonb_build_object(
        'name', donor_name,
        'amount', CASE WHEN show_amount THEN total_amount ELSE NULL END,
        'donation_count', donation_count
      )
      ORDER BY total_amount DESC
    )
    FROM (
      SELECT * FROM individuals
      ORDER BY total_amount DESC
      LIMIT 10
    ) ranked
  ), '[]'::jsonb),
  'corporate_leaderboard', COALESCE((
    SELECT jsonb_agg(
      jsonb_build_object(
        'name', donor_name,
        'amount', CASE WHEN show_amount THEN total_amount ELSE NULL END,
        'donation_count', donation_count
      )
      ORDER BY total_amount DESC
    )
    FROM (
      SELECT * FROM companies
      ORDER BY total_amount DESC
      LIMIT 10
    ) ranked
  ), '[]'::jsonb),
  'monthly_top_three', COALESCE((
    SELECT jsonb_agg(
      jsonb_build_object(
        'name', donor_name,
        'donor_type', donor_type,
        'amount', CASE WHEN show_amount THEN total_amount ELSE NULL END,
        'donation_count', donation_count
      )
      ORDER BY total_amount DESC
    )
    FROM (
      SELECT * FROM monthly
      ORDER BY total_amount DESC
      LIMIT 3
    ) ranked
  ), '[]'::jsonb)
);
$$;


ALTER FUNCTION "public"."public_get_donation_summary"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."public_list_donation_campaigns"() RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'title_fr', c.title_fr,
        'title_en', c.title_en,
        'title_ar', c.title_ar,
        'description_fr', c.description_fr,
        'description_en', c.description_en,
        'description_ar', c.description_ar,
        'target_amount', c.target_amount,
        'currency', c.currency,
        'starts_at', c.starts_at,
        'ends_at', c.ends_at,
        'cover_image_url', c.cover_image_url,
        'collected_amount', COALESCE(t.collected_amount, 0),
        'donation_count', COALESCE(t.donation_count, 0),
        'progress_percent', CASE
          WHEN c.target_amount > 0 THEN
            ROUND((COALESCE(t.collected_amount, 0) / c.target_amount) * 100, 1)
          ELSE 0
        END
      )
      ORDER BY c.ends_at ASC, c.created_at DESC
    ),
    '[]'::jsonb
  )
  FROM public.donation_campaigns AS c
  LEFT JOIN LATERAL (
    SELECT
      SUM(ft.amount) AS collected_amount,
      COUNT(*)::integer AS donation_count
    FROM public.financial_transactions AS ft
    WHERE ft.campaign_id = c.id
      AND ft.transaction_type = 'donation'
      AND ft.direction = 'income'
      AND ft.verification_status = 'confirmed'
      AND ft.currency = c.currency
  ) AS t ON TRUE
  WHERE c.status = 'open'
    AND c.starts_at <= CURRENT_DATE
    AND c.ends_at >= CURRENT_DATE;
$$;


ALTER FUNCTION "public"."public_list_donation_campaigns"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."record_application_history"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO public.application_history (
            application_id,
            old_status,
            new_status,
            changed_by
        )
        VALUES (
            NEW.id,
            NULL,
            NEW.status,
            auth.uid()
        );

    ELSIF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO public.application_history (
            application_id,
            old_status,
            new_status,
            changed_by
        )
        VALUES (
            NEW.id,
            OLD.status,
            NEW.status,
            auth.uid()
        );
    END IF;

    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."record_application_history"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."record_task_history"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO public.task_history (
            task_id,
            changed_by,
            field_name,
            old_value,
            new_value
        )
        VALUES (
            NEW.id,
            auth.uid(),
            'status',
            NULL,
            NEW.status
        );

    ELSE
        IF OLD.status IS DISTINCT FROM NEW.status THEN
            INSERT INTO public.task_history (
                task_id, changed_by, field_name,
                old_value, new_value
            )
            VALUES (
                NEW.id, auth.uid(), 'status',
                OLD.status, NEW.status
            );
        END IF;

        IF OLD.assigned_to IS DISTINCT FROM NEW.assigned_to THEN
            INSERT INTO public.task_history (
                task_id, changed_by, field_name,
                old_value, new_value
            )
            VALUES (
                NEW.id, auth.uid(), 'assigned_to',
                OLD.assigned_to::TEXT,
                NEW.assigned_to::TEXT
            );
        END IF;

        IF OLD.deadline IS DISTINCT FROM NEW.deadline THEN
            INSERT INTO public.task_history (
                task_id, changed_by, field_name,
                old_value, new_value
            )
            VALUES (
                NEW.id, auth.uid(), 'deadline',
                OLD.deadline::TEXT,
                NEW.deadline::TEXT
            );
        END IF;
    END IF;

    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."record_task_history"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."renew_membership"("p_member_id" "uuid") RETURNS TABLE("member_id" "uuid", "membership_number" "text", "status" "text", "expires_at" "date")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_old_status TEXT;
    v_old_expiry DATE;
    v_membership_number TEXT;
    v_new_expiry DATE;
BEGIN
    -- Require an authenticated administrator.
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Unauthorized: administrator access required';
    END IF;

    -- Lock and retrieve the member.
    SELECT
        m.status,
        m.expires_at,
        m.membership_number
    INTO
        v_old_status,
        v_old_expiry,
        v_membership_number
    FROM public.members AS m
    WHERE m.id = p_member_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Membership not found';
    END IF;

    IF v_old_status NOT IN ('active', 'expired') THEN
        RAISE EXCEPTION
            'Only active or expired memberships can be renewed';
    END IF;

    IF v_membership_number IS NULL THEN
        RAISE EXCEPTION 'Membership number is missing';
    END IF;

    -- Calculate the new 12-month period.
    IF v_old_expiry IS NOT NULL
       AND v_old_expiry >= CURRENT_DATE THEN

        v_new_expiry :=
            (v_old_expiry + INTERVAL '12 months')::DATE;
    ELSE
        v_new_expiry :=
            (CURRENT_DATE + INTERVAL '12 months')::DATE;
    END IF;

    -- Renew and reactivate.
    UPDATE public.members AS m
    SET
        status = 'active',
        expires_at = v_new_expiry
    WHERE m.id = p_member_id;

    -- Preserve the early-renewal history entry.
    IF v_old_status = 'active' THEN
        INSERT INTO public.membership_history (
            member_id,
            old_status,
            new_status,
            membership_number,
            changed_by,
            note
        )
        VALUES (
            p_member_id,
            v_old_status,
            'active',
            v_membership_number,
            auth.uid(),
            'Membership renewed for 12 months'
        );
    END IF;

    RETURN QUERY
    SELECT
        m.id,
        m.membership_number,
        m.status,
        m.expires_at
    FROM public.members AS m
    WHERE m.id = p_member_id;

END;
$$;


ALTER FUNCTION "public"."renew_membership"("p_member_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."revoke_event_certificate"("p_certificate_id" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_status TEXT;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_event_admin() THEN
        RAISE EXCEPTION 'Event administrator access required';
    END IF;

    UPDATE public.event_certificates
    SET status = 'revoked'
    WHERE id = p_certificate_id
      AND status = 'issued'
    RETURNING status INTO v_status;

    IF v_status IS NULL THEN
        RAISE EXCEPTION 'Certificate not found or already revoked';
    END IF;

    RETURN jsonb_build_object(
        'success', TRUE,
        'certificate_id', p_certificate_id,
        'status', v_status
    );
END;
$$;


ALTER FUNCTION "public"."revoke_event_certificate"("p_certificate_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."schedule_interview"("p_application_id" "uuid", "p_scheduled_at" timestamp with time zone, "p_location" "text" DEFAULT NULL::"text", "p_meeting_url" "text" DEFAULT NULL::"text", "p_interviewer_id" "uuid" DEFAULT NULL::"uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_interview public.interviews%ROWTYPE;
    v_application_status TEXT;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Unauthorized: administrator access required';
    END IF;

    IF p_scheduled_at IS NULL OR p_scheduled_at <= now() THEN
        RAISE EXCEPTION 'Interview must be scheduled in the future';
    END IF;

    IF NULLIF(trim(p_location), '') IS NULL
       AND NULLIF(trim(p_meeting_url), '') IS NULL THEN
        RAISE EXCEPTION 'Provide a physical location or meeting URL';
    END IF;

    IF NULLIF(trim(p_meeting_url), '') IS NOT NULL
       AND p_meeting_url !~* '^https?://' THEN
        RAISE EXCEPTION 'Meeting URL must start with http:// or https://';
    END IF;

    SELECT status
    INTO v_application_status
    FROM public.applications
    WHERE id = p_application_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Application not found';
    END IF;

    IF v_application_status <> 'interview' THEN
        RAISE EXCEPTION 'Application must be at interview stage';
    END IF;

    IF p_interviewer_id IS NOT NULL
       AND NOT EXISTS (
           SELECT 1
           FROM auth.users
           WHERE id = p_interviewer_id
       ) THEN
        RAISE EXCEPTION 'Interviewer account not found';
    END IF;

    INSERT INTO public.interviews (
        application_id,
        scheduled_at,
        location,
        meeting_url,
        interviewer_id,
        status,
        result
    )
    VALUES (
        p_application_id,
        p_scheduled_at,
        NULLIF(trim(p_location), ''),
        NULLIF(trim(p_meeting_url), ''),
        p_interviewer_id,
        'scheduled',
        'pending'
    )
    RETURNING * INTO v_interview;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Interview scheduled successfully',
        'interview_id', v_interview.id,
        'application_id', v_interview.application_id,
        'scheduled_at', v_interview.scheduled_at,
        'status', v_interview.status,
        'result', v_interview.result
    );
END;
$$;


ALTER FUNCTION "public"."schedule_interview"("p_application_id" "uuid", "p_scheduled_at" timestamp with time zone, "p_location" "text", "p_meeting_url" "text", "p_interviewer_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."search_members"("p_search" "text" DEFAULT NULL::"text", "p_status" "text" DEFAULT NULL::"text", "p_expiring_within_days" integer DEFAULT NULL::integer, "p_limit" integer DEFAULT 25, "p_offset" integer DEFAULT 0) RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_total BIGINT;
    v_members JSONB;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    IF p_status IS NOT NULL AND p_status NOT IN (
        'pending', 'active', 'suspended', 'expired', 'rejected'
    ) THEN
        RAISE EXCEPTION 'Invalid membership status';
    END IF;

    IF p_expiring_within_days IS NOT NULL
       AND p_expiring_within_days < 0 THEN
        RAISE EXCEPTION 'Expiry days cannot be negative';
    END IF;

    IF p_limit IS NULL OR p_limit < 1 OR p_limit > 100
       OR p_offset IS NULL OR p_offset < 0 THEN
        RAISE EXCEPTION 'Invalid pagination parameters';
    END IF;

    SELECT COUNT(*)
    INTO v_total
    FROM public.members m
    LEFT JOIN public.profiles p ON p.id = m.user_id
    WHERE
        (
            NULLIF(BTRIM(p_search), '') IS NULL
            OR m.membership_number ILIKE '%' || BTRIM(p_search) || '%'
            OR p.full_name ILIKE '%' || BTRIM(p_search) || '%'
            OR p.phone ILIKE '%' || BTRIM(p_search) || '%'
        )
        AND (p_status IS NULL OR m.status = p_status)
        AND (
            p_expiring_within_days IS NULL
            OR (
                m.status = 'active'
                AND m.expires_at BETWEEN CURRENT_DATE
                AND CURRENT_DATE + p_expiring_within_days
            )
        );

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'membership', to_jsonb(m),
                'profile', CASE
                    WHEN p.id IS NULL THEN NULL
                    ELSE jsonb_build_object(
                        'id', p.id,
                        'full_name', p.full_name,
                        'phone', p.phone,
                        'avatar_url', p.avatar_url,
                        'locale', p.locale
                    )
                END
            )
            ORDER BY m.created_at DESC
        ),
        '[]'::JSONB
    )
    INTO v_members
    FROM (
        SELECT m.*
        FROM public.members m
        LEFT JOIN public.profiles p ON p.id = m.user_id
        WHERE
            (
                NULLIF(BTRIM(p_search), '') IS NULL
                OR m.membership_number ILIKE '%' || BTRIM(p_search) || '%'
                OR p.full_name ILIKE '%' || BTRIM(p_search) || '%'
                OR p.phone ILIKE '%' || BTRIM(p_search) || '%'
            )
            AND (p_status IS NULL OR m.status = p_status)
            AND (
                p_expiring_within_days IS NULL
                OR (
                    m.status = 'active'
                    AND m.expires_at BETWEEN CURRENT_DATE
                    AND CURRENT_DATE + p_expiring_within_days
                )
            )
        ORDER BY m.created_at DESC
        LIMIT p_limit
        OFFSET p_offset
    ) m
    LEFT JOIN public.profiles p ON p.id = m.user_id;

    RETURN jsonb_build_object(
        'success', TRUE,
        'total_members', v_total,
        'limit', p_limit,
        'offset', p_offset,
        'members', v_members
    );
END;
$$;


ALTER FUNCTION "public"."search_members"("p_search" "text", "p_status" "text", "p_expiring_within_days" integer, "p_limit" integer, "p_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."search_recruitment_applications"("p_search" "text" DEFAULT NULL::"text", "p_status" "text" DEFAULT NULL::"text", "p_campaign_id" "uuid" DEFAULT NULL::"uuid", "p_department_id" "uuid" DEFAULT NULL::"uuid", "p_limit" integer DEFAULT 25, "p_offset" integer DEFAULT 0) RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_total BIGINT;
    v_applications JSONB;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    IF p_status IS NOT NULL
       AND p_status NOT IN (
           'submitted',
           'under_review',
           'interview',
           'accepted',
           'rejected',
           'waitlisted',
           'withdrawn'
       ) THEN
        RAISE EXCEPTION 'Invalid application status';
    END IF;

    IF p_limit IS NULL OR p_limit < 1 OR p_limit > 100 THEN
        RAISE EXCEPTION 'Limit must be between 1 and 100';
    END IF;

    IF p_offset IS NULL OR p_offset < 0 THEN
        RAISE EXCEPTION 'Offset cannot be negative';
    END IF;

    SELECT COUNT(*)
    INTO v_total
    FROM public.applications a
    WHERE
        (
            NULLIF(BTRIM(p_search), '') IS NULL
            OR a.full_name ILIKE '%' || BTRIM(p_search) || '%'
            OR a.email ILIKE '%' || BTRIM(p_search) || '%'
            OR a.phone ILIKE '%' || BTRIM(p_search) || '%'
        )
        AND (p_status IS NULL OR a.status = p_status)
        AND (p_campaign_id IS NULL OR a.campaign_id = p_campaign_id)
        AND (
            p_department_id IS NULL
            OR a.preferred_department_id = p_department_id
        );

    SELECT COALESCE(
        jsonb_agg(
            to_jsonb(a) ||
            jsonb_build_object(
                'campaign_name_fr', c.name_fr,
                'campaign_name_en', c.name_en,
                'department_name_fr', d.name_fr,
                'department_name_en', d.name_en
            )
            ORDER BY a.submitted_at DESC
        ),
        '[]'::JSONB
    )
    INTO v_applications
    FROM (
        SELECT *
        FROM public.applications a
        WHERE
            (
                NULLIF(BTRIM(p_search), '') IS NULL
                OR a.full_name ILIKE '%' || BTRIM(p_search) || '%'
                OR a.email ILIKE '%' || BTRIM(p_search) || '%'
                OR a.phone ILIKE '%' || BTRIM(p_search) || '%'
            )
            AND (p_status IS NULL OR a.status = p_status)
            AND (p_campaign_id IS NULL OR a.campaign_id = p_campaign_id)
            AND (
                p_department_id IS NULL
                OR a.preferred_department_id = p_department_id
            )
        ORDER BY a.submitted_at DESC
        LIMIT p_limit
        OFFSET p_offset
    ) a
    LEFT JOIN public.recruitment_campaigns c
        ON c.id = a.campaign_id
    LEFT JOIN public.departments d
        ON d.id = a.preferred_department_id;

    RETURN jsonb_build_object(
        'success', TRUE,
        'total_applications', v_total,
        'limit', p_limit,
        'offset', p_offset,
        'applications', v_applications
    );
END;
$$;


ALTER FUNCTION "public"."search_recruitment_applications"("p_search" "text", "p_status" "text", "p_campaign_id" "uuid", "p_department_id" "uuid", "p_limit" integer, "p_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_academy_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  new.updated_at = now();
  return new;
end;
$$;


ALTER FUNCTION "public"."set_academy_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_department_status"("p_department_id" "uuid", "p_is_active" boolean) RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_department public.departments%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    IF p_department_id IS NULL OR p_is_active IS NULL THEN
        RAISE EXCEPTION 'Department ID and status are required';
    END IF;

    UPDATE public.departments
    SET is_active = p_is_active
    WHERE id = p_department_id
    RETURNING * INTO v_department;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Department not found';
    END IF;

    RETURN jsonb_build_object(
        'success', TRUE,
        'message', CASE
            WHEN p_is_active THEN 'Department activated'
            ELSE 'Department deactivated'
        END,
        'department', to_jsonb(v_department)
    );
END;
$$;


ALTER FUNCTION "public"."set_department_status"("p_department_id" "uuid", "p_is_active" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_donation_campaign_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  new.updated_at := now();
  return new;
end;
$$;


ALTER FUNCTION "public"."set_donation_campaign_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_financial_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."set_financial_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_membership_dates"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
BEGIN
    -- Initial activation
    IF TG_OP = 'INSERT' AND NEW.status = 'active' THEN

        IF NEW.joined_at IS NULL THEN
            NEW.joined_at := CURRENT_DATE;
        END IF;

        IF NEW.expires_at IS NULL
           OR NEW.expires_at < CURRENT_DATE THEN
            NEW.expires_at :=
                (CURRENT_DATE + INTERVAL '12 months')::DATE;
        END IF;

    -- Reactivation or renewal
    ELSIF TG_OP = 'UPDATE'
       AND NEW.status = 'active'
       AND OLD.status IS DISTINCT FROM 'active' THEN

        IF NEW.joined_at IS NULL THEN
            NEW.joined_at := CURRENT_DATE;
        END IF;

        IF NEW.expires_at IS NULL
           OR NEW.expires_at < CURRENT_DATE THEN
            NEW.expires_at :=
                (CURRENT_DATE + INTERVAL '12 months')::DATE;
        END IF;

    END IF;

    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."set_membership_dates"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_recruitment_campaign_status"("p_campaign_id" "uuid", "p_new_status" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_campaign public.recruitment_campaigns%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    IF p_new_status NOT IN ('open', 'closed') THEN
        RAISE EXCEPTION 'Invalid campaign status';
    END IF;

    SELECT *
    INTO v_campaign
    FROM public.recruitment_campaigns
    WHERE id = p_campaign_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Recruitment campaign not found';
    END IF;

    IF v_campaign.status = p_new_status THEN
        RAISE EXCEPTION 'Campaign already has this status';
    END IF;

    IF p_new_status = 'open' THEN
        IF v_campaign.end_date IS NOT NULL
           AND v_campaign.end_date < CURRENT_DATE THEN
            RAISE EXCEPTION 'Cannot open a campaign whose end date has passed';
        END IF;

        IF v_campaign.status NOT IN ('draft', 'closed') THEN
            RAISE EXCEPTION 'Invalid campaign status transition';
        END IF;
    ELSIF p_new_status = 'closed' THEN
        IF v_campaign.status <> 'open' THEN
            RAISE EXCEPTION 'Only open campaigns can be closed';
        END IF;
    END IF;

    UPDATE public.recruitment_campaigns
    SET status = p_new_status
    WHERE id = p_campaign_id
    RETURNING * INTO v_campaign;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Recruitment campaign status updated successfully',
        'campaign_id', v_campaign.id,
        'status', v_campaign.status,
        'updated_at', v_campaign.updated_at
    );
END;
$$;


ALTER FUNCTION "public"."set_recruitment_campaign_status"("p_campaign_id" "uuid", "p_new_status" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."submit_donation"("p_campaign_id" "uuid", "p_donor_name" "text", "p_donor_email" "text", "p_donor_type" "text", "p_amount" numeric, "p_payment_method" "text" DEFAULT 'manual'::"text", "p_is_anonymous" boolean DEFAULT false, "p_hide_amount" boolean DEFAULT false, "p_donor_message" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_campaign public.donation_campaigns%ROWTYPE;
    v_donation_id uuid;
BEGIN
    IF p_donor_name IS NULL
       OR length(trim(p_donor_name)) < 2
       OR length(trim(p_donor_name)) > 150 THEN
        RAISE EXCEPTION 'Invalid donor name';
    END IF;

    IF p_amount IS NULL OR p_amount <= 0 OR p_amount > 10000000 THEN
        RAISE EXCEPTION 'Invalid donation amount';
    END IF;

    IF p_donor_type NOT IN ('individual', 'company') THEN
        RAISE EXCEPTION 'Invalid donor type';
    END IF;

    IF p_payment_method NOT IN (
        'manual', 'bank_transfer', 'cash', 'online', 'other'
    ) THEN
        RAISE EXCEPTION 'Invalid payment method';
    END IF;

    IF p_donor_email IS NOT NULL
       AND length(p_donor_email) > 254 THEN
        RAISE EXCEPTION 'Invalid email';
    END IF;

    IF p_donor_message IS NOT NULL
       AND length(p_donor_message) > 1000 THEN
        RAISE EXCEPTION 'Message too long';
    END IF;

    SELECT *
    INTO v_campaign
    FROM public.donation_campaigns
    WHERE id = p_campaign_id
    FOR SHARE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Campaign not found';
    END IF;

    IF v_campaign.status <> 'active'
       OR current_date < v_campaign.starts_at
       OR current_date > v_campaign.ends_at THEN
        RAISE EXCEPTION 'Campaign is not accepting donations';
    END IF;

    INSERT INTO public.donations (
        campaign_id,
        donor_user_id,
        donor_type,
        donor_name,
        donor_email,
        amount,
        currency,
        payment_method,
        payment_status,
        is_anonymous,
        hide_amount,
        donor_message
    )
    VALUES (
        p_campaign_id,
        auth.uid(),
        p_donor_type,
        trim(p_donor_name),
        nullif(trim(p_donor_email), ''),
        p_amount,
        v_campaign.currency,
        p_payment_method,
        'pending',
        COALESCE(p_is_anonymous, false),
        COALESCE(p_hide_amount, false),
        nullif(trim(p_donor_message), '')
    )
    RETURNING id INTO v_donation_id;

    RETURN jsonb_build_object(
        'success', true,
        'donation_id', v_donation_id,
        'status', 'pending',
        'message', 'Donation submitted and awaiting verification'
    );
END;
$$;


ALTER FUNCTION "public"."submit_donation"("p_campaign_id" "uuid", "p_donor_name" "text", "p_donor_email" "text", "p_donor_type" "text", "p_amount" numeric, "p_payment_method" "text", "p_is_anonymous" boolean, "p_hide_amount" boolean, "p_donor_message" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."submit_drop_interest"("p_campaign_id" "uuid", "p_full_name" "text", "p_email" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
  v_campaign public.store_campaigns%rowtype;
  v_email text := lower(trim(coalesce(p_email, '')));
  v_inserted integer;
BEGIN
  IF char_length(trim(coalesce(p_full_name, ''))) < 2
     OR char_length(v_email) < 5
     OR position('@' IN v_email) = 0 THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Please provide a valid name and email address.'
    );
  END IF;

  SELECT *
  INTO v_campaign
  FROM public.store_campaigns
  WHERE id = p_campaign_id
  FOR UPDATE;

  IF NOT FOUND OR v_campaign.status <> 'collecting_interest' THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'This interest campaign is not accepting responses.'
    );
  END IF;

  INSERT INTO public.store_wishlists (
    campaign_id, user_id, full_name, email
  )
  VALUES (
    p_campaign_id,
    auth.uid(),
    trim(p_full_name),
    v_email
  )
  ON CONFLICT (campaign_id, email) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;

  UPDATE public.store_campaigns
  SET
    interest_count = (
      SELECT count(*)
      FROM public.store_wishlists
      WHERE campaign_id = p_campaign_id
    ),
    updated_at = now()
  WHERE id = p_campaign_id
  RETURNING * INTO v_campaign;

  IF v_campaign.interest_count >= v_campaign.interest_target THEN
    UPDATE public.store_campaigns
    SET
      status = CASE
        WHEN member_priority_hours = 0 THEN 'preorder_open'
        ELSE 'interest_target_reached'
      END,
      priority_until = CASE
        WHEN member_priority_hours = 0 THEN now()
        ELSE now() + make_interval(hours => member_priority_hours)
      END,
      updated_at = now()
    WHERE id = p_campaign_id
      AND status = 'collecting_interest';
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'interest_count', v_campaign.interest_count,
    'already_registered', v_inserted = 0
  );
END;
$$;


ALTER FUNCTION "public"."submit_drop_interest"("p_campaign_id" "uuid", "p_full_name" "text", "p_email" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."submit_drop_preorder"("p_campaign_id" "uuid", "p_full_name" "text", "p_email" "text", "p_quantity" integer, "p_payment_method" "text" DEFAULT 'manual'::"text", "p_payment_reference" "text" DEFAULT NULL::"text", "p_payment_note" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
    v_campaign public.store_campaigns%rowtype;
    v_is_member boolean := false;
    v_preorder_id uuid;
    v_tracking_token uuid;
    v_email text := lower(trim(coalesce(p_email, '')));
BEGIN
    IF p_quantity IS NULL OR p_quantity NOT BETWEEN 1 AND 50
       OR char_length(trim(coalesce(p_full_name, ''))) < 2
       OR char_length(trim(coalesce(p_full_name, ''))) > 160
       OR char_length(v_email) < 5
       OR char_length(v_email) > 254
       OR position('@' IN v_email) = 0 THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Please provide valid order details.'
        );
    END IF;

    SELECT * INTO v_campaign
    FROM public.store_campaigns
    WHERE id = p_campaign_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Campaign not found.'
        );
    END IF;

    IF v_campaign.interest_count < v_campaign.interest_target THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'The minimum interest target has not been reached. Preorders are not open.'
        );
    END IF;

    IF v_campaign.preorder_deadline IS NOT NULL
       AND now() > v_campaign.preorder_deadline THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'The preorder deadline has passed.'
        );
    END IF;

    IF v_campaign.status = 'interest_target_reached'
       AND v_campaign.priority_until IS NOT NULL
       AND v_campaign.priority_until <= now() THEN
        UPDATE public.store_campaigns
        SET status = 'preorder_open', updated_at = now()
        WHERE id = p_campaign_id
        RETURNING * INTO v_campaign;
    END IF;

    IF v_campaign.status NOT IN ('interest_target_reached', 'preorder_open') THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Preorders are not open for this campaign.'
        );
    END IF;

    -- Preserve fail-closed member priority.
    IF v_campaign.status = 'interest_target_reached'
       AND (
           v_campaign.priority_until IS NULL
           OR v_campaign.priority_until > now()
       ) THEN

        SELECT EXISTS (
            SELECT 1
            FROM public.members m
            WHERE m.user_id = auth.uid()
              AND m.status = 'active'
              AND (
                  m.expires_at IS NULL
                  OR m.expires_at::date >= current_date
              )
        ) INTO v_is_member;

        IF NOT v_is_member THEN
            RETURN jsonb_build_object(
                'success', false,
                'message', 'Early access is currently reserved for active CTGC members. Public preorders open after the priority period.'
            );
        END IF;
    END IF;

    INSERT INTO public.store_preorders (
        campaign_id,
        user_id,
        full_name,
        email,
        quantity,
        unit_price_tnd,
        payment_method,
        payment_reference,
        payment_note
    )
    VALUES (
        p_campaign_id,
        auth.uid(),
        trim(p_full_name),
        v_email,
        p_quantity,
        v_campaign.price_tnd,
        nullif(trim(coalesce(p_payment_method, '')), ''),
        nullif(trim(coalesce(p_payment_reference, '')), ''),
        nullif(trim(coalesce(p_payment_note, '')), '')
    )
    RETURNING id, tracking_token
    INTO v_preorder_id, v_tracking_token;

    RETURN jsonb_build_object(
        'success', true,
        'preorder_id', v_preorder_id,
        'tracking_token', v_tracking_token,
        'total_tnd', v_campaign.price_tnd * p_quantity,
        'message', 'Preorder registered. CTGC will contact you with payment instructions.'
    );
END;
$$;


ALTER FUNCTION "public"."submit_drop_preorder"("p_campaign_id" "uuid", "p_full_name" "text", "p_email" "text", "p_quantity" integer, "p_payment_method" "text", "p_payment_reference" "text", "p_payment_note" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."submit_drop_suggestion"("p_title" "text", "p_description" "text", "p_suggested_by" "text", "p_email" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare v_id uuid;
begin
  if char_length(trim(coalesce(p_title,''))) not between 3 and 160
     or char_length(trim(coalesce(p_suggested_by,''))) < 2
     or position('@' in lower(trim(coalesce(p_email,''))))=0 then
    return jsonb_build_object('success',false,'message','Please complete the title, name and valid email.');
  end if;
  insert into public.store_suggestions(title,description,suggested_by,email,user_id)
  values(trim(p_title),nullif(trim(p_description),''),trim(p_suggested_by),lower(trim(p_email)),auth.uid())
  returning id into v_id;
  return jsonb_build_object('success',true,'id',v_id);
end;
$$;


ALTER FUNCTION "public"."submit_drop_suggestion"("p_title" "text", "p_description" "text", "p_suggested_by" "text", "p_email" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."submit_event_registration"("p_event_id" "uuid", "p_full_name" "text", "p_email" "text", "p_phone" "text" DEFAULT NULL::"text", "p_institution" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
  v_event public.events%ROWTYPE;
  v_user_id uuid := auth.uid();
  v_name text := btrim(coalesce(p_full_name, ''));
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_phone text := nullif(btrim(coalesce(p_phone, '')), '');
  v_institution text := nullif(btrim(coalesce(p_institution, '')), '');
  v_registration public.event_registrations%ROWTYPE;
  v_existing boolean := false;
  v_confirmed integer := 0;
  v_status text;
  v_registration_id uuid;
  v_waitlist_position integer;
  v_registered_at timestamptz;
BEGIN
  IF p_event_id IS NULL OR v_name = '' OR v_email = '' THEN
    RETURN jsonb_build_object('success', false, 'code', 'invalid_input');
  END IF;

  IF char_length(v_name) > 150
     OR char_length(v_email) > 254
     OR char_length(coalesce(v_phone, '')) > 40
     OR char_length(coalesce(v_institution, '')) > 200 THEN
    RETURN jsonb_build_object('success', false, 'code', 'input_too_long');
  END IF;

  IF position('@' IN v_email) < 2
     OR position('.' IN split_part(v_email, '@', 2)) = 0 THEN
    RETURN jsonb_build_object('success', false, 'code', 'invalid_input');
  END IF;

  SELECT *
  INTO v_event
  FROM public.events
  WHERE id = p_event_id
  FOR UPDATE;

  IF NOT FOUND OR v_event.status IS DISTINCT FROM 'published' THEN
    RETURN jsonb_build_object('success', false, 'code', 'event_unavailable');
  END IF;

  IF (v_event.registration_open_at IS NOT NULL
      AND v_event.registration_open_at > now())
     OR (v_event.registration_close_at IS NOT NULL
      AND v_event.registration_close_at < now())
     OR v_event.end_date < now() THEN
    RETURN jsonb_build_object('success', false, 'code', 'registration_closed');
  END IF;

  IF v_user_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.event_registrations r
    WHERE r.event_id = p_event_id
      AND r.user_id = v_user_id
      AND r.registration_status IS DISTINCT FROM 'cancelled'
  ) THEN
    RETURN jsonb_build_object('success', false, 'code', 'already_registered');
  END IF;

  SELECT *
  INTO v_registration
  FROM public.event_registrations r
  WHERE r.event_id = p_event_id
    AND lower(btrim(r.email)) = v_email
  ORDER BY r.registered_at DESC NULLS LAST
  LIMIT 1
  FOR UPDATE;

  v_existing := FOUND;

  IF v_existing
     AND v_registration.registration_status IS DISTINCT FROM 'cancelled' THEN
    RETURN jsonb_build_object('success', false, 'code', 'already_registered');
  END IF;

  IF v_existing
     AND v_registration.user_id IS NOT NULL
     AND v_registration.user_id IS DISTINCT FROM v_user_id THEN
    RETURN jsonb_build_object('success', false, 'code', 'already_registered');
  END IF;

  SELECT count(*)::integer
  INTO v_confirmed
  FROM public.event_registrations r
  WHERE r.event_id = p_event_id
    AND r.registration_status = 'confirmed';

  IF v_event.capacity IS NULL OR v_confirmed < v_event.capacity THEN
    v_status := 'confirmed';
  ELSE
    v_status := 'waitlisted';
  END IF;

  IF v_existing THEN
    UPDATE public.event_registrations
    SET full_name = v_name,
        email = v_email,
        phone = v_phone,
        institution = v_institution,
        user_id = coalesce(v_user_id, v_registration.user_id),
        registration_status = v_status,
        registered_at = now(),
        updated_at = now(),
        attendance_status = 'not_checked_in',
        checked_in_at = NULL,
        checked_in_by = NULL
    WHERE id = v_registration.id
    RETURNING id, registered_at
    INTO v_registration_id, v_registered_at;
  ELSE
    INSERT INTO public.event_registrations (
      event_id, user_id, full_name, email, phone, institution,
      registration_status, registered_at, updated_at,
      attendance_status
    )
    VALUES (
      p_event_id, v_user_id, v_name, v_email, v_phone, v_institution,
      v_status, now(), now(), 'not_checked_in'
    )
    RETURNING id, registered_at
    INTO v_registration_id, v_registered_at;
  END IF;

  IF v_status = 'waitlisted' THEN
    SELECT count(*)::integer + 1
    INTO v_waitlist_position
    FROM public.event_registrations r
    WHERE r.event_id = p_event_id
      AND r.registration_status = 'waitlisted'
      AND (
        r.registered_at < v_registered_at
        OR (
          r.registered_at = v_registered_at
          AND r.id < v_registration_id
        )
      );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'code', 'registered',
    'status', v_status,
    'registration_id', v_registration_id,
    'waitlist_position', v_waitlist_position
  );
END;
$$;


ALTER FUNCTION "public"."submit_event_registration"("p_event_id" "uuid", "p_full_name" "text", "p_email" "text", "p_phone" "text", "p_institution" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."submit_event_registration"("p_event_id" "uuid", "p_full_name" "text", "p_email" "text", "p_phone" "text" DEFAULT NULL::"text", "p_institution" "text" DEFAULT NULL::"text", "p_notes" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_event public.events%rowtype;
  v_registration public.event_registrations%rowtype;
  v_email text;
  v_name text;
  v_user_id uuid;
  v_confirmed_count integer;
  v_new_status text;
  v_waitlist_position integer;
begin
  v_name := btrim(coalesce(p_full_name, ''));
  v_email := lower(btrim(coalesce(p_email, '')));
  v_user_id := auth.uid();

  if p_event_id is null
     or v_name = ''
     or v_email = ''
     or position('@' in v_email) < 2 then
    return jsonb_build_object(
      'success', false,
      'code', 'invalid_input'
    );
  end if;

  if char_length(v_name) > 150
     or char_length(v_email) > 254
     or char_length(coalesce(p_phone, '')) > 40
     or char_length(coalesce(p_institution, '')) > 150
     or char_length(coalesce(p_notes, '')) > 2000 then
    return jsonb_build_object(
      'success', false,
      'code', 'input_too_long'
    );
  end if;

  -- Serialize registrations for this event.
  select *
  into v_event
  from public.events
  where id = p_event_id
  for update;

  if not found or v_event.status is distinct from 'published' then
    return jsonb_build_object(
      'success', false,
      'code', 'event_unavailable'
    );
  end if;

  if v_event.end_date < now()
     or (
       v_event.registration_open_at is not null
       and v_event.registration_open_at > now()
     )
     or (
       v_event.registration_close_at is not null
       and v_event.registration_close_at < now()
     ) then
    return jsonb_build_object(
      'success', false,
      'code', 'registration_closed'
    );
  end if;

  -- Prevent an account from registering twice.
  if v_user_id is not null and exists (
    select 1
    from public.event_registrations r
    where r.event_id = p_event_id
      and r.user_id = v_user_id
      and r.registration_status <> 'cancelled'
  ) then
    return jsonb_build_object(
      'success', false,
      'code', 'already_registered'
    );
  end if;

  -- Find a previous registration using the same email.
  select *
  into v_registration
  from public.event_registrations r
  where r.event_id = p_event_id
    and lower(btrim(r.email)) = v_email
  limit 1
  for update;

  if found then
    if v_registration.registration_status <> 'cancelled' then
      return jsonb_build_object(
        'success', false,
        'code', 'already_registered'
      );
    end if;

    if v_registration.user_id is not null
       and v_registration.user_id is distinct from v_user_id then
      return jsonb_build_object(
        'success', false,
        'code', 'already_registered'
      );
    end if;
  end if;

  select count(*)
  into v_confirmed_count
  from public.event_registrations r
  where r.event_id = p_event_id
    and r.registration_status = 'confirmed';

  if v_event.capacity is null
     or v_confirmed_count < v_event.capacity then
    v_new_status := 'confirmed';
  else
    v_new_status := 'waitlisted';
  end if;

  if v_registration.id is not null then
    update public.event_registrations
    set
      user_id = v_user_id,
      full_name = v_name,
      email = v_email,
      phone = nullif(btrim(coalesce(p_phone, '')), ''),
      institution = nullif(btrim(coalesce(p_institution, '')), ''),
      notes = nullif(btrim(coalesce(p_notes, '')), ''),
      registration_status = v_new_status,
      attendance_status = 'not_checked_in',
      checked_in_at = null,
      checked_in_by = null,
      registered_at = now(),
      updated_at = now()
    where id = v_registration.id
    returning * into v_registration;
  else
    insert into public.event_registrations (
      event_id,
      user_id,
      full_name,
      email,
      phone,
      institution,
      notes,
      registration_status,
      attendance_status
    )
    values (
      p_event_id,
      v_user_id,
      v_name,
      v_email,
      nullif(btrim(coalesce(p_phone, '')), ''),
      nullif(btrim(coalesce(p_institution, '')), ''),
      nullif(btrim(coalesce(p_notes, '')), ''),
      v_new_status,
      'not_checked_in'
    )
    returning * into v_registration;
  end if;

  v_waitlist_position := null;

  if v_new_status = 'waitlisted' then
    select count(*)::integer
    into v_waitlist_position
    from public.event_registrations r
    where r.event_id = p_event_id
      and r.registration_status = 'waitlisted'
      and (
        r.registered_at < v_registration.registered_at
        or (
          r.registered_at = v_registration.registered_at
          and r.id <= v_registration.id
        )
      );
  end if;

  return jsonb_build_object(
    'success', true,
    'registration_id', v_registration.id,
    'status', v_new_status,
    'waitlist_position', v_waitlist_position
  );
end;
$$;


ALTER FUNCTION "public"."submit_event_registration"("p_event_id" "uuid", "p_full_name" "text", "p_email" "text", "p_phone" "text", "p_institution" "text", "p_notes" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_application_status"("p_application_id" "uuid", "p_new_status" "text", "p_reviewer_notes" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_reviewer_id UUID;
    v_old_status TEXT;
    v_application_id UUID;
BEGIN
    -- 1. Verify administrator
    v_reviewer_id := auth.uid();

    IF v_reviewer_id IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION
            'Permission denied: administrator access required';
    END IF;

    -- 2. Validate requested status
    IF p_new_status NOT IN (
        'under_review',
        'interview',
        'rejected',
        'waitlisted'
    ) THEN
        RAISE EXCEPTION
            'Invalid target status: %',
            p_new_status;
    END IF;

    -- 3. Lock application
    SELECT a.status
    INTO v_old_status
    FROM public.applications AS a
    WHERE a.id = p_application_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Application not found';
    END IF;

    -- 4. Validate transition
    IF NOT (
        (v_old_status = 'submitted'
            AND p_new_status IN (
                'under_review',
                'rejected',
                'waitlisted'
            ))
        OR
        (v_old_status = 'under_review'
            AND p_new_status IN (
                'interview',
                'rejected',
                'waitlisted'
            ))
        OR
        (v_old_status = 'interview'
            AND p_new_status IN (
                'rejected',
                'waitlisted'
            ))
    ) THEN
        RAISE EXCEPTION
            'Invalid application status transition: % -> %',
            v_old_status,
            p_new_status;
    END IF;

    -- 5. Update application and reviewer information
    UPDATE public.applications
    SET
        status = p_new_status,
        reviewed_by = v_reviewer_id,
        reviewed_at = NOW(),
        reviewer_notes = COALESCE(
            p_reviewer_notes,
            reviewer_notes
        )
    WHERE id = p_application_id
    RETURNING id INTO v_application_id;

    -- 6. Return operation result
    RETURN jsonb_build_object(
        'success', TRUE,
        'application_id', v_application_id,
        'old_status', v_old_status,
        'new_status', p_new_status,
        'reviewed_by', v_reviewer_id,
        'reviewed_at', NOW()
    );
END;
$$;


ALTER FUNCTION "public"."update_application_status"("p_application_id" "uuid", "p_new_status" "text", "p_reviewer_notes" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_department"("p_department_id" "uuid", "p_name_fr" "text" DEFAULT NULL::"text", "p_name_en" "text" DEFAULT NULL::"text", "p_slug" "text" DEFAULT NULL::"text", "p_description_fr" "text" DEFAULT NULL::"text", "p_description_en" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $_$
DECLARE
    v_department public.departments%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    IF p_department_id IS NULL THEN
        RAISE EXCEPTION 'Department ID is required';
    END IF;

    IF p_name_fr IS NOT NULL AND BTRIM(p_name_fr) = '' THEN
        RAISE EXCEPTION 'French name cannot be empty';
    END IF;

    IF p_name_en IS NOT NULL AND BTRIM(p_name_en) = '' THEN
        RAISE EXCEPTION 'English name cannot be empty';
    END IF;

    IF p_slug IS NOT NULL AND (
        BTRIM(p_slug) = ''
        OR BTRIM(p_slug) !~ '^[a-z0-9]+([_-][a-z0-9]+)*$'
    ) THEN
        RAISE EXCEPTION 'Invalid slug format';
    END IF;

    UPDATE public.departments
    SET
        name_fr = COALESCE(NULLIF(BTRIM(p_name_fr), ''), name_fr),
        name_en = COALESCE(NULLIF(BTRIM(p_name_en), ''), name_en),
        slug = COALESCE(NULLIF(BTRIM(p_slug), ''), slug),
        description_fr = COALESCE(
            NULLIF(BTRIM(p_description_fr), ''),
            description_fr
        ),
        description_en = COALESCE(
            NULLIF(BTRIM(p_description_en), ''),
            description_en
        )
    WHERE id = p_department_id
    RETURNING * INTO v_department;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Department not found';
    END IF;

    RETURN jsonb_build_object(
        'success', TRUE,
        'message', 'Department updated',
        'department', to_jsonb(v_department)
    );
END;
$_$;


ALTER FUNCTION "public"."update_department"("p_department_id" "uuid", "p_name_fr" "text", "p_name_en" "text", "p_slug" "text", "p_description_fr" "text", "p_description_en" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_donation_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_donation_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_interview"("p_interview_id" "uuid", "p_scheduled_at" timestamp with time zone DEFAULT NULL::timestamp with time zone, "p_location" "text" DEFAULT NULL::"text", "p_meeting_url" "text" DEFAULT NULL::"text", "p_interviewer_id" "uuid" DEFAULT NULL::"uuid", "p_status" "text" DEFAULT NULL::"text", "p_result" "text" DEFAULT NULL::"text", "p_feedback" "text" DEFAULT NULL::"text") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_interview public.interviews%ROWTYPE;
    v_new_status TEXT;
    v_new_result TEXT;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Unauthorized: administrator access required';
    END IF;

    SELECT *
    INTO v_interview
    FROM public.interviews
    WHERE id = p_interview_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Interview not found';
    END IF;

    v_new_status := COALESCE(p_status, v_interview.status);
    v_new_result := COALESCE(p_result, v_interview.result);

    IF v_new_status NOT IN ('scheduled', 'completed', 'cancelled', 'no_show') THEN
        RAISE EXCEPTION 'Invalid interview status';
    END IF;

    IF v_new_result NOT IN ('pending', 'passed', 'failed', 'hold') THEN
        RAISE EXCEPTION 'Invalid interview result';
    END IF;

    IF v_interview.status = 'cancelled'
       AND v_new_status <> 'cancelled' THEN
        RAISE EXCEPTION 'Cancelled interviews cannot be reopened';
    END IF;

    IF v_new_status = 'completed'
       AND v_new_result = 'pending' THEN
        RAISE EXCEPTION 'Completed interviews must have a final result';
    END IF;

    IF v_new_status <> 'completed'
       AND v_new_result <> 'pending' THEN
        RAISE EXCEPTION 'A final result requires completed status';
    END IF;

    IF p_scheduled_at IS NOT NULL
       AND p_scheduled_at <= now()
       AND v_new_status = 'scheduled' THEN
        RAISE EXCEPTION 'Scheduled interview must be in the future';
    END IF;

    IF p_meeting_url IS NOT NULL
       AND NULLIF(trim(p_meeting_url), '') IS NOT NULL
       AND p_meeting_url !~* '^https?://' THEN
        RAISE EXCEPTION 'Meeting URL must start with http:// or https://';
    END IF;

    IF p_interviewer_id IS NOT NULL
       AND NOT EXISTS (
           SELECT 1 FROM auth.users WHERE id = p_interviewer_id
       ) THEN
        RAISE EXCEPTION 'Interviewer account not found';
    END IF;

    UPDATE public.interviews
    SET
        scheduled_at = COALESCE(p_scheduled_at, scheduled_at),
        location = CASE
            WHEN p_location IS NOT NULL THEN NULLIF(trim(p_location), '')
            ELSE location
        END,
        meeting_url = CASE
            WHEN p_meeting_url IS NOT NULL THEN NULLIF(trim(p_meeting_url), '')
            ELSE meeting_url
        END,
        interviewer_id = COALESCE(p_interviewer_id, interviewer_id),
        status = v_new_status,
        result = v_new_result,
        feedback = CASE
            WHEN p_feedback IS NOT NULL THEN NULLIF(trim(p_feedback), '')
            ELSE feedback
        END
    WHERE id = p_interview_id
    RETURNING * INTO v_interview;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Interview updated successfully',
        'interview_id', v_interview.id,
        'scheduled_at', v_interview.scheduled_at,
        'status', v_interview.status,
        'result', v_interview.result,
        'updated_at', v_interview.updated_at
    );
END;
$$;


ALTER FUNCTION "public"."update_interview"("p_interview_id" "uuid", "p_scheduled_at" timestamp with time zone, "p_location" "text", "p_meeting_url" "text", "p_interviewer_id" "uuid", "p_status" "text", "p_result" "text", "p_feedback" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_interview_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_interview_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_recruitment_campaign"("p_campaign_id" "uuid", "p_name_fr" "text" DEFAULT NULL::"text", "p_name_en" "text" DEFAULT NULL::"text", "p_description_fr" "text" DEFAULT NULL::"text", "p_description_en" "text" DEFAULT NULL::"text", "p_start_date" "date" DEFAULT NULL::"date", "p_end_date" "date" DEFAULT NULL::"date") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_campaign public.recruitment_campaigns%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin() THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    SELECT *
    INTO v_campaign
    FROM public.recruitment_campaigns
    WHERE id = p_campaign_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Recruitment campaign not found';
    END IF;

    IF p_name_fr IS NOT NULL
       AND NULLIF(TRIM(p_name_fr), '') IS NULL THEN
        RAISE EXCEPTION 'French campaign name cannot be empty';
    END IF;

    IF p_name_en IS NOT NULL
       AND NULLIF(TRIM(p_name_en), '') IS NULL THEN
        RAISE EXCEPTION 'English campaign name cannot be empty';
    END IF;

    IF COALESCE(p_end_date, v_campaign.end_date) IS NOT NULL
       AND COALESCE(p_start_date, v_campaign.start_date) IS NOT NULL
       AND COALESCE(p_end_date, v_campaign.end_date)
           < COALESCE(p_start_date, v_campaign.start_date) THEN
        RAISE EXCEPTION 'Campaign end date cannot precede start date';
    END IF;

    UPDATE public.recruitment_campaigns
    SET
        name_fr = COALESCE(TRIM(p_name_fr), name_fr),
        name_en = COALESCE(TRIM(p_name_en), name_en),
        description_fr = COALESCE(p_description_fr, description_fr),
        description_en = COALESCE(p_description_en, description_en),
        start_date = COALESCE(p_start_date, start_date),
        end_date = COALESCE(p_end_date, end_date)
    WHERE id = p_campaign_id
    RETURNING * INTO v_campaign;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Recruitment campaign updated successfully',
        'campaign', to_jsonb(v_campaign)
    );
END;
$$;


ALTER FUNCTION "public"."update_recruitment_campaign"("p_campaign_id" "uuid", "p_name_fr" "text", "p_name_en" "text", "p_description_fr" "text", "p_description_en" "text", "p_start_date" "date", "p_end_date" "date") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_recruitment_campaign_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public', 'pg_temp'
    AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_recruitment_campaign_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."verify_certificate"("p_verification_code" "uuid") RETURNS TABLE("certificate_number" "text", "recipient_name" "text", "certificate_type" "text", "status" "text", "issued_at" timestamp with time zone, "event_title_fr" "text", "event_title_en" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  select
      c.certificate_number,
      c.recipient_name,
      c.certificate_type,
      c.status,
      c.issued_at,
      e.title_fr,
      e.title_en
  from event_certificates c
  join event_registrations r on r.id = c.registration_id
  join events e on e.id = r.event_id
  where c.verification_code = p_verification_code;
$$;


ALTER FUNCTION "public"."verify_certificate"("p_verification_code" "uuid") OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."academy_categories" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name_fr" "text" NOT NULL,
    "name_en" "text" NOT NULL,
    "name_ar" "text",
    "slug" "text" NOT NULL,
    "description_fr" "text",
    "description_en" "text",
    "description_ar" "text",
    "image_url" "text",
    "display_order" integer DEFAULT 0 NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."academy_categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."academy_certificates" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "enrollment_id" "uuid" NOT NULL,
    "certificate_number" "text" NOT NULL,
    "verification_code" "text" NOT NULL,
    "recipient_name" "text" NOT NULL,
    "certificate_type" "text" DEFAULT 'participation'::"text" NOT NULL,
    "file_url" "text",
    "status" "text" DEFAULT 'issued'::"text" NOT NULL,
    "issued_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "issued_by" "uuid",
    CONSTRAINT "academy_certificates_certificate_type_check" CHECK (("certificate_type" = ANY (ARRAY['participation'::"text", 'completion'::"text"]))),
    CONSTRAINT "academy_certificates_status_check" CHECK (("status" = ANY (ARRAY['issued'::"text", 'revoked'::"text"])))
);


ALTER TABLE "public"."academy_certificates" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."academy_courses" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "category_id" "uuid",
    "title_fr" "text" NOT NULL,
    "title_en" "text" NOT NULL,
    "title_ar" "text",
    "slug" "text" NOT NULL,
    "description_fr" "text",
    "description_en" "text",
    "description_ar" "text",
    "learning_objectives" "jsonb" DEFAULT '[]'::"jsonb" NOT NULL,
    "cover_image_url" "text",
    "instructor_name" "text",
    "instructor_bio" "text",
    "difficulty_level" "text" DEFAULT 'beginner'::"text" NOT NULL,
    "access_level" "text" DEFAULT 'free'::"text" NOT NULL,
    "status" "text" DEFAULT 'draft'::"text" NOT NULL,
    "estimated_duration_minutes" integer DEFAULT 0 NOT NULL,
    "display_order" integer DEFAULT 0 NOT NULL,
    "created_by" "uuid",
    "published_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "academy_courses_access_level_check" CHECK (("access_level" = ANY (ARRAY['free'::"text", 'members'::"text", 'premium'::"text"]))),
    CONSTRAINT "academy_courses_difficulty_level_check" CHECK (("difficulty_level" = ANY (ARRAY['beginner'::"text", 'intermediate'::"text", 'advanced'::"text"]))),
    CONSTRAINT "academy_courses_estimated_duration_minutes_check" CHECK (("estimated_duration_minutes" >= 0)),
    CONSTRAINT "academy_courses_status_check" CHECK (("status" = ANY (ARRAY['draft'::"text", 'published'::"text", 'archived'::"text"])))
);


ALTER TABLE "public"."academy_courses" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."academy_enrollments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "course_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "status" "text" DEFAULT 'enrolled'::"text" NOT NULL,
    "enrolled_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "completed_at" timestamp with time zone,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "academy_enrollments_status_check" CHECK (("status" = ANY (ARRAY['enrolled'::"text", 'completed'::"text", 'cancelled'::"text"])))
);


ALTER TABLE "public"."academy_enrollments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."academy_lesson_progress" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "lesson_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "is_completed" boolean DEFAULT false NOT NULL,
    "last_position_seconds" integer DEFAULT 0 NOT NULL,
    "completed_at" timestamp with time zone,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "academy_lesson_progress_last_position_seconds_check" CHECK (("last_position_seconds" >= 0))
);


ALTER TABLE "public"."academy_lesson_progress" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."academy_lessons" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "course_id" "uuid" NOT NULL,
    "title_fr" "text" NOT NULL,
    "title_en" "text" NOT NULL,
    "title_ar" "text",
    "description_fr" "text",
    "description_en" "text",
    "description_ar" "text",
    "content_type" "text" DEFAULT 'text'::"text" NOT NULL,
    "content_text" "text",
    "content_url" "text",
    "duration_minutes" integer DEFAULT 0 NOT NULL,
    "display_order" integer DEFAULT 0 NOT NULL,
    "is_preview" boolean DEFAULT false NOT NULL,
    "is_published" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "academy_lessons_content_type_check" CHECK (("content_type" = ANY (ARRAY['text'::"text", 'video'::"text", 'document'::"text", 'live'::"text"]))),
    CONSTRAINT "academy_lessons_duration_minutes_check" CHECK (("duration_minutes" >= 0))
);


ALTER TABLE "public"."academy_lessons" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."academy_resources" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "course_id" "uuid",
    "lesson_id" "uuid",
    "title_fr" "text" NOT NULL,
    "title_en" "text" NOT NULL,
    "title_ar" "text",
    "description" "text",
    "resource_type" "text" DEFAULT 'document'::"text" NOT NULL,
    "file_url" "text" NOT NULL,
    "is_preview" boolean DEFAULT false NOT NULL,
    "display_order" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "academy_resources_check" CHECK ((("course_id" IS NOT NULL) OR ("lesson_id" IS NOT NULL))),
    CONSTRAINT "academy_resources_resource_type_check" CHECK (("resource_type" = ANY (ARRAY['pdf'::"text", 'document'::"text", 'spreadsheet'::"text", 'presentation'::"text", 'archive'::"text", 'link'::"text", 'other'::"text"])))
);


ALTER TABLE "public"."academy_resources" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."application_history" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "application_id" "uuid" NOT NULL,
    "old_status" "text",
    "new_status" "text" NOT NULL,
    "changed_by" "uuid",
    "note" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."application_history" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."application_submission_limits" (
    "ip_hash" "text" NOT NULL,
    "window_started_at" timestamp with time zone NOT NULL,
    "request_count" integer DEFAULT 1 NOT NULL,
    CONSTRAINT "application_submission_limits_count_check" CHECK (("request_count" >= 1))
);


ALTER TABLE "public"."application_submission_limits" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."applications" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "campaign_id" "uuid",
    "applicant_user_id" "uuid",
    "full_name" "text" NOT NULL,
    "email" "text" NOT NULL,
    "phone" "text" NOT NULL,
    "institution" "text",
    "study_level" "text",
    "specialization" "text",
    "motivation" "text",
    "experience" "text",
    "linkedin_url" "text",
    "cv_path" "text",
    "preferred_department_id" "uuid",
    "status" "text" DEFAULT 'submitted'::"text" NOT NULL,
    "reviewer_notes" "text",
    "reviewed_by" "uuid",
    "reviewed_at" timestamp with time zone,
    "privacy_consent" boolean DEFAULT false NOT NULL,
    "submitted_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "applications_status_check" CHECK (("status" = ANY (ARRAY['submitted'::"text", 'under_review'::"text", 'interview'::"text", 'accepted'::"text", 'rejected'::"text", 'waitlisted'::"text", 'withdrawn'::"text"]))),
    CONSTRAINT "privacy_consent_required" CHECK (("privacy_consent" = true)),
    CONSTRAINT "valid_applicant_email" CHECK (("email" ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'::"text"))
);


ALTER TABLE "public"."applications" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."departments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name_fr" "text" NOT NULL,
    "name_en" "text" NOT NULL,
    "slug" "text" NOT NULL,
    "description_fr" "text",
    "description_en" "text",
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."departments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."donation_campaigns" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "title_fr" "text" NOT NULL,
    "title_en" "text" NOT NULL,
    "title_ar" "text" NOT NULL,
    "description_fr" "text" DEFAULT ''::"text" NOT NULL,
    "description_en" "text" DEFAULT ''::"text" NOT NULL,
    "description_ar" "text" DEFAULT ''::"text" NOT NULL,
    "target_amount" numeric(12,3) NOT NULL,
    "currency" "text" DEFAULT 'TND'::"text" NOT NULL,
    "starts_at" "date" NOT NULL,
    "ends_at" "date" NOT NULL,
    "status" "text" DEFAULT 'draft'::"text" NOT NULL,
    "cover_image_url" "text",
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "donation_campaign_dates_valid" CHECK (("ends_at" >= "starts_at")),
    CONSTRAINT "donation_campaigns_currency_check" CHECK (("currency" = 'TND'::"text")),
    CONSTRAINT "donation_campaigns_status_check" CHECK (("status" = ANY (ARRAY['draft'::"text", 'open'::"text", 'paused'::"text", 'completed'::"text", 'closed'::"text"]))),
    CONSTRAINT "donation_campaigns_target_amount_check" CHECK (("target_amount" > (0)::numeric))
);


ALTER TABLE "public"."donation_campaigns" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."donation_recognition_settings" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "recognition_period" "text" DEFAULT 'monthly'::"text" NOT NULL,
    "enabled" boolean DEFAULT true NOT NULL,
    "minimum_amount" numeric(12,3) DEFAULT 0 NOT NULL,
    "show_amounts" boolean DEFAULT false NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "donation_recognition_settings_minimum_amount_check" CHECK (("minimum_amount" >= (0)::numeric)),
    CONSTRAINT "donation_recognition_settings_recognition_period_check" CHECK (("recognition_period" = 'monthly'::"text"))
);


ALTER TABLE "public"."donation_recognition_settings" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."donations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "campaign_id" "uuid",
    "donor_user_id" "uuid",
    "donor_type" "text" DEFAULT 'individual'::"text" NOT NULL,
    "donor_name" "text" NOT NULL,
    "donor_email" "text",
    "amount" numeric(12,3) NOT NULL,
    "currency" "text" DEFAULT 'TND'::"text" NOT NULL,
    "payment_method" "text" DEFAULT 'manual'::"text" NOT NULL,
    "payment_reference" "text",
    "payment_status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "is_anonymous" boolean DEFAULT false NOT NULL,
    "hide_amount" boolean DEFAULT false NOT NULL,
    "donor_message" "text",
    "verified_by" "uuid",
    "verified_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "donations_amount_check" CHECK (("amount" > (0)::numeric)),
    CONSTRAINT "donations_currency_check" CHECK (("currency" = 'TND'::"text")),
    CONSTRAINT "donations_donor_type_check" CHECK (("donor_type" = ANY (ARRAY['individual'::"text", 'company'::"text"]))),
    CONSTRAINT "donations_payment_method_check" CHECK (("payment_method" = ANY (ARRAY['manual'::"text", 'bank_transfer'::"text", 'cash'::"text", 'online'::"text", 'other'::"text"]))),
    CONSTRAINT "donations_payment_status_check" CHECK (("payment_status" = ANY (ARRAY['pending'::"text", 'verified'::"text", 'rejected'::"text", 'refunded'::"text"])))
);


ALTER TABLE "public"."donations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."event_attendance" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "registration_id" "uuid" NOT NULL,
    "attendance_status" "text" DEFAULT 'not_marked'::"text",
    "check_in_time" timestamp with time zone,
    "checked_by" "uuid",
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "event_attendance_attendance_status_check" CHECK (("attendance_status" = ANY (ARRAY['not_marked'::"text", 'present'::"text", 'absent'::"text", 'late'::"text", 'excused'::"text"])))
);


ALTER TABLE "public"."event_attendance" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."event_categories" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name_fr" "text" NOT NULL,
    "name_en" "text" NOT NULL,
    "slug" "text" NOT NULL,
    "description_fr" "text",
    "description_en" "text",
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."event_categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."event_certificates" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "registration_id" "uuid" NOT NULL,
    "certificate_number" "text" NOT NULL,
    "verification_code" "uuid" DEFAULT "gen_random_uuid"(),
    "recipient_name" "text" NOT NULL,
    "certificate_type" "text" DEFAULT 'participation'::"text",
    "file_url" "text",
    "status" "text" DEFAULT 'issued'::"text",
    "issued_at" timestamp with time zone DEFAULT "now"(),
    "issued_by" "uuid",
    CONSTRAINT "event_certificates_certificate_type_check" CHECK (("certificate_type" = ANY (ARRAY['participation'::"text", 'completion'::"text", 'achievement'::"text", 'speaker'::"text"]))),
    CONSTRAINT "event_certificates_status_check" CHECK (("status" = ANY (ARRAY['issued'::"text", 'revoked'::"text"])))
);


ALTER TABLE "public"."event_certificates" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."event_registrations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "event_id" "uuid" NOT NULL,
    "user_id" "uuid",
    "full_name" "text" NOT NULL,
    "email" "text" NOT NULL,
    "phone" "text",
    "institution" "text",
    "registration_status" "text" DEFAULT 'confirmed'::"text",
    "notes" "text",
    "registered_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "attendance_status" "text" DEFAULT 'not_checked_in'::"text" NOT NULL,
    "checked_in_at" timestamp with time zone,
    "checked_in_by" "uuid",
    CONSTRAINT "event_registrations_attendance_status_check" CHECK (("attendance_status" = ANY (ARRAY['not_checked_in'::"text", 'checked_in'::"text", 'no_show'::"text"]))),
    CONSTRAINT "event_registrations_registration_status_check" CHECK (("registration_status" = ANY (ARRAY['pending'::"text", 'confirmed'::"text", 'cancelled'::"text", 'waitlisted'::"text"])))
);


ALTER TABLE "public"."event_registrations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "category_id" "uuid",
    "title_fr" "text" NOT NULL,
    "title_en" "text" NOT NULL,
    "description_fr" "text",
    "description_en" "text",
    "slug" "text" NOT NULL,
    "cover_image_url" "text",
    "location_fr" "text",
    "location_en" "text",
    "is_online" boolean DEFAULT false,
    "meeting_url" "text",
    "start_date" timestamp with time zone NOT NULL,
    "end_date" timestamp with time zone NOT NULL,
    "timezone" "text" DEFAULT 'Africa/Tunis'::"text",
    "capacity" integer,
    "registration_open_at" timestamp with time zone,
    "registration_close_at" timestamp with time zone,
    "status" "text" DEFAULT 'draft'::"text",
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "events_status_check" CHECK (("status" = ANY (ARRAY['draft'::"text", 'published'::"text", 'cancelled'::"text", 'completed'::"text"]))),
    CONSTRAINT "valid_capacity" CHECK ((("capacity" IS NULL) OR ("capacity" > 0))),
    CONSTRAINT "valid_event_dates" CHECK (("end_date" > "start_date"))
);


ALTER TABLE "public"."events" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."financial_audit_log" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "transaction_id" "uuid",
    "action" "text" NOT NULL,
    "old_data" "jsonb",
    "new_data" "jsonb",
    "performed_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "financial_audit_log_action_check" CHECK (("action" = ANY (ARRAY['created'::"text", 'updated'::"text", 'deleted'::"text"])))
);


ALTER TABLE "public"."financial_audit_log" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."financial_categories" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "category_type" "text" NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "financial_categories_category_type_check" CHECK (("category_type" = ANY (ARRAY['income'::"text", 'expense'::"text"])))
);


ALTER TABLE "public"."financial_categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."financial_transactions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "transaction_type" "text" NOT NULL,
    "direction" "text" NOT NULL,
    "amount" numeric(12,3) NOT NULL,
    "currency" "text" DEFAULT 'TND'::"text" NOT NULL,
    "category" "text" NOT NULL,
    "description" "text",
    "payment_method" "text",
    "reference_number" "text",
    "donor_name" "text",
    "is_anonymous" boolean DEFAULT false NOT NULL,
    "member_id" "uuid",
    "transaction_date" "date" DEFAULT CURRENT_DATE NOT NULL,
    "recorded_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "membership_period_start" "date",
    "membership_period_end" "date",
    "verification_status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "donor_type" "text" DEFAULT 'individual'::"text" NOT NULL,
    "recognition_type" "text" DEFAULT 'anonymous'::"text" NOT NULL,
    "public_name" "text",
    "campaign_label" "text",
    "campaign_id" "uuid",
    CONSTRAINT "financial_membership_period_valid" CHECK (((("membership_period_start" IS NULL) AND ("membership_period_end" IS NULL)) OR (("transaction_type" = 'membership_fee'::"text") AND ("member_id" IS NOT NULL) AND ("membership_period_start" IS NOT NULL) AND ("membership_period_end" IS NOT NULL) AND ("membership_period_end" >= "membership_period_start")))),
    CONSTRAINT "financial_transaction_direction_check" CHECK (((("transaction_type" = 'expense'::"text") AND ("direction" = 'expense'::"text")) OR (("transaction_type" <> 'expense'::"text") AND ("direction" = 'income'::"text")))),
    CONSTRAINT "financial_transactions_amount_check" CHECK (("amount" > (0)::numeric)),
    CONSTRAINT "financial_transactions_currency_check" CHECK (("currency" = 'TND'::"text")),
    CONSTRAINT "financial_transactions_direction_check" CHECK (("direction" = ANY (ARRAY['income'::"text", 'expense'::"text"]))),
    CONSTRAINT "financial_transactions_donor_type_check" CHECK (("donor_type" = ANY (ARRAY['individual'::"text", 'corporate'::"text"]))),
    CONSTRAINT "financial_transactions_recognition_type_check" CHECK (("recognition_type" = ANY (ARRAY['name_amount'::"text", 'name_only'::"text", 'anonymous'::"text"]))),
    CONSTRAINT "financial_transactions_transaction_type_check" CHECK (("transaction_type" = ANY (ARRAY['membership_fee'::"text", 'donation'::"text", 'expense'::"text", 'other_income'::"text"]))),
    CONSTRAINT "financial_transactions_verification_status_check" CHECK (("verification_status" = ANY (ARRAY['pending'::"text", 'confirmed'::"text", 'rejected'::"text", 'refunded'::"text", 'not_applicable'::"text"])))
);


ALTER TABLE "public"."financial_transactions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."interview_history" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "interview_id" "uuid" NOT NULL,
    "changed_by" "uuid",
    "action" "text" NOT NULL,
    "old_values" "jsonb",
    "new_values" "jsonb",
    "changed_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."interview_history" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."interviews" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "application_id" "uuid" NOT NULL,
    "scheduled_at" timestamp with time zone NOT NULL,
    "location" "text",
    "meeting_url" "text",
    "interviewer_id" "uuid",
    "status" "text" DEFAULT 'scheduled'::"text" NOT NULL,
    "result" "text" DEFAULT 'pending'::"text" NOT NULL,
    "feedback" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "interviews_result_check" CHECK (("result" = ANY (ARRAY['pending'::"text", 'passed'::"text", 'failed'::"text", 'hold'::"text"]))),
    CONSTRAINT "interviews_status_check" CHECK (("status" = ANY (ARRAY['scheduled'::"text", 'completed'::"text", 'cancelled'::"text", 'no_show'::"text"])))
);


ALTER TABLE "public"."interviews" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."media_items" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "title_fr" "text" NOT NULL,
    "title_en" "text" NOT NULL,
    "description_fr" "text",
    "description_en" "text",
    "media_type" "text" NOT NULL,
    "storage_path" "text" NOT NULL,
    "original_filename" "text" NOT NULL,
    "mime_type" "text" NOT NULL,
    "file_size" bigint NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "uploaded_by" "uuid" NOT NULL,
    "approved_by" "uuid",
    "approved_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "is_public" boolean DEFAULT false NOT NULL,
    "is_featured" boolean DEFAULT false NOT NULL,
    "category" "text" DEFAULT 'community'::"text" NOT NULL,
    CONSTRAINT "media_items_media_type_check" CHECK (("media_type" = ANY (ARRAY['photo'::"text", 'video'::"text"]))),
    CONSTRAINT "media_items_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'rejected'::"text"])))
);


ALTER TABLE "public"."media_items" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."members" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "membership_number" "text",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "joined_at" "date",
    "expires_at" "date",
    "internal_notes" "text",
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "members_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'active'::"text", 'suspended'::"text", 'expired'::"text", 'rejected'::"text"])))
);


ALTER TABLE "public"."members" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."membership_history" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "member_id" "uuid" NOT NULL,
    "old_status" "text",
    "new_status" "text" NOT NULL,
    "membership_number" "text",
    "changed_by" "uuid",
    "note" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "valid_membership_status" CHECK (("new_status" = ANY (ARRAY['pending'::"text", 'active'::"text", 'suspended'::"text", 'expired'::"text", 'rejected'::"text"])))
);


ALTER TABLE "public"."membership_history" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."membership_number_counters" (
    "membership_year" integer NOT NULL,
    "last_number" integer DEFAULT 0 NOT NULL
);


ALTER TABLE "public"."membership_number_counters" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."newsletter_subscribers" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "email" "text" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "consent" boolean DEFAULT false NOT NULL,
    "source" "text" DEFAULT 'homepage'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "newsletter_subscribers_consent_check" CHECK (("consent" = true)),
    CONSTRAINT "newsletter_subscribers_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'active'::"text", 'unsubscribed'::"text"])))
);


ALTER TABLE "public"."newsletter_subscribers" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."notifications" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "type" "text" DEFAULT 'general'::"text" NOT NULL,
    "title" "text" NOT NULL,
    "message" "text" NOT NULL,
    "href" "text",
    "is_read" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."notifications" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."positions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "code" "text" NOT NULL,
    "name_fr" "text" NOT NULL,
    "name_en" "text" NOT NULL,
    "description_fr" "text",
    "description_en" "text",
    "is_leadership" boolean DEFAULT false NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."positions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "full_name" "text",
    "phone" "text",
    "avatar_url" "text",
    "locale" "text" DEFAULT 'fr'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "profiles_locale_check" CHECK (("locale" = ANY (ARRAY['fr'::"text", 'en'::"text"])))
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."project_members" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "project_id" "uuid" NOT NULL,
    "member_id" "uuid" NOT NULL,
    "project_role" "text" DEFAULT 'contributor'::"text" NOT NULL,
    "assigned_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "project_members_project_role_check" CHECK (("project_role" = ANY (ARRAY['manager'::"text", 'coordinator'::"text", 'contributor'::"text"])))
);


ALTER TABLE "public"."project_members" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."projects" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "title_fr" "text" NOT NULL,
    "title_en" "text" NOT NULL,
    "description_fr" "text",
    "description_en" "text",
    "department_id" "uuid",
    "manager_id" "uuid",
    "status" "text" DEFAULT 'planning'::"text" NOT NULL,
    "priority" "text" DEFAULT 'medium'::"text" NOT NULL,
    "start_date" "date",
    "deadline" "date",
    "budget" numeric(12,3),
    "actual_cost" numeric(12,3),
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "projects_priority_check" CHECK (("priority" = ANY (ARRAY['low'::"text", 'medium'::"text", 'high'::"text", 'urgent'::"text"]))),
    CONSTRAINT "projects_status_check" CHECK (("status" = ANY (ARRAY['planning'::"text", 'active'::"text", 'on_hold'::"text", 'completed'::"text", 'cancelled'::"text"]))),
    CONSTRAINT "valid_project_budget" CHECK (((("budget" IS NULL) OR ("budget" >= (0)::numeric)) AND (("actual_cost" IS NULL) OR ("actual_cost" >= (0)::numeric)))),
    CONSTRAINT "valid_project_dates" CHECK ((("deadline" IS NULL) OR ("start_date" IS NULL) OR ("deadline" >= "start_date")))
);


ALTER TABLE "public"."projects" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."recruitment_campaign_history" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "campaign_id" "uuid",
    "campaign_name" "text" NOT NULL,
    "changed_by" "uuid",
    "action" "text" NOT NULL,
    "old_values" "jsonb",
    "new_values" "jsonb",
    "changed_at" timestamp with time zone DEFAULT "clock_timestamp"() NOT NULL,
    CONSTRAINT "recruitment_campaign_history_action_check" CHECK (("action" = ANY (ARRAY['created'::"text", 'updated'::"text", 'opened'::"text", 'closed'::"text", 'deleted'::"text"])))
);


ALTER TABLE "public"."recruitment_campaign_history" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."recruitment_campaigns" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name_fr" "text" NOT NULL,
    "name_en" "text" NOT NULL,
    "description_fr" "text",
    "description_en" "text",
    "start_date" "date",
    "end_date" "date",
    "status" "text" DEFAULT 'draft'::"text" NOT NULL,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "recruitment_campaigns_status_check" CHECK (("status" = ANY (ARRAY['draft'::"text", 'open'::"text", 'closed'::"text"]))),
    CONSTRAINT "valid_campaign_dates" CHECK ((("end_date" IS NULL) OR ("start_date" IS NULL) OR ("end_date" >= "start_date")))
);


ALTER TABLE "public"."recruitment_campaigns" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."roles" (
    "id" bigint NOT NULL,
    "name" "text" NOT NULL,
    "description" "text"
);


ALTER TABLE "public"."roles" OWNER TO "postgres";


ALTER TABLE "public"."roles" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."roles_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."store_campaigns" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "product_id" "uuid" NOT NULL,
    "status" "text" DEFAULT 'draft'::"text" NOT NULL,
    "price_tnd" numeric(12,3) NOT NULL,
    "interest_target" integer DEFAULT 20 NOT NULL,
    "paid_order_target" integer DEFAULT 10 NOT NULL,
    "member_priority_hours" integer DEFAULT 24 NOT NULL,
    "preorder_deadline" timestamp with time zone,
    "interest_count" integer DEFAULT 0 NOT NULL,
    "paid_quantity" integer DEFAULT 0 NOT NULL,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "priority_until" timestamp with time zone,
    CONSTRAINT "store_campaigns_interest_count_check" CHECK (("interest_count" >= 0)),
    CONSTRAINT "store_campaigns_interest_target_check" CHECK (("interest_target" > 0)),
    CONSTRAINT "store_campaigns_member_priority_hours_check" CHECK ((("member_priority_hours" >= 0) AND ("member_priority_hours" <= 720))),
    CONSTRAINT "store_campaigns_paid_order_target_check" CHECK (("paid_order_target" > 0)),
    CONSTRAINT "store_campaigns_paid_quantity_check" CHECK (("paid_quantity" >= 0)),
    CONSTRAINT "store_campaigns_price_tnd_check" CHECK (("price_tnd" >= (0)::numeric)),
    CONSTRAINT "store_campaigns_status_check" CHECK (("status" = ANY (ARRAY['draft'::"text", 'collecting_interest'::"text", 'interest_target_reached'::"text", 'preorder_open'::"text", 'payment_target_reached'::"text", 'order_confirmed'::"text", 'in_production'::"text", 'ready_for_delivery'::"text", 'completed'::"text", 'expired'::"text"])))
);


ALTER TABLE "public"."store_campaigns" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."store_preorder_fulfillment_history" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "preorder_id" "uuid" NOT NULL,
    "old_status" "text",
    "new_status" "text" NOT NULL,
    "note" "text",
    "changed_by" "uuid",
    "changed_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "store_preorder_fulfillment_history_status_check" CHECK ((("new_status" = ANY (ARRAY['not_started'::"text", 'preparing'::"text", 'ready_for_collection'::"text", 'delivered'::"text", 'cancelled'::"text"])) AND (("old_status" IS NULL) OR ("old_status" = ANY (ARRAY['not_started'::"text", 'preparing'::"text", 'ready_for_collection'::"text", 'delivered'::"text", 'cancelled'::"text"])))))
);


ALTER TABLE "public"."store_preorder_fulfillment_history" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."store_preorders" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "campaign_id" "uuid" NOT NULL,
    "user_id" "uuid",
    "full_name" "text" NOT NULL,
    "email" "text" NOT NULL,
    "quantity" integer NOT NULL,
    "unit_price_tnd" numeric(12,3) NOT NULL,
    "status" "text" DEFAULT 'pending_payment'::"text" NOT NULL,
    "payment_method" "text",
    "payment_reference" "text",
    "payment_note" "text",
    "paid_at" timestamp with time zone,
    "verified_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "fulfillment_status" "text" DEFAULT 'not_started'::"text" NOT NULL,
    "fulfillment_note" "text",
    "fulfilled_at" timestamp with time zone,
    "fulfilled_by" "uuid",
    "tracking_token" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    CONSTRAINT "store_preorders_fulfillment_status_check" CHECK (("fulfillment_status" = ANY (ARRAY['not_started'::"text", 'preparing'::"text", 'ready_for_collection'::"text", 'delivered'::"text", 'cancelled'::"text"]))),
    CONSTRAINT "store_preorders_quantity_check" CHECK ((("quantity" >= 1) AND ("quantity" <= 50))),
    CONSTRAINT "store_preorders_status_check" CHECK (("status" = ANY (ARRAY['pending_payment'::"text", 'paid'::"text", 'cancelled'::"text", 'refunded'::"text"]))),
    CONSTRAINT "store_preorders_unit_price_tnd_check" CHECK (("unit_price_tnd" >= (0)::numeric))
);


ALTER TABLE "public"."store_preorders" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."store_products" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "title_fr" "text" NOT NULL,
    "title_en" "text" NOT NULL,
    "description_fr" "text",
    "description_en" "text",
    "image_url" "text",
    "category" "text" DEFAULT 'merchandise'::"text" NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."store_products" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."store_suggestions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "title" "text" NOT NULL,
    "description" "text",
    "suggested_by" "text" NOT NULL,
    "email" "text" NOT NULL,
    "user_id" "uuid",
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "admin_note" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "reviewed_at" timestamp with time zone,
    "reviewed_by" "uuid",
    CONSTRAINT "store_suggestions_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'reviewing'::"text", 'accepted'::"text", 'declined'::"text"]))),
    CONSTRAINT "store_suggestions_title_check" CHECK ((("char_length"("title") >= 3) AND ("char_length"("title") <= 160)))
);


ALTER TABLE "public"."store_suggestions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."store_wishlists" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "campaign_id" "uuid" NOT NULL,
    "user_id" "uuid",
    "full_name" "text" NOT NULL,
    "email" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."store_wishlists" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."task_comments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "task_id" "uuid" NOT NULL,
    "author_id" "uuid",
    "comment" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."task_comments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."task_history" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "task_id" "uuid" NOT NULL,
    "changed_by" "uuid",
    "field_name" "text" NOT NULL,
    "old_value" "text",
    "new_value" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."task_history" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."tasks" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "project_id" "uuid" NOT NULL,
    "title_fr" "text" NOT NULL,
    "title_en" "text" NOT NULL,
    "description_fr" "text",
    "description_en" "text",
    "assigned_to" "uuid",
    "created_by" "uuid",
    "status" "text" DEFAULT 'todo'::"text" NOT NULL,
    "priority" "text" DEFAULT 'medium'::"text" NOT NULL,
    "start_date" "date",
    "deadline" "date",
    "completed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "tasks_priority_check" CHECK (("priority" = ANY (ARRAY['low'::"text", 'medium'::"text", 'high'::"text", 'urgent'::"text"]))),
    CONSTRAINT "tasks_status_check" CHECK (("status" = ANY (ARRAY['todo'::"text", 'in_progress'::"text", 'review'::"text", 'completed'::"text", 'blocked'::"text", 'cancelled'::"text"]))),
    CONSTRAINT "valid_task_dates" CHECK ((("deadline" IS NULL) OR ("start_date" IS NULL) OR ("deadline" >= "start_date")))
);


ALTER TABLE "public"."tasks" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."team_assignments" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "member_id" "uuid" NOT NULL,
    "department_id" "uuid",
    "position_id" "uuid" NOT NULL,
    "start_date" "date" DEFAULT CURRENT_DATE NOT NULL,
    "end_date" "date",
    "is_primary" boolean DEFAULT false NOT NULL,
    "notes" "text",
    "assigned_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "valid_assignment_dates" CHECK ((("end_date" IS NULL) OR ("end_date" >= "start_date")))
);


ALTER TABLE "public"."team_assignments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."user_role_history" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "target_user_id" "uuid" NOT NULL,
    "role_id" bigint NOT NULL,
    "role_name" "text" NOT NULL,
    "action" "text" NOT NULL,
    "changed_by" "uuid",
    "changed_at" timestamp with time zone DEFAULT "clock_timestamp"() NOT NULL,
    CONSTRAINT "user_role_history_action_check" CHECK (("action" = ANY (ARRAY['assigned'::"text", 'revoked'::"text"])))
);


ALTER TABLE "public"."user_role_history" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."user_roles" (
    "user_id" "uuid" NOT NULL,
    "role_id" bigint NOT NULL,
    "assigned_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."user_roles" OWNER TO "postgres";


ALTER TABLE ONLY "public"."academy_categories"
    ADD CONSTRAINT "academy_categories_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."academy_categories"
    ADD CONSTRAINT "academy_categories_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."academy_certificates"
    ADD CONSTRAINT "academy_certificates_certificate_number_key" UNIQUE ("certificate_number");



ALTER TABLE ONLY "public"."academy_certificates"
    ADD CONSTRAINT "academy_certificates_enrollment_id_key" UNIQUE ("enrollment_id");



ALTER TABLE ONLY "public"."academy_certificates"
    ADD CONSTRAINT "academy_certificates_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."academy_certificates"
    ADD CONSTRAINT "academy_certificates_verification_code_key" UNIQUE ("verification_code");



ALTER TABLE ONLY "public"."academy_courses"
    ADD CONSTRAINT "academy_courses_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."academy_courses"
    ADD CONSTRAINT "academy_courses_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."academy_enrollments"
    ADD CONSTRAINT "academy_enrollments_course_id_user_id_key" UNIQUE ("course_id", "user_id");



ALTER TABLE ONLY "public"."academy_enrollments"
    ADD CONSTRAINT "academy_enrollments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."academy_lesson_progress"
    ADD CONSTRAINT "academy_lesson_progress_lesson_id_user_id_key" UNIQUE ("lesson_id", "user_id");



ALTER TABLE ONLY "public"."academy_lesson_progress"
    ADD CONSTRAINT "academy_lesson_progress_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."academy_lessons"
    ADD CONSTRAINT "academy_lessons_course_id_display_order_key" UNIQUE ("course_id", "display_order");



ALTER TABLE ONLY "public"."academy_lessons"
    ADD CONSTRAINT "academy_lessons_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."academy_resources"
    ADD CONSTRAINT "academy_resources_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."application_history"
    ADD CONSTRAINT "application_history_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."application_submission_limits"
    ADD CONSTRAINT "application_submission_limits_pkey" PRIMARY KEY ("ip_hash");



ALTER TABLE ONLY "public"."applications"
    ADD CONSTRAINT "applications_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."departments"
    ADD CONSTRAINT "departments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."departments"
    ADD CONSTRAINT "departments_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."donation_campaigns"
    ADD CONSTRAINT "donation_campaigns_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."donation_recognition_settings"
    ADD CONSTRAINT "donation_recognition_settings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."donations"
    ADD CONSTRAINT "donations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."event_attendance"
    ADD CONSTRAINT "event_attendance_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."event_attendance"
    ADD CONSTRAINT "event_attendance_registration_id_key" UNIQUE ("registration_id");



ALTER TABLE ONLY "public"."event_categories"
    ADD CONSTRAINT "event_categories_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."event_categories"
    ADD CONSTRAINT "event_categories_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."event_certificates"
    ADD CONSTRAINT "event_certificates_certificate_number_key" UNIQUE ("certificate_number");



ALTER TABLE ONLY "public"."event_certificates"
    ADD CONSTRAINT "event_certificates_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."event_certificates"
    ADD CONSTRAINT "event_certificates_registration_id_key" UNIQUE ("registration_id");



ALTER TABLE ONLY "public"."event_certificates"
    ADD CONSTRAINT "event_certificates_verification_code_key" UNIQUE ("verification_code");



ALTER TABLE ONLY "public"."event_registrations"
    ADD CONSTRAINT "event_registrations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."events"
    ADD CONSTRAINT "events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."events"
    ADD CONSTRAINT "events_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."financial_audit_log"
    ADD CONSTRAINT "financial_audit_log_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."financial_categories"
    ADD CONSTRAINT "financial_categories_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."financial_categories"
    ADD CONSTRAINT "financial_categories_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."financial_transactions"
    ADD CONSTRAINT "financial_transactions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."financial_transactions"
    ADD CONSTRAINT "financial_transactions_reference_number_key" UNIQUE ("reference_number");



ALTER TABLE ONLY "public"."interview_history"
    ADD CONSTRAINT "interview_history_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."interviews"
    ADD CONSTRAINT "interviews_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."media_items"
    ADD CONSTRAINT "media_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."media_items"
    ADD CONSTRAINT "media_items_storage_path_key" UNIQUE ("storage_path");



ALTER TABLE ONLY "public"."members"
    ADD CONSTRAINT "members_membership_number_key" UNIQUE ("membership_number");



ALTER TABLE ONLY "public"."members"
    ADD CONSTRAINT "members_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."members"
    ADD CONSTRAINT "members_user_id_key" UNIQUE ("user_id");



ALTER TABLE ONLY "public"."membership_history"
    ADD CONSTRAINT "membership_history_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."membership_number_counters"
    ADD CONSTRAINT "membership_number_counters_pkey" PRIMARY KEY ("membership_year");



ALTER TABLE ONLY "public"."newsletter_subscribers"
    ADD CONSTRAINT "newsletter_subscribers_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."positions"
    ADD CONSTRAINT "positions_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."positions"
    ADD CONSTRAINT "positions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."project_members"
    ADD CONSTRAINT "project_members_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."project_members"
    ADD CONSTRAINT "project_members_project_id_member_id_key" UNIQUE ("project_id", "member_id");



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."recruitment_campaign_history"
    ADD CONSTRAINT "recruitment_campaign_history_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."recruitment_campaigns"
    ADD CONSTRAINT "recruitment_campaigns_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."roles"
    ADD CONSTRAINT "roles_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."roles"
    ADD CONSTRAINT "roles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."store_campaigns"
    ADD CONSTRAINT "store_campaigns_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."store_preorder_fulfillment_history"
    ADD CONSTRAINT "store_preorder_fulfillment_history_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."store_preorders"
    ADD CONSTRAINT "store_preorders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."store_products"
    ADD CONSTRAINT "store_products_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."store_suggestions"
    ADD CONSTRAINT "store_suggestions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."store_wishlists"
    ADD CONSTRAINT "store_wishlists_campaign_email_unique" UNIQUE ("campaign_id", "email");



ALTER TABLE ONLY "public"."store_wishlists"
    ADD CONSTRAINT "store_wishlists_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."task_comments"
    ADD CONSTRAINT "task_comments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."task_history"
    ADD CONSTRAINT "task_history_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."tasks"
    ADD CONSTRAINT "tasks_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."team_assignments"
    ADD CONSTRAINT "team_assignments_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_role_history"
    ADD CONSTRAINT "user_role_history_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "user_roles_pkey" PRIMARY KEY ("user_id", "role_id");



CREATE INDEX "academy_categories_order_idx" ON "public"."academy_categories" USING "btree" ("display_order");



CREATE INDEX "academy_courses_category_idx" ON "public"."academy_courses" USING "btree" ("category_id");



CREATE INDEX "academy_courses_order_idx" ON "public"."academy_courses" USING "btree" ("display_order", "created_at" DESC);



CREATE INDEX "academy_courses_status_idx" ON "public"."academy_courses" USING "btree" ("status");



CREATE INDEX "donation_campaigns_status_dates_idx" ON "public"."donation_campaigns" USING "btree" ("status", "starts_at", "ends_at");



CREATE UNIQUE INDEX "event_registrations_unique_guest_email" ON "public"."event_registrations" USING "btree" ("event_id", "lower"("email")) WHERE ("user_id" IS NULL);



CREATE UNIQUE INDEX "event_registrations_unique_member" ON "public"."event_registrations" USING "btree" ("event_id", "user_id") WHERE ("user_id" IS NOT NULL);



CREATE UNIQUE INDEX "event_registrations_unique_normalized_email" ON "public"."event_registrations" USING "btree" ("event_id", "lower"("btrim"("email")));



CREATE INDEX "financial_transactions_campaign_idx" ON "public"."financial_transactions" USING "btree" ("campaign_id");



CREATE UNIQUE INDEX "financial_unique_membership_payment_period" ON "public"."financial_transactions" USING "btree" ("member_id", "membership_period_start", "membership_period_end") WHERE (("transaction_type" = 'membership_fee'::"text") AND ("direction" = 'income'::"text") AND ("membership_period_start" IS NOT NULL));



CREATE INDEX "idx_academy_courses_access" ON "public"."academy_courses" USING "btree" ("access_level");



CREATE INDEX "idx_academy_courses_category" ON "public"."academy_courses" USING "btree" ("category_id");



CREATE INDEX "idx_academy_courses_status" ON "public"."academy_courses" USING "btree" ("status");



CREATE INDEX "idx_academy_enrollments_course" ON "public"."academy_enrollments" USING "btree" ("course_id");



CREATE INDEX "idx_academy_enrollments_user" ON "public"."academy_enrollments" USING "btree" ("user_id");



CREATE INDEX "idx_academy_lessons_course" ON "public"."academy_lessons" USING "btree" ("course_id", "display_order");



CREATE INDEX "idx_academy_progress_lesson" ON "public"."academy_lesson_progress" USING "btree" ("lesson_id");



CREATE INDEX "idx_academy_progress_user" ON "public"."academy_lesson_progress" USING "btree" ("user_id");



CREATE INDEX "idx_academy_resources_course" ON "public"."academy_resources" USING "btree" ("course_id");



CREATE INDEX "idx_academy_resources_lesson" ON "public"."academy_resources" USING "btree" ("lesson_id");



CREATE INDEX "idx_application_history_application" ON "public"."application_history" USING "btree" ("application_id");



CREATE INDEX "idx_applications_campaign" ON "public"."applications" USING "btree" ("campaign_id");



CREATE INDEX "idx_applications_email" ON "public"."applications" USING "btree" ("email");



CREATE INDEX "idx_applications_status" ON "public"."applications" USING "btree" ("status");



CREATE INDEX "idx_assignments_department" ON "public"."team_assignments" USING "btree" ("department_id");



CREATE INDEX "idx_assignments_member" ON "public"."team_assignments" USING "btree" ("member_id");



CREATE INDEX "idx_assignments_position" ON "public"."team_assignments" USING "btree" ("position_id");



CREATE INDEX "idx_attendance_status" ON "public"."event_attendance" USING "btree" ("attendance_status");



CREATE INDEX "idx_campaign_history_campaign_id" ON "public"."recruitment_campaign_history" USING "btree" ("campaign_id");



CREATE INDEX "idx_campaign_history_changed_at" ON "public"."recruitment_campaign_history" USING "btree" ("changed_at" DESC);



CREATE INDEX "idx_campaign_history_changed_by" ON "public"."recruitment_campaign_history" USING "btree" ("changed_by");



CREATE INDEX "idx_certificates_verification" ON "public"."event_certificates" USING "btree" ("verification_code");



CREATE INDEX "idx_donation_campaigns_status" ON "public"."donation_campaigns" USING "btree" ("status");



CREATE INDEX "idx_donations_campaign" ON "public"."donations" USING "btree" ("campaign_id");



CREATE INDEX "idx_donations_created" ON "public"."donations" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_donations_status" ON "public"."donations" USING "btree" ("payment_status");



CREATE INDEX "idx_donations_user" ON "public"."donations" USING "btree" ("donor_user_id");



CREATE INDEX "idx_event_registrations_waitlist" ON "public"."event_registrations" USING "btree" ("event_id", "registered_at", "id") WHERE ("registration_status" = 'waitlisted'::"text");



CREATE INDEX "idx_events_category" ON "public"."events" USING "btree" ("category_id");



CREATE INDEX "idx_events_start_date" ON "public"."events" USING "btree" ("start_date");



CREATE INDEX "idx_events_status" ON "public"."events" USING "btree" ("status");



CREATE INDEX "idx_financial_transactions_campaign_id" ON "public"."financial_transactions" USING "btree" ("campaign_id");



CREATE INDEX "idx_financial_transactions_donation_reporting" ON "public"."financial_transactions" USING "btree" ("transaction_type", "verification_status", "transaction_date");



CREATE INDEX "idx_interview_history_changed_at" ON "public"."interview_history" USING "btree" ("changed_at" DESC);



CREATE INDEX "idx_interview_history_interview_id" ON "public"."interview_history" USING "btree" ("interview_id");



CREATE INDEX "idx_interviews_application" ON "public"."interviews" USING "btree" ("application_id");



CREATE INDEX "idx_interviews_schedule" ON "public"."interviews" USING "btree" ("scheduled_at");



CREATE INDEX "idx_members_status" ON "public"."members" USING "btree" ("status");



CREATE INDEX "idx_project_members_member" ON "public"."project_members" USING "btree" ("member_id");



CREATE INDEX "idx_project_members_project" ON "public"."project_members" USING "btree" ("project_id");



CREATE INDEX "idx_projects_department" ON "public"."projects" USING "btree" ("department_id");



CREATE INDEX "idx_projects_manager" ON "public"."projects" USING "btree" ("manager_id");



CREATE INDEX "idx_projects_status" ON "public"."projects" USING "btree" ("status");



CREATE INDEX "idx_recruitment_campaigns_created_at" ON "public"."recruitment_campaigns" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_recruitment_campaigns_dates" ON "public"."recruitment_campaigns" USING "btree" ("start_date", "end_date");



CREATE INDEX "idx_recruitment_campaigns_status" ON "public"."recruitment_campaigns" USING "btree" ("status");



CREATE INDEX "idx_registrations_event" ON "public"."event_registrations" USING "btree" ("event_id");



CREATE INDEX "idx_registrations_user" ON "public"."event_registrations" USING "btree" ("user_id");



CREATE INDEX "idx_task_comments_task" ON "public"."task_comments" USING "btree" ("task_id");



CREATE INDEX "idx_task_history_task" ON "public"."task_history" USING "btree" ("task_id");



CREATE INDEX "idx_tasks_assigned" ON "public"."tasks" USING "btree" ("assigned_to");



CREATE INDEX "idx_tasks_deadline" ON "public"."tasks" USING "btree" ("deadline");



CREATE INDEX "idx_tasks_project" ON "public"."tasks" USING "btree" ("project_id");



CREATE INDEX "idx_tasks_status" ON "public"."tasks" USING "btree" ("status");



CREATE INDEX "idx_user_role_history_changed_at" ON "public"."user_role_history" USING "btree" ("changed_at" DESC);



CREATE INDEX "idx_user_role_history_target" ON "public"."user_role_history" USING "btree" ("target_user_id", "changed_at" DESC);



CREATE INDEX "media_items_status_created_idx" ON "public"."media_items" USING "btree" ("status", "created_at" DESC);



CREATE INDEX "media_items_uploaded_by_idx" ON "public"."media_items" USING "btree" ("uploaded_by");



CREATE UNIQUE INDEX "newsletter_subscribers_email_unique" ON "public"."newsletter_subscribers" USING "btree" ("lower"(TRIM(BOTH FROM "email")));



CREATE INDEX "notifications_user_created_idx" ON "public"."notifications" USING "btree" ("user_id", "created_at" DESC);



CREATE INDEX "notifications_user_unread_idx" ON "public"."notifications" USING "btree" ("user_id", "created_at" DESC) WHERE ("is_read" = false);



CREATE INDEX "store_campaigns_status_idx" ON "public"."store_campaigns" USING "btree" ("status");



CREATE INDEX "store_preorder_fulfillment_history_order_idx" ON "public"."store_preorder_fulfillment_history" USING "btree" ("preorder_id", "changed_at" DESC);



CREATE INDEX "store_preorders_campaign_fulfillment_idx" ON "public"."store_preorders" USING "btree" ("campaign_id", "fulfillment_status");



CREATE INDEX "store_preorders_campaign_idx" ON "public"."store_preorders" USING "btree" ("campaign_id", "status");



CREATE INDEX "store_preorders_fulfillment_idx" ON "public"."store_preorders" USING "btree" ("fulfillment_status", "created_at" DESC);



CREATE INDEX "store_preorders_fulfillment_status_idx" ON "public"."store_preorders" USING "btree" ("fulfillment_status", "created_at" DESC);



CREATE UNIQUE INDEX "store_preorders_tracking_token_uidx" ON "public"."store_preorders" USING "btree" ("tracking_token");



CREATE INDEX "store_suggestions_status_idx" ON "public"."store_suggestions" USING "btree" ("status", "created_at" DESC);



CREATE INDEX "store_wishlists_campaign_idx" ON "public"."store_wishlists" USING "btree" ("campaign_id");



CREATE UNIQUE INDEX "unique_event_registration_email" ON "public"."event_registrations" USING "btree" ("event_id", "lower"("email"));



CREATE UNIQUE INDEX "uq_active_department_head" ON "public"."team_assignments" USING "btree" ("department_id") WHERE (("end_date" IS NULL) AND ("position_id" = '254543b6-3973-4bb5-b071-079bf254d511'::"uuid"));



CREATE UNIQUE INDEX "uq_active_member_department_position" ON "public"."team_assignments" USING "btree" ("member_id", "department_id", "position_id") WHERE (("end_date" IS NULL) AND ("department_id" IS NOT NULL));



CREATE UNIQUE INDEX "uq_active_organization_position" ON "public"."team_assignments" USING "btree" ("position_id") WHERE (("end_date" IS NULL) AND ("department_id" IS NULL));



CREATE UNIQUE INDEX "uq_one_primary_assignment_per_member" ON "public"."team_assignments" USING "btree" ("member_id") WHERE (("is_primary" = true) AND ("end_date" IS NULL));



CREATE OR REPLACE TRIGGER "academy_categories_updated_at" BEFORE UPDATE ON "public"."academy_categories" FOR EACH ROW EXECUTE FUNCTION "public"."set_academy_updated_at"();



CREATE OR REPLACE TRIGGER "academy_courses_updated_at" BEFORE UPDATE ON "public"."academy_courses" FOR EACH ROW EXECUTE FUNCTION "public"."set_academy_updated_at"();



CREATE OR REPLACE TRIGGER "academy_enrollments_updated_at" BEFORE UPDATE ON "public"."academy_enrollments" FOR EACH ROW EXECUTE FUNCTION "public"."academy_set_updated_at"();



CREATE OR REPLACE TRIGGER "academy_lessons_updated_at" BEFORE UPDATE ON "public"."academy_lessons" FOR EACH ROW EXECUTE FUNCTION "public"."academy_set_updated_at"();



CREATE OR REPLACE TRIGGER "academy_progress_updated_at" BEFORE UPDATE ON "public"."academy_lesson_progress" FOR EACH ROW EXECUTE FUNCTION "public"."academy_set_updated_at"();



CREATE OR REPLACE TRIGGER "application_history_trigger" AFTER INSERT OR UPDATE OF "status" ON "public"."applications" FOR EACH ROW EXECUTE FUNCTION "public"."record_application_history"();



CREATE OR REPLACE TRIGGER "applications_updated_at" BEFORE UPDATE ON "public"."applications" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at"();



CREATE OR REPLACE TRIGGER "donation_campaigns_updated_at" BEFORE UPDATE ON "public"."donation_campaigns" FOR EACH ROW EXECUTE FUNCTION "public"."set_donation_campaign_updated_at"();



CREATE OR REPLACE TRIGGER "donations_updated_at" BEFORE UPDATE ON "public"."donations" FOR EACH ROW EXECUTE FUNCTION "public"."update_donation_updated_at"();



CREATE OR REPLACE TRIGGER "financial_transaction_audit" AFTER INSERT OR DELETE OR UPDATE ON "public"."financial_transactions" FOR EACH ROW EXECUTE FUNCTION "public"."audit_financial_transaction"();



CREATE OR REPLACE TRIGGER "financial_transactions_updated_at" BEFORE UPDATE ON "public"."financial_transactions" FOR EACH ROW EXECUTE FUNCTION "public"."set_financial_updated_at"();



CREATE OR REPLACE TRIGGER "generate_member_number_trigger" BEFORE INSERT OR UPDATE OF "status", "membership_number" ON "public"."members" FOR EACH ROW EXECUTE FUNCTION "public"."generate_membership_number"();



CREATE OR REPLACE TRIGGER "interview_history_trigger" AFTER INSERT OR UPDATE ON "public"."interviews" FOR EACH ROW EXECUTE FUNCTION "public"."log_interview_history"();



CREATE OR REPLACE TRIGGER "interviews_updated_at" BEFORE UPDATE ON "public"."interviews" FOR EACH ROW EXECUTE FUNCTION "public"."update_interview_updated_at"();



CREATE OR REPLACE TRIGGER "media_submission_decision_notification" AFTER UPDATE OF "status" ON "public"."media_items" FOR EACH ROW EXECUTE FUNCTION "public"."notify_media_submission_decision"();



CREATE OR REPLACE TRIGGER "members_updated_at" BEFORE UPDATE ON "public"."members" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at"();



CREATE OR REPLACE TRIGGER "membership_dates_trigger" BEFORE INSERT OR UPDATE OF "status", "joined_at", "expires_at" ON "public"."members" FOR EACH ROW EXECUTE FUNCTION "public"."set_membership_dates"();



CREATE OR REPLACE TRIGGER "membership_history_trigger" AFTER INSERT OR UPDATE OF "status", "membership_number" ON "public"."members" FOR EACH ROW EXECUTE FUNCTION "public"."log_membership_history"();



CREATE OR REPLACE TRIGGER "prepare_financial_donation_metadata" BEFORE INSERT OR UPDATE OF "transaction_type", "verification_status", "recognition_type" ON "public"."financial_transactions" FOR EACH ROW EXECUTE FUNCTION "public"."prepare_financial_donation_metadata"();



CREATE OR REPLACE TRIGGER "profiles_updated_at" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at"();



CREATE OR REPLACE TRIGGER "projects_updated_at" BEFORE UPDATE ON "public"."projects" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at"();



CREATE OR REPLACE TRIGGER "recruitment_campaign_deletion_history_trigger" AFTER DELETE ON "public"."recruitment_campaigns" FOR EACH ROW EXECUTE FUNCTION "public"."log_recruitment_campaign_deletion"();



CREATE OR REPLACE TRIGGER "recruitment_campaign_history_trigger" AFTER INSERT OR UPDATE ON "public"."recruitment_campaigns" FOR EACH ROW EXECUTE FUNCTION "public"."log_recruitment_campaign_history"();



CREATE OR REPLACE TRIGGER "recruitment_campaigns_updated_at" BEFORE UPDATE ON "public"."recruitment_campaigns" FOR EACH ROW EXECUTE FUNCTION "public"."update_recruitment_campaign_updated_at"();



CREATE OR REPLACE TRIGGER "task_history_trigger" AFTER INSERT OR UPDATE OF "status", "assigned_to", "deadline" ON "public"."tasks" FOR EACH ROW EXECUTE FUNCTION "public"."record_task_history"();



CREATE OR REPLACE TRIGGER "tasks_updated_at" BEFORE UPDATE ON "public"."tasks" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at"();



CREATE OR REPLACE TRIGGER "trg_enforce_registration_self_update" BEFORE UPDATE ON "public"."event_registrations" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_registration_self_update"();



CREATE OR REPLACE TRIGGER "trigger_membership_activation" AFTER INSERT ON "public"."members" FOR EACH ROW EXECUTE FUNCTION "public"."notify_membership_activation"();



CREATE OR REPLACE TRIGGER "trigger_membership_payment_notification" AFTER INSERT ON "public"."financial_transactions" FOR EACH ROW WHEN ((("new"."transaction_type" = 'membership_fee'::"text") AND ("new"."direction" = 'income'::"text") AND ("new"."member_id" IS NOT NULL))) EXECUTE FUNCTION "public"."notify_membership_payment"();



CREATE OR REPLACE TRIGGER "trigger_membership_renewal_notification" AFTER UPDATE OF "expires_at" ON "public"."members" FOR EACH ROW EXECUTE FUNCTION "public"."notify_membership_renewal"();



CREATE OR REPLACE TRIGGER "trigger_notify_admins_new_application" AFTER INSERT ON "public"."applications" FOR EACH ROW EXECUTE FUNCTION "public"."notify_admins_new_application"();



CREATE OR REPLACE TRIGGER "trigger_notify_applicant_on_application_decision" AFTER UPDATE OF "status" ON "public"."applications" FOR EACH ROW WHEN (("old"."status" IS DISTINCT FROM "new"."status")) EXECUTE FUNCTION "public"."notify_applicant_on_application_decision"();



ALTER TABLE ONLY "public"."academy_certificates"
    ADD CONSTRAINT "academy_certificates_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "public"."academy_enrollments"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."academy_certificates"
    ADD CONSTRAINT "academy_certificates_issued_by_fkey" FOREIGN KEY ("issued_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."academy_courses"
    ADD CONSTRAINT "academy_courses_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."academy_categories"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."academy_courses"
    ADD CONSTRAINT "academy_courses_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."academy_enrollments"
    ADD CONSTRAINT "academy_enrollments_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "public"."academy_courses"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."academy_enrollments"
    ADD CONSTRAINT "academy_enrollments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."academy_lesson_progress"
    ADD CONSTRAINT "academy_lesson_progress_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "public"."academy_lessons"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."academy_lesson_progress"
    ADD CONSTRAINT "academy_lesson_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."academy_lessons"
    ADD CONSTRAINT "academy_lessons_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "public"."academy_courses"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."academy_resources"
    ADD CONSTRAINT "academy_resources_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "public"."academy_courses"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."academy_resources"
    ADD CONSTRAINT "academy_resources_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "public"."academy_lessons"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."application_history"
    ADD CONSTRAINT "application_history_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."application_history"
    ADD CONSTRAINT "application_history_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."applications"
    ADD CONSTRAINT "applications_applicant_user_id_fkey" FOREIGN KEY ("applicant_user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."applications"
    ADD CONSTRAINT "applications_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "public"."recruitment_campaigns"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."applications"
    ADD CONSTRAINT "applications_preferred_department_id_fkey" FOREIGN KEY ("preferred_department_id") REFERENCES "public"."departments"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."applications"
    ADD CONSTRAINT "applications_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."donation_campaigns"
    ADD CONSTRAINT "donation_campaigns_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."donations"
    ADD CONSTRAINT "donations_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "public"."donation_campaigns"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."donations"
    ADD CONSTRAINT "donations_donor_user_id_fkey" FOREIGN KEY ("donor_user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."donations"
    ADD CONSTRAINT "donations_verified_by_fkey" FOREIGN KEY ("verified_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."event_attendance"
    ADD CONSTRAINT "event_attendance_checked_by_fkey" FOREIGN KEY ("checked_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."event_attendance"
    ADD CONSTRAINT "event_attendance_registration_id_fkey" FOREIGN KEY ("registration_id") REFERENCES "public"."event_registrations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."event_certificates"
    ADD CONSTRAINT "event_certificates_issued_by_fkey" FOREIGN KEY ("issued_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."event_certificates"
    ADD CONSTRAINT "event_certificates_registration_id_fkey" FOREIGN KEY ("registration_id") REFERENCES "public"."event_registrations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."event_registrations"
    ADD CONSTRAINT "event_registrations_checked_in_by_fkey" FOREIGN KEY ("checked_in_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."event_registrations"
    ADD CONSTRAINT "event_registrations_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."event_registrations"
    ADD CONSTRAINT "event_registrations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."events"
    ADD CONSTRAINT "events_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."event_categories"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."events"
    ADD CONSTRAINT "events_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."financial_audit_log"
    ADD CONSTRAINT "financial_audit_log_performed_by_fkey" FOREIGN KEY ("performed_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."financial_audit_log"
    ADD CONSTRAINT "financial_audit_log_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "public"."financial_transactions"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."financial_transactions"
    ADD CONSTRAINT "financial_transactions_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "public"."donation_campaigns"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."financial_transactions"
    ADD CONSTRAINT "financial_transactions_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."financial_transactions"
    ADD CONSTRAINT "financial_transactions_recorded_by_fkey" FOREIGN KEY ("recorded_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."interview_history"
    ADD CONSTRAINT "interview_history_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."interview_history"
    ADD CONSTRAINT "interview_history_interview_id_fkey" FOREIGN KEY ("interview_id") REFERENCES "public"."interviews"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."interviews"
    ADD CONSTRAINT "interviews_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."interviews"
    ADD CONSTRAINT "interviews_interviewer_id_fkey" FOREIGN KEY ("interviewer_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."media_items"
    ADD CONSTRAINT "media_items_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."media_items"
    ADD CONSTRAINT "media_items_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."members"
    ADD CONSTRAINT "members_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."members"
    ADD CONSTRAINT "members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."membership_history"
    ADD CONSTRAINT "membership_history_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."membership_history"
    ADD CONSTRAINT "membership_history_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."project_members"
    ADD CONSTRAINT "project_members_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."project_members"
    ADD CONSTRAINT "project_members_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "public"."departments"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_manager_id_fkey" FOREIGN KEY ("manager_id") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."recruitment_campaign_history"
    ADD CONSTRAINT "recruitment_campaign_history_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."recruitment_campaigns"
    ADD CONSTRAINT "recruitment_campaigns_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."store_campaigns"
    ADD CONSTRAINT "store_campaigns_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."store_campaigns"
    ADD CONSTRAINT "store_campaigns_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."store_products"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."store_preorder_fulfillment_history"
    ADD CONSTRAINT "store_preorder_fulfillment_history_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."store_preorder_fulfillment_history"
    ADD CONSTRAINT "store_preorder_fulfillment_history_preorder_id_fkey" FOREIGN KEY ("preorder_id") REFERENCES "public"."store_preorders"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."store_preorders"
    ADD CONSTRAINT "store_preorders_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "public"."store_campaigns"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."store_preorders"
    ADD CONSTRAINT "store_preorders_fulfilled_by_fkey" FOREIGN KEY ("fulfilled_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."store_preorders"
    ADD CONSTRAINT "store_preorders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."store_preorders"
    ADD CONSTRAINT "store_preorders_verified_by_fkey" FOREIGN KEY ("verified_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."store_products"
    ADD CONSTRAINT "store_products_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."store_suggestions"
    ADD CONSTRAINT "store_suggestions_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."store_suggestions"
    ADD CONSTRAINT "store_suggestions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."store_wishlists"
    ADD CONSTRAINT "store_wishlists_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "public"."store_campaigns"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."store_wishlists"
    ADD CONSTRAINT "store_wishlists_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."task_comments"
    ADD CONSTRAINT "task_comments_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."task_comments"
    ADD CONSTRAINT "task_comments_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."task_history"
    ADD CONSTRAINT "task_history_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."task_history"
    ADD CONSTRAINT "task_history_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."tasks"
    ADD CONSTRAINT "tasks_assigned_to_fkey" FOREIGN KEY ("assigned_to") REFERENCES "public"."members"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."tasks"
    ADD CONSTRAINT "tasks_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."tasks"
    ADD CONSTRAINT "tasks_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_assignments"
    ADD CONSTRAINT "team_assignments_assigned_by_fkey" FOREIGN KEY ("assigned_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."team_assignments"
    ADD CONSTRAINT "team_assignments_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "public"."departments"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."team_assignments"
    ADD CONSTRAINT "team_assignments_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."team_assignments"
    ADD CONSTRAINT "team_assignments_position_id_fkey" FOREIGN KEY ("position_id") REFERENCES "public"."positions"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "user_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



CREATE POLICY "Admins can manage preorder fulfilment history" ON "public"."store_preorder_fulfillment_history" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can read fulfillment history" ON "public"."store_preorder_fulfillment_history" FOR SELECT TO "authenticated" USING ("public"."is_admin"());



CREATE POLICY "Admins manage academy categories" ON "public"."academy_categories" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins manage academy certificates" ON "public"."academy_certificates" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins manage academy courses" ON "public"."academy_courses" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins manage academy enrollments" ON "public"."academy_enrollments" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins manage academy lessons" ON "public"."academy_lessons" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins manage academy resources" ON "public"."academy_resources" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins manage lesson progress" ON "public"."academy_lesson_progress" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Applicants cannot assign CV paths" ON "public"."applications" AS RESTRICTIVE FOR INSERT TO "authenticated", "anon" WITH CHECK ((("cv_path" IS NULL) OR (("auth"."uid"() IS NOT NULL) AND "public"."is_admin"())));



CREATE POLICY "Authenticated users can view active positions" ON "public"."positions" FOR SELECT TO "authenticated" USING (("is_active" = true));



CREATE POLICY "Authenticated users can view roles" ON "public"."roles" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Enrolled users create lesson progress" ON "public"."academy_lesson_progress" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND (EXISTS ( SELECT 1
   FROM ("public"."academy_lessons" "l"
     JOIN "public"."academy_enrollments" "e" ON (("e"."course_id" = "l"."course_id")))
  WHERE (("l"."id" = "academy_lesson_progress"."lesson_id") AND ("e"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("e"."status" = ANY (ARRAY['enrolled'::"text", 'completed'::"text"])))))));



CREATE POLICY "Enrolled users update lesson progress" ON "public"."academy_lesson_progress" FOR UPDATE TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND (EXISTS ( SELECT 1
   FROM ("public"."academy_lessons" "l"
     JOIN "public"."academy_enrollments" "e" ON (("e"."course_id" = "l"."course_id")))
  WHERE (("l"."id" = "academy_lesson_progress"."lesson_id") AND ("e"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("e"."status" = ANY (ARRAY['enrolled'::"text", 'completed'::"text"]))))))) WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND (EXISTS ( SELECT 1
   FROM ("public"."academy_lessons" "l"
     JOIN "public"."academy_enrollments" "e" ON (("e"."course_id" = "l"."course_id")))
  WHERE (("l"."id" = "academy_lesson_progress"."lesson_id") AND ("e"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("e"."status" = ANY (ARRAY['enrolled'::"text", 'completed'::"text"])))))));



CREATE POLICY "Event admins create events" ON "public"."events" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_event_admin"());



CREATE POLICY "Event admins delete events" ON "public"."events" FOR DELETE TO "authenticated" USING ("public"."is_event_admin"());



CREATE POLICY "Event admins delete registrations" ON "public"."event_registrations" FOR DELETE TO "authenticated" USING ("public"."is_event_admin"());



CREATE POLICY "Event admins manage attendance" ON "public"."event_attendance" TO "authenticated" USING ("public"."is_event_admin"()) WITH CHECK ("public"."is_event_admin"());



CREATE POLICY "Event admins manage categories" ON "public"."event_categories" TO "authenticated" USING ("public"."is_event_admin"()) WITH CHECK ("public"."is_event_admin"());



CREATE POLICY "Event admins manage certificates" ON "public"."event_certificates" TO "authenticated" USING ("public"."is_event_admin"()) WITH CHECK ("public"."is_event_admin"());



CREATE POLICY "Event admins update events" ON "public"."events" FOR UPDATE TO "authenticated" USING ("public"."is_event_admin"()) WITH CHECK ("public"."is_event_admin"());



CREATE POLICY "Members can view their own assignments" ON "public"."team_assignments" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."members" "m"
  WHERE (("m"."id" = "team_assignments"."member_id") AND ("m"."user_id" = "auth"."uid"())))));



CREATE POLICY "Members can view their own record" ON "public"."members" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Members view own attendance" ON "public"."event_attendance" FOR SELECT TO "authenticated" USING (("public"."is_event_admin"() OR (EXISTS ( SELECT 1
   FROM "public"."event_registrations" "r"
  WHERE (("r"."id" = "event_attendance"."registration_id") AND ("r"."user_id" = "auth"."uid"()))))));



CREATE POLICY "Members view own certificates" ON "public"."event_certificates" FOR SELECT TO "authenticated" USING (("public"."is_event_admin"() OR (EXISTS ( SELECT 1
   FROM "public"."event_registrations" "r"
  WHERE (("r"."id" = "event_certificates"."registration_id") AND ("r"."user_id" = "auth"."uid"()))))));



CREATE POLICY "Members view own registrations" ON "public"."event_registrations" FOR SELECT TO "authenticated" USING ((("user_id" = "auth"."uid"()) OR "public"."is_event_admin"()));



CREATE POLICY "Public can submit applications" ON "public"."applications" FOR INSERT TO "authenticated", "anon" WITH CHECK ((("status" = 'submitted'::"text") AND ("reviewed_by" IS NULL) AND ("reviewed_at" IS NULL) AND ("reviewer_notes" IS NULL) AND (("applicant_user_id" IS NULL) OR ("applicant_user_id" = "auth"."uid"())) AND (("campaign_id" IS NULL) OR (EXISTS ( SELECT 1
   FROM "public"."recruitment_campaigns" "c"
  WHERE (("c"."id" = "applications"."campaign_id") AND ("c"."status" = 'open'::"text") AND (("c"."start_date" IS NULL) OR ("c"."start_date" <= CURRENT_DATE)) AND (("c"."end_date" IS NULL) OR ("c"."end_date" >= CURRENT_DATE))))))));



CREATE POLICY "Public can submit newsletter subscription" ON "public"."newsletter_subscribers" FOR INSERT TO "authenticated", "anon" WITH CHECK ((("consent" = true) AND ("status" = 'pending'::"text") AND ("source" = 'homepage'::"text")));



CREATE POLICY "Public can view active departments" ON "public"."departments" FOR SELECT TO "authenticated", "anon" USING (("is_active" = true));



CREATE POLICY "Public can view categories" ON "public"."event_categories" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "Public can view open campaigns" ON "public"."recruitment_campaigns" FOR SELECT TO "authenticated", "anon" USING ((("status" = 'open'::"text") AND (("start_date" IS NULL) OR ("start_date" <= CURRENT_DATE)) AND (("end_date" IS NULL) OR ("end_date" >= CURRENT_DATE))));



CREATE POLICY "Public can view published events" ON "public"."events" FOR SELECT TO "authenticated", "anon" USING ((("status" = 'published'::"text") OR "public"."is_event_admin"()));



CREATE POLICY "Public view active academy categories" ON "public"."academy_categories" FOR SELECT TO "authenticated", "anon" USING (("is_active" = true));



CREATE POLICY "Public view published academy courses" ON "public"."academy_courses" FOR SELECT TO "authenticated", "anon" USING ((("status" = 'published'::"text") OR "public"."is_admin"()));



CREATE POLICY "Users can mark their own notifications as read" ON "public"."notifications" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can read their own notifications" ON "public"."notifications" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update their own profile" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "id")) WITH CHECK (("auth"."uid"() = "id"));



CREATE POLICY "Users can view their own assignments" ON "public"."user_roles" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view their own profile" ON "public"."profiles" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "id"));



CREATE POLICY "Users enroll in free published courses" ON "public"."academy_enrollments" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("status" = 'enrolled'::"text") AND (EXISTS ( SELECT 1
   FROM "public"."academy_courses" "c"
  WHERE (("c"."id" = "academy_enrollments"."course_id") AND ("c"."status" = 'published'::"text") AND ("c"."access_level" = 'free'::"text"))))));



CREATE POLICY "Users view accessible academy lessons" ON "public"."academy_lessons" FOR SELECT TO "authenticated", "anon" USING (("public"."is_admin"() OR (("is_published" = true) AND (EXISTS ( SELECT 1
   FROM "public"."academy_courses" "c"
  WHERE (("c"."id" = "academy_lessons"."course_id") AND ("c"."status" = 'published'::"text") AND (("academy_lessons"."is_preview" = true) OR (EXISTS ( SELECT 1
           FROM "public"."academy_enrollments" "e"
          WHERE (("e"."course_id" = "c"."id") AND ("e"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("e"."status" = ANY (ARRAY['enrolled'::"text", 'completed'::"text"]))))))))))));



CREATE POLICY "Users view accessible academy resources" ON "public"."academy_resources" FOR SELECT TO "authenticated", "anon" USING (("public"."is_admin"() OR (("is_preview" = true) AND ((EXISTS ( SELECT 1
   FROM "public"."academy_courses" "c"
  WHERE (("c"."id" = "academy_resources"."course_id") AND ("c"."status" = 'published'::"text")))) OR (EXISTS ( SELECT 1
   FROM ("public"."academy_lessons" "l"
     JOIN "public"."academy_courses" "c" ON (("c"."id" = "l"."course_id")))
  WHERE (("l"."id" = "academy_resources"."lesson_id") AND ("l"."is_published" = true) AND ("c"."status" = 'published'::"text")))))) OR (EXISTS ( SELECT 1
   FROM "public"."academy_enrollments" "e"
  WHERE (("e"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("e"."status" = ANY (ARRAY['enrolled'::"text", 'completed'::"text"])) AND (("e"."course_id" = "academy_resources"."course_id") OR (EXISTS ( SELECT 1
           FROM "public"."academy_lessons" "l"
          WHERE (("l"."id" = "academy_resources"."lesson_id") AND ("l"."course_id" = "e"."course_id"))))))))));



CREATE POLICY "Users view own academy certificates" ON "public"."academy_certificates" FOR SELECT TO "authenticated" USING (("public"."is_admin"() OR (EXISTS ( SELECT 1
   FROM "public"."academy_enrollments" "e"
  WHERE (("e"."id" = "academy_certificates"."enrollment_id") AND ("e"."user_id" = ( SELECT "auth"."uid"() AS "uid")))))));



CREATE POLICY "Users view own academy enrollments" ON "public"."academy_enrollments" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."is_admin"()));



CREATE POLICY "Users view own lesson progress" ON "public"."academy_lesson_progress" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."is_admin"()));



ALTER TABLE "public"."academy_categories" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "academy_categories_admin_manage" ON "public"."academy_categories" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "academy_categories_public_read" ON "public"."academy_categories" FOR SELECT TO "authenticated", "anon" USING ((("is_active" = true) OR (("auth"."uid"() IS NOT NULL) AND "public"."is_admin"())));



ALTER TABLE "public"."academy_certificates" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."academy_courses" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "academy_courses_admin_manage" ON "public"."academy_courses" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "academy_courses_public_read" ON "public"."academy_courses" FOR SELECT TO "authenticated", "anon" USING ((("status" = 'published'::"text") OR (("auth"."uid"() IS NOT NULL) AND "public"."is_admin"())));



ALTER TABLE "public"."academy_enrollments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."academy_lesson_progress" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."academy_lessons" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."academy_resources" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "admins_full_access" ON "public"."application_history" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."applications" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."departments" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."event_attendance" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."event_categories" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."event_certificates" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."event_registrations" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."events" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."interview_history" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."interviews" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."members" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."positions" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."profiles" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."project_members" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."projects" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."recruitment_campaign_history" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."recruitment_campaigns" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."roles" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."task_comments" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."task_history" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."tasks" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."team_assignments" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "admins_full_access" ON "public"."user_roles" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



ALTER TABLE "public"."application_history" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."application_submission_limits" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."applications" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."departments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."donation_campaigns" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "donation_campaigns_admin" ON "public"."donation_campaigns" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "donation_recognition_admin" ON "public"."donation_recognition_settings" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



ALTER TABLE "public"."donation_recognition_settings" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."donations" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "donations_admin" ON "public"."donations" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "donations_own_read" ON "public"."donations" FOR SELECT TO "authenticated" USING ((("donor_user_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."is_admin"()));



ALTER TABLE "public"."event_attendance" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."event_categories" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."event_certificates" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."event_registrations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."events" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."financial_audit_log" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."financial_categories" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."financial_transactions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."interview_history" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."interviews" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."media_items" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "media_items_admin_update" ON "public"."media_items" FOR UPDATE TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "media_items_delete_access" ON "public"."media_items" FOR DELETE TO "authenticated" USING (("public"."is_admin"() OR (("uploaded_by" = ( SELECT "auth"."uid"() AS "uid")) AND ("status" = ANY (ARRAY['pending'::"text", 'rejected'::"text"])))));



CREATE POLICY "media_items_insert_active_members" ON "public"."media_items" FOR INSERT TO "authenticated" WITH CHECK ((("uploaded_by" = ( SELECT "auth"."uid"() AS "uid")) AND ("status" = 'pending'::"text") AND ("public"."is_admin"() OR (EXISTS ( SELECT 1
   FROM "public"."members" "m"
  WHERE (("m"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("m"."status" = 'active'::"text")))))));



CREATE POLICY "media_items_public_gallery_select" ON "public"."media_items" FOR SELECT TO "anon" USING ((("status" = 'approved'::"text") AND ("is_public" = true)));



CREATE POLICY "media_items_select_access" ON "public"."media_items" FOR SELECT TO "authenticated" USING (("public"."is_admin"() OR ("uploaded_by" = ( SELECT "auth"."uid"() AS "uid")) OR (("status" = 'approved'::"text") AND (("is_public" = true) OR (EXISTS ( SELECT 1
   FROM "public"."members" "m"
  WHERE (("m"."user_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("m"."status" = 'active'::"text"))))))));



ALTER TABLE "public"."members" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."membership_history" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "membership_history_admin_access" ON "public"."membership_history" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "membership_history_own_access" ON "public"."membership_history" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."members" "m"
  WHERE (("m"."id" = "membership_history"."member_id") AND ("m"."user_id" = ( SELECT "auth"."uid"() AS "uid"))))));



ALTER TABLE "public"."membership_number_counters" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."newsletter_subscribers" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."notifications" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."positions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."project_members" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."projects" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."recruitment_campaign_history" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."recruitment_campaigns" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."roles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."store_campaigns" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "store_campaigns_admin_only" ON "public"."store_campaigns" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



ALTER TABLE "public"."store_preorder_fulfillment_history" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."store_preorders" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "store_preorders_admin_only" ON "public"."store_preorders" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



ALTER TABLE "public"."store_products" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "store_products_admin_only" ON "public"."store_products" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



ALTER TABLE "public"."store_suggestions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "store_suggestions_admin_only" ON "public"."store_suggestions" TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



ALTER TABLE "public"."store_wishlists" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "store_wishlists_admin_only" ON "public"."store_wishlists" FOR SELECT TO "authenticated" USING ("public"."is_admin"());



ALTER TABLE "public"."task_comments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."task_history" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."tasks" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."team_assignments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."user_role_history" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."user_roles" ENABLE ROW LEVEL SECURITY;


GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



REVOKE ALL ON FUNCTION "public"."admin_assign_role"("p_user_id" "uuid", "p_role_name" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_assign_role"("p_user_id" "uuid", "p_role_name" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_create_drop_campaign"("p_title_fr" "text", "p_title_en" "text", "p_description_fr" "text", "p_description_en" "text", "p_image_url" "text", "p_price_tnd" numeric, "p_interest_target" integer, "p_paid_order_target" integer, "p_member_priority_hours" integer, "p_preorder_deadline" timestamp with time zone, "p_publish" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_create_drop_campaign"("p_title_fr" "text", "p_title_en" "text", "p_description_fr" "text", "p_description_en" "text", "p_image_url" "text", "p_price_tnd" numeric, "p_interest_target" integer, "p_paid_order_target" integer, "p_member_priority_hours" integer, "p_preorder_deadline" timestamp with time zone, "p_publish" boolean) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_create_financial_transaction"("p_transaction_type" "text", "p_amount" numeric, "p_category" "text", "p_description" "text", "p_payment_method" "text", "p_reference_number" "text", "p_donor_name" "text", "p_is_anonymous" boolean, "p_member_id" "uuid", "p_transaction_date" "date") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_create_financial_transaction"("p_transaction_type" "text", "p_amount" numeric, "p_category" "text", "p_description" "text", "p_payment_method" "text", "p_reference_number" "text", "p_donor_name" "text", "p_is_anonymous" boolean, "p_member_id" "uuid", "p_transaction_date" "date") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_fundraising_campaign_report"("p_campaign_id" "uuid", "p_start_date" "date", "p_end_date" "date") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_fundraising_campaign_report"("p_campaign_id" "uuid", "p_start_date" "date", "p_end_date" "date") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_fundraising_contribution_report"("p_campaign_id" "uuid", "p_start_date" "date", "p_end_date" "date", "p_status" "text", "p_limit" integer, "p_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_fundraising_contribution_report"("p_campaign_id" "uuid", "p_start_date" "date", "p_end_date" "date", "p_status" "text", "p_limit" integer, "p_offset" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_fundraising_reconciliation"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_fundraising_reconciliation"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_get_donation_summary"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_get_donation_summary"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_get_drop_dashboard"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_get_drop_dashboard"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_get_drop_fulfillment_orders"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_get_drop_fulfillment_orders"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_get_financial_dashboard"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_get_financial_dashboard"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_get_member_details"("p_member_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_get_member_details"("p_member_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_get_member_payment_history"("p_member_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_get_member_payment_history"("p_member_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_get_membership_payment_overview"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_get_membership_payment_overview"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_get_recent_membership_activity"("p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_get_recent_membership_activity"("p_limit" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_list_donation_campaigns"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_list_donation_campaigns"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_list_donations"("p_limit" integer, "p_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_list_donations"("p_limit" integer, "p_offset" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_list_financial_audit_log"("p_limit" integer, "p_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_list_financial_audit_log"("p_limit" integer, "p_offset" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_list_financial_transactions"("p_limit" integer, "p_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_list_financial_transactions"("p_limit" integer, "p_offset" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_list_user_role_history"("p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_list_user_role_history"("p_limit" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_list_user_roles"("p_search" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_list_user_roles"("p_search" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_record_membership_payment"("p_member_id" "uuid", "p_amount" numeric, "p_period_start" "date", "p_period_end" "date", "p_payment_method" "text", "p_reference_number" "text", "p_transaction_date" "date", "p_description" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_record_membership_payment"("p_member_id" "uuid", "p_amount" numeric, "p_period_start" "date", "p_period_end" "date", "p_payment_method" "text", "p_reference_number" "text", "p_transaction_date" "date", "p_description" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_review_drop_suggestion"("p_suggestion_id" "uuid", "p_status" "text", "p_admin_note" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_review_drop_suggestion"("p_suggestion_id" "uuid", "p_status" "text", "p_admin_note" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_revoke_role"("p_user_id" "uuid", "p_role_name" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_revoke_role"("p_user_id" "uuid", "p_role_name" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_save_donation_campaign"("p_campaign_id" "uuid", "p_title_fr" "text", "p_title_en" "text", "p_title_ar" "text", "p_description_fr" "text", "p_description_en" "text", "p_description_ar" "text", "p_target_amount" numeric, "p_starts_at" "date", "p_ends_at" "date", "p_status" "text", "p_cover_image_url" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_save_donation_campaign"("p_campaign_id" "uuid", "p_title_fr" "text", "p_title_en" "text", "p_title_ar" "text", "p_description_fr" "text", "p_description_en" "text", "p_description_ar" "text", "p_target_amount" numeric, "p_starts_at" "date", "p_ends_at" "date", "p_status" "text", "p_cover_image_url" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_search_members"("p_search" "text", "p_status" "text", "p_limit" integer, "p_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_search_members"("p_search" "text", "p_status" "text", "p_limit" integer, "p_offset" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_set_donation_campaign"("p_transaction_id" "uuid", "p_campaign_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_set_donation_campaign"("p_transaction_id" "uuid", "p_campaign_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_set_drop_campaign_status"("p_campaign_id" "uuid", "p_status" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_set_drop_campaign_status"("p_campaign_id" "uuid", "p_status" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_set_event_attendance"("p_registration_id" "uuid", "p_attendance_status" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_set_event_attendance"("p_registration_id" "uuid", "p_attendance_status" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_update_donation"("p_transaction_id" "uuid", "p_verification_status" "text", "p_donor_type" "text", "p_recognition_type" "text", "p_public_name" "text", "p_campaign_label" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_update_donation"("p_transaction_id" "uuid", "p_verification_status" "text", "p_donor_type" "text", "p_recognition_type" "text", "p_public_name" "text", "p_campaign_label" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_update_drop_campaign"("p_campaign_id" "uuid", "p_title_fr" "text", "p_title_en" "text", "p_description_fr" "text", "p_description_en" "text", "p_image_url" "text", "p_price_tnd" numeric, "p_interest_target" integer, "p_paid_order_target" integer, "p_member_priority_hours" integer, "p_preorder_deadline" timestamp with time zone) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_update_drop_campaign"("p_campaign_id" "uuid", "p_title_fr" "text", "p_title_en" "text", "p_description_fr" "text", "p_description_en" "text", "p_image_url" "text", "p_price_tnd" numeric, "p_interest_target" integer, "p_paid_order_target" integer, "p_member_priority_hours" integer, "p_preorder_deadline" timestamp with time zone) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_update_drop_fulfillment"("p_preorder_id" "uuid", "p_status" "text", "p_note" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_update_drop_fulfillment"("p_preorder_id" "uuid", "p_status" "text", "p_note" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_update_event_registration_status"("p_registration_id" "uuid", "p_status" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_update_event_registration_status"("p_registration_id" "uuid", "p_status" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_update_member_notes"("p_member_id" "uuid", "p_notes" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_update_member_notes"("p_member_id" "uuid", "p_notes" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_update_member_status"("p_member_id" "uuid", "p_new_status" "text", "p_note" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_update_member_status"("p_member_id" "uuid", "p_new_status" "text", "p_note" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_verify_donation"("p_donation_id" "uuid", "p_status" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_verify_donation"("p_donation_id" "uuid", "p_status" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."admin_verify_drop_payment"("p_preorder_id" "uuid", "p_paid" boolean, "p_payment_reference" "text", "p_payment_note" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."admin_verify_drop_payment"("p_preorder_id" "uuid", "p_paid" boolean, "p_payment_reference" "text", "p_payment_note" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."approve_application"("p_application_id" "uuid", "p_reviewer_notes" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."approve_application"("p_application_id" "uuid", "p_reviewer_notes" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."audit_financial_transaction"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."can_access_project"("p_project_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."can_access_project"("p_project_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."can_access_task"("p_task_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."can_access_task"("p_task_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."can_manage_finance"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."can_manage_finance"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."cancel_interview"("p_interview_id" "uuid", "p_reason" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."cancel_interview"("p_interview_id" "uuid", "p_reason" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."check_application_rate_limit"("p_ip_hash" "text", "p_max_requests" integer, "p_window_minutes" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."check_application_rate_limit"("p_ip_hash" "text", "p_max_requests" integer, "p_window_minutes" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_department"("p_name_fr" "text", "p_name_en" "text", "p_slug" "text", "p_description_fr" "text", "p_description_en" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_department"("p_name_fr" "text", "p_name_en" "text", "p_slug" "text", "p_description_fr" "text", "p_description_en" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."create_recruitment_campaign"("p_name_fr" "text", "p_name_en" "text", "p_description_fr" "text", "p_description_en" "text", "p_start_date" "date", "p_end_date" "date") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_recruitment_campaign"("p_name_fr" "text", "p_name_en" "text", "p_description_fr" "text", "p_description_en" "text", "p_start_date" "date", "p_end_date" "date") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."delete_recruitment_campaign"("p_campaign_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."delete_recruitment_campaign"("p_campaign_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."enforce_registration_self_update"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."expire_memberships"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."generate_membership_number"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."get_ctgc_admin_dashboard"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_ctgc_admin_dashboard"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_departments_admin"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_departments_admin"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_drop_order_tracking"("p_tracking_token" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_drop_order_tracking"("p_tracking_token" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_drop_order_tracking"("p_tracking_token" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_event_dashboard"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_event_dashboard"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_event_registrations"("p_event_id" "uuid", "p_search" "text", "p_status" "text", "p_limit" integer, "p_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_event_registrations"("p_event_id" "uuid", "p_search" "text", "p_status" "text", "p_limit" integer, "p_offset" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_membership_dashboard"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_membership_dashboard"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_monthly_donor_rankings"("p_year" integer, "p_month" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_monthly_donor_rankings"("p_year" integer, "p_month" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_monthly_donor_rankings"("p_year" integer, "p_month" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_public_donation_campaigns"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_public_donation_campaigns"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_public_donation_campaigns"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_public_donor_leaderboard"("p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_public_donor_leaderboard"("p_limit" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_public_donor_leaderboard"("p_limit" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_public_drop_campaigns"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_public_drop_campaigns"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_public_drop_campaigns"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_public_event_registration_stats"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_public_event_registration_stats"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_public_event_registration_stats"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_recruitment_application_details"("p_application_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_recruitment_application_details"("p_application_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."get_recruitment_campaign_dashboard"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_recruitment_campaign_dashboard"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."handle_new_user"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."has_role"("p_role_name" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."has_role"("p_role_name" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."is_active_member"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_active_member"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."is_admin"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_admin"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."is_department_head_of"("p_department_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_department_head_of"("p_department_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."is_event_admin"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_event_admin"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_event_admin"() TO "anon";



GRANT ALL ON FUNCTION "public"."is_registration_open"("p_event_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_registration_open"("p_event_id" "uuid") TO "anon";



REVOKE ALL ON FUNCTION "public"."issue_event_certificate"("p_registration_id" "uuid", "p_certificate_type" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."issue_event_certificate"("p_registration_id" "uuid", "p_certificate_type" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."link_application_to_verified_account"("p_application_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."link_application_to_verified_account"("p_application_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."log_interview_history"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."log_membership_history"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."log_recruitment_campaign_deletion"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."log_recruitment_campaign_history"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."mark_event_attendance"("p_registration_id" "uuid", "p_attendance_status" "text", "p_notes" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."mark_event_attendance"("p_registration_id" "uuid", "p_attendance_status" "text", "p_notes" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."notify_admins_new_application"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."notify_applicant_on_application_decision"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."notify_membership_activation"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."notify_membership_payment"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."notify_membership_renewal"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."public_get_donation_summary"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."public_get_donation_summary"() TO "anon";
GRANT ALL ON FUNCTION "public"."public_get_donation_summary"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."public_list_donation_campaigns"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."public_list_donation_campaigns"() TO "anon";
GRANT ALL ON FUNCTION "public"."public_list_donation_campaigns"() TO "authenticated";



REVOKE ALL ON FUNCTION "public"."record_application_history"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."record_task_history"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."renew_membership"("p_member_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."renew_membership"("p_member_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."revoke_event_certificate"("p_certificate_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."revoke_event_certificate"("p_certificate_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."schedule_interview"("p_application_id" "uuid", "p_scheduled_at" timestamp with time zone, "p_location" "text", "p_meeting_url" "text", "p_interviewer_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."schedule_interview"("p_application_id" "uuid", "p_scheduled_at" timestamp with time zone, "p_location" "text", "p_meeting_url" "text", "p_interviewer_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."search_members"("p_search" "text", "p_status" "text", "p_expiring_within_days" integer, "p_limit" integer, "p_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."search_members"("p_search" "text", "p_status" "text", "p_expiring_within_days" integer, "p_limit" integer, "p_offset" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."search_recruitment_applications"("p_search" "text", "p_status" "text", "p_campaign_id" "uuid", "p_department_id" "uuid", "p_limit" integer, "p_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."search_recruitment_applications"("p_search" "text", "p_status" "text", "p_campaign_id" "uuid", "p_department_id" "uuid", "p_limit" integer, "p_offset" integer) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."set_department_status"("p_department_id" "uuid", "p_is_active" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."set_department_status"("p_department_id" "uuid", "p_is_active" boolean) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."set_financial_updated_at"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."set_membership_dates"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."set_recruitment_campaign_status"("p_campaign_id" "uuid", "p_new_status" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."set_recruitment_campaign_status"("p_campaign_id" "uuid", "p_new_status" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."submit_donation"("p_campaign_id" "uuid", "p_donor_name" "text", "p_donor_email" "text", "p_donor_type" "text", "p_amount" numeric, "p_payment_method" "text", "p_is_anonymous" boolean, "p_hide_amount" boolean, "p_donor_message" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."submit_donation"("p_campaign_id" "uuid", "p_donor_name" "text", "p_donor_email" "text", "p_donor_type" "text", "p_amount" numeric, "p_payment_method" "text", "p_is_anonymous" boolean, "p_hide_amount" boolean, "p_donor_message" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."submit_donation"("p_campaign_id" "uuid", "p_donor_name" "text", "p_donor_email" "text", "p_donor_type" "text", "p_amount" numeric, "p_payment_method" "text", "p_is_anonymous" boolean, "p_hide_amount" boolean, "p_donor_message" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."submit_drop_interest"("p_campaign_id" "uuid", "p_full_name" "text", "p_email" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."submit_drop_interest"("p_campaign_id" "uuid", "p_full_name" "text", "p_email" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."submit_drop_interest"("p_campaign_id" "uuid", "p_full_name" "text", "p_email" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."submit_drop_preorder"("p_campaign_id" "uuid", "p_full_name" "text", "p_email" "text", "p_quantity" integer, "p_payment_method" "text", "p_payment_reference" "text", "p_payment_note" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."submit_drop_preorder"("p_campaign_id" "uuid", "p_full_name" "text", "p_email" "text", "p_quantity" integer, "p_payment_method" "text", "p_payment_reference" "text", "p_payment_note" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."submit_drop_preorder"("p_campaign_id" "uuid", "p_full_name" "text", "p_email" "text", "p_quantity" integer, "p_payment_method" "text", "p_payment_reference" "text", "p_payment_note" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."submit_drop_suggestion"("p_title" "text", "p_description" "text", "p_suggested_by" "text", "p_email" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."submit_drop_suggestion"("p_title" "text", "p_description" "text", "p_suggested_by" "text", "p_email" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."submit_drop_suggestion"("p_title" "text", "p_description" "text", "p_suggested_by" "text", "p_email" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."submit_event_registration"("p_event_id" "uuid", "p_full_name" "text", "p_email" "text", "p_phone" "text", "p_institution" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."submit_event_registration"("p_event_id" "uuid", "p_full_name" "text", "p_email" "text", "p_phone" "text", "p_institution" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."submit_event_registration"("p_event_id" "uuid", "p_full_name" "text", "p_email" "text", "p_phone" "text", "p_institution" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."submit_event_registration"("p_event_id" "uuid", "p_full_name" "text", "p_email" "text", "p_phone" "text", "p_institution" "text", "p_notes" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."submit_event_registration"("p_event_id" "uuid", "p_full_name" "text", "p_email" "text", "p_phone" "text", "p_institution" "text", "p_notes" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."submit_event_registration"("p_event_id" "uuid", "p_full_name" "text", "p_email" "text", "p_phone" "text", "p_institution" "text", "p_notes" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."update_application_status"("p_application_id" "uuid", "p_new_status" "text", "p_reviewer_notes" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_application_status"("p_application_id" "uuid", "p_new_status" "text", "p_reviewer_notes" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."update_department"("p_department_id" "uuid", "p_name_fr" "text", "p_name_en" "text", "p_slug" "text", "p_description_fr" "text", "p_description_en" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_department"("p_department_id" "uuid", "p_name_fr" "text", "p_name_en" "text", "p_slug" "text", "p_description_fr" "text", "p_description_en" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."update_interview"("p_interview_id" "uuid", "p_scheduled_at" timestamp with time zone, "p_location" "text", "p_meeting_url" "text", "p_interviewer_id" "uuid", "p_status" "text", "p_result" "text", "p_feedback" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_interview"("p_interview_id" "uuid", "p_scheduled_at" timestamp with time zone, "p_location" "text", "p_meeting_url" "text", "p_interviewer_id" "uuid", "p_status" "text", "p_result" "text", "p_feedback" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."update_interview_updated_at"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."update_recruitment_campaign"("p_campaign_id" "uuid", "p_name_fr" "text", "p_name_en" "text", "p_description_fr" "text", "p_description_en" "text", "p_start_date" "date", "p_end_date" "date") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_recruitment_campaign"("p_campaign_id" "uuid", "p_name_fr" "text", "p_name_en" "text", "p_description_fr" "text", "p_description_en" "text", "p_start_date" "date", "p_end_date" "date") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."update_recruitment_campaign_updated_at"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "public"."update_updated_at"() FROM PUBLIC;



GRANT ALL ON FUNCTION "public"."verify_certificate"("p_verification_code" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."verify_certificate"("p_verification_code" "uuid") TO "authenticated";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_categories" TO "anon";
GRANT ALL ON TABLE "public"."academy_categories" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_categories" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_certificates" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_certificates" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_certificates" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_courses" TO "anon";
GRANT ALL ON TABLE "public"."academy_courses" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_courses" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_enrollments" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_enrollments" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_enrollments" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_lesson_progress" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_lesson_progress" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_lesson_progress" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_lessons" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_lessons" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_lessons" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_resources" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_resources" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."academy_resources" TO "service_role";



GRANT MAINTAIN ON TABLE "public"."application_history" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."application_history" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."application_history" TO "service_role";



GRANT ALL ON TABLE "public"."application_submission_limits" TO "service_role";



GRANT INSERT,MAINTAIN ON TABLE "public"."applications" TO "anon";
GRANT SELECT,INSERT,MAINTAIN,UPDATE ON TABLE "public"."applications" TO "authenticated";
GRANT INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."applications" TO "service_role";



GRANT SELECT,MAINTAIN ON TABLE "public"."departments" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."departments" TO "authenticated";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."departments" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."donation_campaigns" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."donation_recognition_settings" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."donation_recognition_settings" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."donation_recognition_settings" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."donations" TO "anon";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."donations" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."donations" TO "service_role";



GRANT MAINTAIN ON TABLE "public"."event_attendance" TO "anon";
GRANT MAINTAIN ON TABLE "public"."event_attendance" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."event_attendance" TO "service_role";



GRANT SELECT,MAINTAIN ON TABLE "public"."event_categories" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."event_categories" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."event_categories" TO "service_role";



GRANT MAINTAIN ON TABLE "public"."event_certificates" TO "anon";
GRANT MAINTAIN ON TABLE "public"."event_certificates" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."event_certificates" TO "service_role";



GRANT MAINTAIN ON TABLE "public"."event_registrations" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."event_registrations" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."event_registrations" TO "service_role";



GRANT SELECT,MAINTAIN ON TABLE "public"."events" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."events" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."events" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."financial_audit_log" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."financial_categories" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."financial_transactions" TO "service_role";



GRANT MAINTAIN ON TABLE "public"."interview_history" TO "anon";
GRANT MAINTAIN ON TABLE "public"."interview_history" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."interview_history" TO "service_role";



GRANT MAINTAIN ON TABLE "public"."interviews" TO "anon";
GRANT MAINTAIN ON TABLE "public"."interviews" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."interviews" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."media_items" TO "anon";
GRANT ALL ON TABLE "public"."media_items" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."media_items" TO "service_role";



GRANT SELECT("id") ON TABLE "public"."media_items" TO "anon";



GRANT SELECT("title_fr") ON TABLE "public"."media_items" TO "anon";



GRANT SELECT("title_en") ON TABLE "public"."media_items" TO "anon";



GRANT SELECT("description_fr") ON TABLE "public"."media_items" TO "anon";



GRANT SELECT("description_en") ON TABLE "public"."media_items" TO "anon";



GRANT SELECT("media_type") ON TABLE "public"."media_items" TO "anon";



GRANT SELECT("storage_path") ON TABLE "public"."media_items" TO "anon";



GRANT SELECT("created_at") ON TABLE "public"."media_items" TO "anon";



GRANT SELECT("is_featured") ON TABLE "public"."media_items" TO "anon";



GRANT SELECT("category") ON TABLE "public"."media_items" TO "anon";



GRANT MAINTAIN ON TABLE "public"."members" TO "anon";
GRANT SELECT,INSERT,MAINTAIN ON TABLE "public"."members" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."members" TO "service_role";



GRANT MAINTAIN ON TABLE "public"."membership_history" TO "anon";
GRANT MAINTAIN ON TABLE "public"."membership_history" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_history" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."membership_number_counters" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."newsletter_subscribers" TO "service_role";
GRANT INSERT ON TABLE "public"."newsletter_subscribers" TO "anon";
GRANT INSERT ON TABLE "public"."newsletter_subscribers" TO "authenticated";



GRANT ALL ON TABLE "public"."notifications" TO "service_role";
GRANT SELECT ON TABLE "public"."notifications" TO "authenticated";



GRANT UPDATE("is_read") ON TABLE "public"."notifications" TO "authenticated";



GRANT MAINTAIN ON TABLE "public"."positions" TO "anon";
GRANT MAINTAIN ON TABLE "public"."positions" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."positions" TO "service_role";



GRANT MAINTAIN ON TABLE "public"."profiles" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."profiles" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."profiles" TO "service_role";



GRANT UPDATE("full_name") ON TABLE "public"."profiles" TO "authenticated";



GRANT UPDATE("phone") ON TABLE "public"."profiles" TO "authenticated";



GRANT UPDATE("updated_at") ON TABLE "public"."profiles" TO "authenticated";



GRANT MAINTAIN ON TABLE "public"."project_members" TO "anon";
GRANT MAINTAIN ON TABLE "public"."project_members" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."project_members" TO "service_role";



GRANT MAINTAIN ON TABLE "public"."projects" TO "anon";
GRANT MAINTAIN ON TABLE "public"."projects" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."projects" TO "service_role";



GRANT MAINTAIN ON TABLE "public"."recruitment_campaign_history" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."recruitment_campaign_history" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."recruitment_campaign_history" TO "service_role";



GRANT SELECT,MAINTAIN ON TABLE "public"."recruitment_campaigns" TO "anon";
GRANT SELECT,INSERT,DELETE,MAINTAIN,UPDATE ON TABLE "public"."recruitment_campaigns" TO "authenticated";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."recruitment_campaigns" TO "service_role";



GRANT MAINTAIN ON TABLE "public"."roles" TO "anon";
GRANT MAINTAIN ON TABLE "public"."roles" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."roles" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."store_campaigns" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."store_preorder_fulfillment_history" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."store_preorders" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."store_products" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."store_suggestions" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."store_wishlists" TO "service_role";



GRANT MAINTAIN ON TABLE "public"."task_comments" TO "anon";
GRANT MAINTAIN ON TABLE "public"."task_comments" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."task_comments" TO "service_role";



GRANT MAINTAIN ON TABLE "public"."task_history" TO "anon";
GRANT MAINTAIN ON TABLE "public"."task_history" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."task_history" TO "service_role";



GRANT MAINTAIN ON TABLE "public"."tasks" TO "anon";
GRANT MAINTAIN ON TABLE "public"."tasks" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."tasks" TO "service_role";



GRANT MAINTAIN ON TABLE "public"."team_assignments" TO "anon";
GRANT MAINTAIN ON TABLE "public"."team_assignments" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."team_assignments" TO "service_role";



GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."user_role_history" TO "service_role";



GRANT MAINTAIN ON TABLE "public"."user_roles" TO "anon";
GRANT MAINTAIN ON TABLE "public"."user_roles" TO "authenticated";
GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."user_roles" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLES TO "service_role";







