-- CommonGround PostgreSQL Migration 0004
-- Private Supabase Storage Buckets & Organization-Scoped Storage Policies

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', false, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('organization-logos', 'organization-logos', false, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('organization-files', 'organization-files', false, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 1. Avatars: scoped to <user_id>/<filename>, readable by anyone sharing an active org with the user
CREATE POLICY "Users can upload their own avatar"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can update or delete their own avatar"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Authenticated users can read avatars in shared organizations"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR EXISTS (
        SELECT 1
        FROM public.organization_members m1
        JOIN public.organization_members m2 ON m1.organization_id = m2.organization_id
        WHERE m1.user_id = auth.uid()
          AND m1.status = 'active'
          AND m2.user_id::text = (storage.foldername(name))[1]
      )
    )
  );

-- 2. Organization Logos: scoped to <org_id>/<filename>, writable by owner/admin, readable by active org members
CREATE POLICY "Active org members can read organization logo"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'organization-logos'
    AND public.is_org_member(((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "Owners and admins can upload organization logo"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'organization-logos'
    AND public.has_org_role(((storage.foldername(name))[1])::uuid, ARRAY['owner', 'admin'])
  );

CREATE POLICY "Owners and admins can delete organization logo"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'organization-logos'
    AND public.has_org_role(((storage.foldername(name))[1])::uuid, ARRAY['owner', 'admin'])
  );

-- 3. Organization Files (issue/task/announcement attachments): scoped to <org_id>/<entity_type>/<filename>
CREATE POLICY "Active org members can read organization files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'organization-files'
    AND public.is_org_member(((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "Active org members can upload organization files"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'organization-files'
    AND public.is_org_member(((storage.foldername(name))[1])::uuid)
    AND public.is_org_active(((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "Uploaders or managers+ can delete organization files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'organization-files'
    AND (
      owner = auth.uid()
      OR public.has_org_role(((storage.foldername(name))[1])::uuid, ARRAY['owner', 'admin', 'manager'])
    )
  );
