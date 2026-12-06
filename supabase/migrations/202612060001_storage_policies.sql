-- ============================================================================
-- CTGC storage policies
-- Buckets already exist. These add object-level access rules.
-- The Edge Function uses the service role and bypasses all of this.
-- ============================================================================

-- ---- application-cvs: admins read, nobody else touches it ----------------

DROP POLICY IF EXISTS "application_cvs_admin_read" ON storage.objects;
CREATE POLICY "application_cvs_admin_read"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'application-cvs' AND public.is_admin());

DROP POLICY IF EXISTS "application_cvs_admin_delete" ON storage.objects;
CREATE POLICY "application_cvs_admin_delete"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'application-cvs' AND public.is_admin());

-- ---- ctgc-media: members upload into their own folder ---------------------
-- media-workspace.tsx uploads to `${uid}/${uuid}.${ext}`, so the first path
-- segment must equal the user's id.

DROP POLICY IF EXISTS "ctgc_media_member_insert" ON storage.objects;
CREATE POLICY "ctgc_media_member_insert"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'ctgc-media'
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.members m
      WHERE m.user_id = auth.uid() AND m.status = 'active'
    )
  )
);

-- Any signed-in user may read media objects. The media_items table decides
-- what is actually listed publicly, and signed URLs expire in one hour.
DROP POLICY IF EXISTS "ctgc_media_authenticated_read" ON storage.objects;
CREATE POLICY "ctgc_media_authenticated_read"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'ctgc-media');

-- Uploader may delete their own file; admins may delete any.
DROP POLICY IF EXISTS "ctgc_media_delete" ON storage.objects;
CREATE POLICY "ctgc_media_delete"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'ctgc-media'
  AND (
    public.is_admin()
    OR (storage.foldername(name))[1] = auth.uid()::text
  )
);