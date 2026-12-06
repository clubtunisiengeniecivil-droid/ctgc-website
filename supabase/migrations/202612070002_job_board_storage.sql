-- Job applicants upload their CV into application-cvs under job-applications/{uid}/
DROP POLICY IF EXISTS "job_applicants_upload_cv" ON storage.objects;
CREATE POLICY "job_applicants_upload_cv"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'application-cvs'
  AND (storage.foldername(name))[1] = 'job-applications'
  AND (storage.foldername(name))[2] = auth.uid()::text
);

-- Applicants can read their own uploaded CVs
DROP POLICY IF EXISTS "job_applicants_read_own_cv" ON storage.objects;
CREATE POLICY "job_applicants_read_own_cv"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'application-cvs'
  AND (storage.foldername(name))[1] = 'job-applications'
  AND (storage.foldername(name))[2] = auth.uid()::text
);