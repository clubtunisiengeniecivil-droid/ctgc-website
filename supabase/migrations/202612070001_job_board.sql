-- ============================================================================
-- CTGC Internship and Job Board
-- Public listings, free-account applications, admin moderation.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.job_listings (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title            text NOT NULL,
  company_name     text NOT NULL,
  company_logo_url text,
  listing_type     text NOT NULL DEFAULT 'internship'
                   CHECK (listing_type IN ('internship','pfe','full_time','part_time','freelance')),
  location_city    text,
  location_country text NOT NULL DEFAULT 'Tunisia',
  is_remote        boolean NOT NULL DEFAULT false,
  description      text NOT NULL,
  requirements     text,
  specialization   text,
  study_level      text,
  duration_months  integer,
  is_paid          boolean NOT NULL DEFAULT true,
  salary_range     text,
  application_url  text,
  application_email text,
  contact_name     text,
  status           text NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending','published','closed','rejected')),
  posted_by_partner_id uuid REFERENCES public.partnerships(id) ON DELETE SET NULL,
  posted_by_user_id    uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_by      uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  published_at     timestamptz,
  expires_at       date,
  view_count       integer NOT NULL DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_job_listings_status_published
  ON public.job_listings (status, published_at DESC)
  WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_job_listings_type
  ON public.job_listings (listing_type) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_job_listings_expires
  ON public.job_listings (expires_at) WHERE status = 'published';

CREATE TABLE IF NOT EXISTS public.job_applications (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id      uuid NOT NULL REFERENCES public.job_listings(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name       text NOT NULL,
  email           text NOT NULL,
  phone           text,
  cv_path         text NOT NULL,
  cover_note      text,
  status          text NOT NULL DEFAULT 'submitted'
                  CHECK (status IN ('submitted','viewed','shortlisted','rejected','withdrawn')),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (listing_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_job_applications_listing
  ON public.job_applications (listing_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_user
  ON public.job_applications (user_id);

CREATE TABLE IF NOT EXISTS public.job_alerts (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  specialization  text,
  listing_type    text,
  is_active       boolean NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, specialization, listing_type)
);

-- Triggers
DROP TRIGGER IF EXISTS trg_job_listings_updated_at ON public.job_listings;
CREATE TRIGGER trg_job_listings_updated_at
  BEFORE UPDATE ON public.job_listings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_job_applications_updated_at ON public.job_applications;
CREATE TRIGGER trg_job_applications_updated_at
  BEFORE UPDATE ON public.job_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- RLS
ALTER TABLE public.job_listings     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_alerts       ENABLE ROW LEVEL SECURITY;

-- Public can read published, non-expired listings (no login required)
DROP POLICY IF EXISTS "public_read_published_listings" ON public.job_listings;
CREATE POLICY "public_read_published_listings"
  ON public.job_listings
  FOR SELECT TO anon, authenticated
  USING (
    status = 'published'
    AND (expires_at IS NULL OR expires_at >= CURRENT_DATE)
  );

-- Admins manage everything
DROP POLICY IF EXISTS "admins_full_access_listings" ON public.job_listings;
CREATE POLICY "admins_full_access_listings"
  ON public.job_listings
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Any authenticated user can submit a listing (goes in as 'pending')
DROP POLICY IF EXISTS "users_submit_listings" ON public.job_listings;
CREATE POLICY "users_submit_listings"
  ON public.job_listings
  FOR INSERT TO authenticated
  WITH CHECK (
    posted_by_user_id = auth.uid()
    AND status = 'pending'
  );

-- Applications: applicant reads/writes their own, admins read all
DROP POLICY IF EXISTS "users_manage_own_applications" ON public.job_applications;
CREATE POLICY "users_manage_own_applications"
  ON public.job_applications
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "admins_read_applications" ON public.job_applications;
CREATE POLICY "admins_read_applications"
  ON public.job_applications
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "admins_update_applications" ON public.job_applications;
CREATE POLICY "admins_update_applications"
  ON public.job_applications
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Alerts: users manage their own only
DROP POLICY IF EXISTS "users_manage_own_alerts" ON public.job_alerts;
CREATE POLICY "users_manage_own_alerts"
  ON public.job_alerts
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Increment view count without exposing write access to the whole row
CREATE OR REPLACE FUNCTION public.increment_job_view(p_listing_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO ''
AS $$
BEGIN
  UPDATE public.job_listings
  SET view_count = view_count + 1
  WHERE id = p_listing_id AND status = 'published';
END;
$$;

ALTER FUNCTION public.increment_job_view(uuid) OWNER TO postgres;
GRANT EXECUTE ON FUNCTION public.increment_job_view(uuid) TO anon, authenticated;

-- Admin publish/reject actions as RPCs (keeps status transitions controlled)
CREATE OR REPLACE FUNCTION public.admin_set_listing_status(
  p_listing_id uuid,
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

  IF p_status NOT IN ('pending','published','closed','rejected') THEN
    RAISE EXCEPTION 'Invalid status';
  END IF;

  UPDATE public.job_listings
  SET
    status = p_status,
    published_at = CASE WHEN p_status = 'published' THEN now() ELSE published_at END,
    reviewed_by = auth.uid()
  WHERE id = p_listing_id;
END;
$$;

ALTER FUNCTION public.admin_set_listing_status(uuid, text) OWNER TO postgres;
GRANT EXECUTE ON FUNCTION public.admin_set_listing_status(uuid, text) TO authenticated;