-- ============================================================================
-- CommonGround — 02: Private Storage Buckets & Organization-Scoped Policies
-- ============================================================================
-- Prerequisites: Run 01_complete_database_setup.sql first (depends on
--   public.is_org_member, public.has_org_role, public.is_org_active).
--
-- Creates 3 private buckets (`public = false`, served via short-lived signed URLs):
--   1. avatars             (2 MB max, JPEG / PNG / WebP)
--   2. organization-logos  (2 MB max, JPEG / PNG / WebP)
--   3. organization-files  (10 MB max, JPEG / PNG / WebP / PDF)
--
-- Path conventions enforced by frontend (`src/lib/api.ts`) & RLS:
--   - avatars:            <user_id>/<timestamp>-<filename>
--   - organization-logos: <org_id>/<timestamp>-<filename>
--   - organization-files: <org_id>/<entity_type>/<entity_id>/<timestamp>-<filename>
-- ============================================================================

BEGIN;

-- 1. Provision or update the 3 private buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'avatars',
    'avatars',
    false,
    2097152,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'organization-logos',
    'organization-logos',
    false,
    2097152,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'organization-files',
    'organization-files',
    false,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ============================================================================
-- 2. Storage RLS Policies: avatars
--    Scoped to <user_id>/<filename>, readable by self or active co-members.
--    Includes UPDATE policy so upsert uploads work cleanly.
-- ============================================================================

DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
CREATE POLICY "Users can upload their own avatar"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
CREATE POLICY "Users can update their own avatar"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can update or delete their own avatar" ON storage.objects;
CREATE POLICY "Users can update or delete their own avatar"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Authenticated users can read avatars in shared organizations" ON storage.objects;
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

-- ============================================================================
-- 3. Storage RLS Policies: organization-logos
--    Scoped to <org_id>/<filename>, writable by Owner/Admin, readable by members.
--    Includes UPDATE policy so upsert uploads work cleanly.
-- ============================================================================

DROP POLICY IF EXISTS "Active org members can read organization logo" ON storage.objects;
CREATE POLICY "Active org members can read organization logo"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'organization-logos'
    AND CASE
      WHEN (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      THEN public.is_org_member(((storage.foldername(name))[1])::uuid)
      ELSE false
    END
  );

DROP POLICY IF EXISTS "Owners and admins can upload organization logo" ON storage.objects;
CREATE POLICY "Owners and admins can upload organization logo"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'organization-logos'
    AND CASE
      WHEN (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      THEN public.has_org_role(((storage.foldername(name))[1])::uuid, ARRAY['owner', 'admin'])
      ELSE false
    END
  );

DROP POLICY IF EXISTS "Owners and admins can update organization logo" ON storage.objects;
CREATE POLICY "Owners and admins can update organization logo"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'organization-logos'
    AND CASE
      WHEN (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      THEN public.has_org_role(((storage.foldername(name))[1])::uuid, ARRAY['owner', 'admin'])
      ELSE false
    END
  )
  WITH CHECK (
    bucket_id = 'organization-logos'
    AND CASE
      WHEN (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      THEN public.has_org_role(((storage.foldername(name))[1])::uuid, ARRAY['owner', 'admin'])
      ELSE false
    END
  );

DROP POLICY IF EXISTS "Owners and admins can delete organization logo" ON storage.objects;
CREATE POLICY "Owners and admins can delete organization logo"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'organization-logos'
    AND CASE
      WHEN (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      THEN public.has_org_role(((storage.foldername(name))[1])::uuid, ARRAY['owner', 'admin'])
      ELSE false
    END
  );

-- ============================================================================
-- 4. Storage RLS Policies: organization-files
--    Scoped to <org_id>/<entity_type>/<entity_id>/<filename>
-- ============================================================================

DROP POLICY IF EXISTS "Active org members can read organization files" ON storage.objects;
CREATE POLICY "Active org members can read organization files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'organization-files'
    AND CASE
      WHEN (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      THEN public.is_org_member(((storage.foldername(name))[1])::uuid)
      ELSE false
    END
  );

DROP POLICY IF EXISTS "Active org members can upload organization files" ON storage.objects;
CREATE POLICY "Active org members can upload organization files"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'organization-files'
    AND CASE
      WHEN (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      THEN public.is_org_member(((storage.foldername(name))[1])::uuid)
        AND public.is_org_active(((storage.foldername(name))[1])::uuid)
      ELSE false
    END
  );

DROP POLICY IF EXISTS "Uploaders or managers+ can delete organization files" ON storage.objects;
CREATE POLICY "Uploaders or managers+ can delete organization files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'organization-files'
    AND (
      owner = auth.uid()
      OR CASE
        WHEN (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        THEN public.has_org_role(((storage.foldername(name))[1])::uuid, ARRAY['owner', 'admin', 'manager'])
        ELSE false
      END
    )
  );

COMMIT;
