-- ============================================================================
-- CTGC RLS + permission alignment migration
-- Safe to re-run: all policies dropped before recreation, functions use
-- CREATE OR REPLACE, trigger is dropped before recreation.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Helper: current_member_id()
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION "public"."current_member_id"()
RETURNS "uuid"
LANGUAGE "sql" STABLE SECURITY DEFINER
SET "search_path" TO ''
AS $$
  SELECT m."id"
  FROM "public"."members" m
  WHERE m."user_id" = auth.uid()
  LIMIT 1;
$$;

ALTER FUNCTION "public"."current_member_id"() OWNER TO "postgres";
REVOKE ALL ON FUNCTION "public"."current_member_id"() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION "public"."current_member_id"() TO "authenticated";

-- ----------------------------------------------------------------------------
-- 2. Member payment history
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "members_read_own_transactions"
  ON "public"."financial_transactions";

CREATE POLICY "members_read_own_transactions"
ON "public"."financial_transactions"
FOR SELECT
TO "authenticated"
USING (
  "member_id" = "public"."current_member_id"()
);

-- ----------------------------------------------------------------------------
-- 3. Finance role read access
--   Treasurer (via can_manage_finance) needs to see all transactions.
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "finance_managers_read_transactions"
  ON "public"."financial_transactions";

CREATE POLICY "finance_managers_read_transactions"
ON "public"."financial_transactions"
FOR SELECT
TO "authenticated"
USING ("public"."can_manage_finance"());

-- ----------------------------------------------------------------------------
-- 4. Tasks: members read + update own
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "members_read_assigned_tasks"
  ON "public"."tasks";

CREATE POLICY "members_read_assigned_tasks"
ON "public"."tasks"
FOR SELECT
TO "authenticated"
USING ("assigned_to" = "public"."current_member_id"());

DROP POLICY IF EXISTS "members_update_assigned_tasks"
  ON "public"."tasks";

CREATE POLICY "members_update_assigned_tasks"
ON "public"."tasks"
FOR UPDATE
TO "authenticated"
USING ("assigned_to" = "public"."current_member_id"())
WITH CHECK ("assigned_to" = "public"."current_member_id"());

-- ----------------------------------------------------------------------------
-- 5. Projects + project_members: members read own
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "members_read_own_projects"
  ON "public"."projects";

CREATE POLICY "members_read_own_projects"
ON "public"."projects"
FOR SELECT
TO "authenticated"
USING (
  "id" IN (
    SELECT pm."project_id"
    FROM "public"."project_members" pm
    WHERE pm."member_id" = "public"."current_member_id"()
  )
);

DROP POLICY IF EXISTS "members_read_own_project_membership"
  ON "public"."project_members";

CREATE POLICY "members_read_own_project_membership"
ON "public"."project_members"
FOR SELECT
TO "authenticated"
USING ("member_id" = "public"."current_member_id"());

-- ----------------------------------------------------------------------------
-- 6. Task status hard-enforcement trigger
--   Non-admin members may only change status, completed_at, updated_at.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION "public"."enforce_member_task_update"()
RETURNS "trigger"
LANGUAGE "plpgsql" SECURITY DEFINER
SET "search_path" TO ''
AS $$
BEGIN
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW."project_id"   IS DISTINCT FROM OLD."project_id"
     OR NEW."assigned_to" IS DISTINCT FROM OLD."assigned_to"
     OR NEW."created_by"  IS DISTINCT FROM OLD."created_by"
     OR NEW."title"       IS DISTINCT FROM OLD."title"
     OR NEW."description" IS DISTINCT FROM OLD."description"
     OR NEW."priority"    IS DISTINCT FROM OLD."priority"
     OR NEW."due_date"    IS DISTINCT FROM OLD."due_date"
  THEN
    RAISE EXCEPTION
      'Members may only change the status of their assigned tasks';
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION "public"."enforce_member_task_update"() OWNER TO "postgres";

DROP TRIGGER IF EXISTS "trg_enforce_member_task_update" ON "public"."tasks";

CREATE TRIGGER "trg_enforce_member_task_update"
BEFORE UPDATE ON "public"."tasks"
FOR EACH ROW
EXECUTE FUNCTION "public"."enforce_member_task_update"();

-- ----------------------------------------------------------------------------
-- 7. Finance read RPCs: widen guard to allow treasurer
--   Complete function replacements (exact bodies, only guard changed).
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION "public"."admin_get_financial_dashboard"()
RETURNS "jsonb"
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
  IF auth.uid() IS NULL
     OR NOT (public.is_admin() OR public.can_manage_finance()) THEN
    RAISE EXCEPTION 'Administrator or finance manager access required';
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

CREATE OR REPLACE FUNCTION "public"."admin_list_financial_transactions"(
  "p_limit" integer DEFAULT 20,
  "p_offset" integer DEFAULT 0
)
RETURNS "jsonb"
LANGUAGE "plpgsql" SECURITY DEFINER
SET "search_path" TO ''
AS $$
DECLARE
  v_transactions jsonb;
  v_total bigint;
BEGIN
  IF auth.uid() IS NULL
     OR NOT (public.is_admin() OR public.can_manage_finance()) THEN
    RAISE EXCEPTION 'Administrator or finance manager access required';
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

-- Re-grant execute (CREATE OR REPLACE preserves grants but belt-and-braces):
GRANT EXECUTE ON FUNCTION "public"."admin_get_financial_dashboard"()
  TO "authenticated";
GRANT EXECUTE ON FUNCTION "public"."admin_list_financial_transactions"(
  integer, integer
) TO "authenticated";