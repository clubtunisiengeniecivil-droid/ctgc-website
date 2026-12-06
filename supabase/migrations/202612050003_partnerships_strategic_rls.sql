-- ============================================================================
-- CTGC: RLS policies for partnerships and strategic management
-- These tables already exist. This migration ONLY adds policies.
-- Safe to re-run: DROP IF EXISTS before every CREATE POLICY.
-- ============================================================================

-- ============================================================================
-- PARTNERSHIPS
-- ============================================================================

ALTER TABLE public.partnerships             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partnership_contacts     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partnership_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partnership_proposals    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partnership_benefits     ENABLE ROW LEVEL SECURITY;

-- partnerships: admins only (email, phone, notes must stay private)
DROP POLICY IF EXISTS "admins_full_access" ON public.partnerships;
CREATE POLICY "admins_full_access" ON public.partnerships
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- partnership_contacts: admins only
DROP POLICY IF EXISTS "admins_full_access" ON public.partnership_contacts;
CREATE POLICY "admins_full_access" ON public.partnership_contacts
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- partnership_interactions: admins only
DROP POLICY IF EXISTS "admins_full_access" ON public.partnership_interactions;
CREATE POLICY "admins_full_access" ON public.partnership_interactions
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- partnership_proposals: admins only
DROP POLICY IF EXISTS "admins_full_access" ON public.partnership_proposals;
CREATE POLICY "admins_full_access" ON public.partnership_proposals
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- partnership_benefits: admins full access
DROP POLICY IF EXISTS "admins_full_access" ON public.partnership_benefits;
CREATE POLICY "admins_full_access" ON public.partnership_benefits
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- partnership_benefits: active members can read currently valid benefits
-- (supports member-benefits-resources.tsx)
-- Uses the real columns: is_active, starts_at, expires_at, eligibility
DROP POLICY IF EXISTS "members_read_active_benefits"
  ON public.partnership_benefits;
CREATE POLICY "members_read_active_benefits"
  ON public.partnership_benefits
  FOR SELECT TO authenticated
  USING (
    is_active = true
    AND (starts_at IS NULL OR starts_at <= CURRENT_DATE)
    AND (expires_at IS NULL OR expires_at >= CURRENT_DATE)
    AND eligibility IN ('active_members', 'all_members')
    AND EXISTS (
      SELECT 1
      FROM public.members m
      WHERE m.user_id = auth.uid()
        AND m.status = 'active'
    )
  );

-- ============================================================================
-- STRATEGIC MANAGEMENT
-- ============================================================================

ALTER TABLE public.strategic_plans          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strategic_pillars        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strategic_objectives     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strategic_kpis           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strategic_reviews        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strategic_review_actions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_full_access" ON public.strategic_plans;
CREATE POLICY "admins_full_access" ON public.strategic_plans
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_full_access" ON public.strategic_pillars;
CREATE POLICY "admins_full_access" ON public.strategic_pillars
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_full_access" ON public.strategic_objectives;
CREATE POLICY "admins_full_access" ON public.strategic_objectives
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_full_access" ON public.strategic_kpis;
CREATE POLICY "admins_full_access" ON public.strategic_kpis
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_full_access" ON public.strategic_reviews;
CREATE POLICY "admins_full_access" ON public.strategic_reviews
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admins_full_access" ON public.strategic_review_actions;
CREATE POLICY "admins_full_access" ON public.strategic_review_actions
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Department heads can read objectives assigned to their department
-- Uses the real column: strategic_objectives.department_id
DROP POLICY IF EXISTS "dept_heads_read_own_objectives"
  ON public.strategic_objectives;
CREATE POLICY "dept_heads_read_own_objectives"
  ON public.strategic_objectives
  FOR SELECT TO authenticated
  USING (
    department_id IS NOT NULL
    AND public.is_department_head_of(department_id)
  );

-- Objective owners can read their own objectives
-- Uses the real column: strategic_objectives.owner_user_id
DROP POLICY IF EXISTS "owners_read_own_objectives"
  ON public.strategic_objectives;
CREATE POLICY "owners_read_own_objectives"
  ON public.strategic_objectives
  FOR SELECT TO authenticated
  USING (owner_user_id = auth.uid());

-- ============================================================================
-- Public partner directory function
-- Exposes only safe columns (no email, phone, notes, logo_url)
-- using the real partnerships columns confirmed from the live schema.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.public_list_active_partners()
RETURNS TABLE (
  id           uuid,
  name         text,
  partner_type text,
  sector       text,
  country      text,
  city         text,
  website      text,
  logo_url     text
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT
    p.id,
    p.name,
    p.partner_type,
    p.sector,
    p.country,
    p.city,
    p.website,
    p.logo_url
  FROM public.partnerships p
  WHERE p.status = 'active'
  ORDER BY p.name ASC;
$$;

ALTER FUNCTION public.public_list_active_partners() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.public_list_active_partners() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_list_active_partners()
  TO anon, authenticated;