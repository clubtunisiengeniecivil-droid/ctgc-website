-- ============================================================================
-- Strategic Management tables
-- Matches the columns read by app/protected/strategy/page.tsx and children.
-- ============================================================================

CREATE TABLE IF NOT EXISTS "public"."strategic_plans" (
  "id"          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "title"       text NOT NULL,
  "description" text,
  "vision"      text,
  "mission"     text,
  "start_date"  date NOT NULL,
  "end_date"    date NOT NULL,
  "status"      text NOT NULL DEFAULT 'draft'
                CHECK (status IN ('draft','active','archived')),
  "created_by"  uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  "created_at"  timestamptz NOT NULL DEFAULT now(),
  "updated_at"  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "public"."strategic_objectives" (
  "id"          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "plan_id"     uuid REFERENCES public.strategic_plans(id) ON DELETE CASCADE,
  "title"       text NOT NULL,
  "description" text,
  "status"      text NOT NULL DEFAULT 'not_started'
                CHECK (status IN ('not_started','in_progress','at_risk',
                                  'blocked','completed','cancelled')),
  "priority"    text NOT NULL DEFAULT 'medium'
                CHECK (priority IN ('low','medium','high','critical')),
  "progress"    integer NOT NULL DEFAULT 0
                CHECK (progress BETWEEN 0 AND 100),
  "due_date"    date,
  "owner_id"    uuid REFERENCES public.members(id) ON DELETE SET NULL,
  "created_by"  uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  "created_at"  timestamptz NOT NULL DEFAULT now(),
  "updated_at"  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "public"."strategic_kpis" (
  "id"               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "objective_id"     uuid REFERENCES public.strategic_objectives(id)
                      ON DELETE CASCADE,
  "name"             text NOT NULL,
  "description"      text,
  "current_value"    numeric NOT NULL DEFAULT 0,
  "target_value"     numeric NOT NULL,
  "measurement_unit" text,
  "direction"        text NOT NULL DEFAULT 'increase'
                      CHECK (direction IN ('increase','decrease')),
  "status"           text NOT NULL DEFAULT 'on_track'
                      CHECK (status IN ('on_track','at_risk','behind',
                                        'achieved','pending')),
  "created_by"       uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  "created_at"       timestamptz NOT NULL DEFAULT now(),
  "updated_at"       timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "public"."strategic_reviews" (
  "id"             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "plan_id"        uuid REFERENCES public.strategic_plans(id)
                    ON DELETE CASCADE,
  "review_year"    integer NOT NULL,
  "review_quarter" integer NOT NULL CHECK (review_quarter BETWEEN 1 AND 4),
  "review_date"    date NOT NULL DEFAULT CURRENT_DATE,
  "overall_status" text NOT NULL DEFAULT 'on_track'
                    CHECK (overall_status IN ('on_track','at_risk','behind',
                                              'achieved','pending')),
  "progress"       integer CHECK (progress BETWEEN 0 AND 100),
  "summary"        text,
  "created_by"     uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  "created_at"     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plan_id, review_year, review_quarter)
);

CREATE TABLE IF NOT EXISTS "public"."strategic_review_actions" (
  "id"         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "review_id"  uuid REFERENCES public.strategic_reviews(id)
                ON DELETE CASCADE,
  "title"      text NOT NULL,
  "description" text,
  "status"     text NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','in_progress','completed',
                                  'cancelled','blocked')),
  "priority"   text NOT NULL DEFAULT 'medium'
                CHECK (priority IN ('low','medium','high','critical')),
  "due_date"   date,
  "owner_id"   uuid REFERENCES public.members(id) ON DELETE SET NULL,
  "created_by" uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

-- Indexes for the specific queries the page makes
CREATE INDEX IF NOT EXISTS idx_strategic_objectives_created_at
  ON public.strategic_objectives (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_strategic_kpis_updated_at
  ON public.strategic_kpis (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_strategic_reviews_date
  ON public.strategic_reviews (review_date DESC);
CREATE INDEX IF NOT EXISTS idx_strategic_review_actions_due
  ON public.strategic_review_actions (due_date ASC);

-- RLS
ALTER TABLE public.strategic_plans            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strategic_objectives       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strategic_kpis             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strategic_reviews          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strategic_review_actions   ENABLE ROW LEVEL SECURITY;

-- Admin-only (matches the page's is_admin() gate)
CREATE POLICY "admins_full_access"
  ON public.strategic_plans
  TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "admins_full_access"
  ON public.strategic_objectives
  TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "admins_full_access"
  ON public.strategic_kpis
  TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "admins_full_access"
  ON public.strategic_reviews
  TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "admins_full_access"
  ON public.strategic_review_actions
  TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Updated_at trigger (reusable)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_strategic_plans_updated_at
  BEFORE UPDATE ON public.strategic_plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_strategic_objectives_updated_at
  BEFORE UPDATE ON public.strategic_objectives
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_strategic_kpis_updated_at
  BEFORE UPDATE ON public.strategic_kpis
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_strategic_review_actions_updated_at
  BEFORE UPDATE ON public.strategic_review_actions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();