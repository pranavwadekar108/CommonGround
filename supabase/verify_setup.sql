-- ============================================================================
-- CommonGround — Read-Only Database Configuration Verification Queries
-- Safe to execute in Supabase SQL Editor after running commonground_complete_setup.sql.
-- Contains strictly read-only SELECT statements.
-- ============================================================================

-- 1. Verify all 15 public tables exist and have Row Level Security (RLS) enabled
SELECT
  tablename AS table_name,
  rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'profiles',
    'organizations',
    'organization_members',
    'organization_invitations',
    'organization_settings',
    'issue_categories',
    'issues',
    'initiatives',
    'tasks',
    'announcements',
    'initiative_members',
    'comments',
    'attachments',
    'notifications',
    'activity_logs'
  )
ORDER BY tablename;

-- 2. Verify RLS policy count per public table and storage.objects
SELECT
  schemaname,
  tablename,
  count(*) AS policy_count,
  array_agg(policyname ORDER BY policyname) AS policies
FROM pg_policies
WHERE (schemaname = 'public' OR (schemaname = 'storage' AND tablename = 'objects'))
GROUP BY schemaname, tablename
ORDER BY schemaname, tablename;

-- 3. Verify critical single-active-owner partial unique index and core indexes
SELECT
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND indexname IN (
    'uq_org_single_active_owner',
    'idx_profiles_email_lower',
    'idx_org_members_user_active',
    'idx_invitations_org_status',
    'idx_issues_org_status',
    'idx_tasks_org_status',
    'idx_notifications_user_unread',
    'idx_activity_logs_org_created'
  )
ORDER BY tablename, indexname;

-- 4. Verify all authorization helpers, triggers, and transactional RPCs exist with pinned search_path
SELECT
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS arguments,
  p.prosecdef AS is_security_definer,
  p.proconfig AS function_config
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN (
    'set_updated_at',
    'verify_active_assignee',
    'handle_new_auth_user',
    'is_org_member',
    'get_org_role',
    'has_org_role',
    'is_org_active',
    'create_organization',
    'create_organization_invitation',
    'accept_organization_invitation',
    'revoke_organization_invitation',
    'change_member_role',
    'remove_organization_member',
    'leave_organization',
    'transfer_organization_ownership',
    'archive_organization',
    'create_issue',
    'transition_issue',
    'request_issue_reopen',
    'decide_issue_reopen',
    'create_task',
    'update_task_status',
    'save_announcement',
    'toggle_initiative_membership',
    'mark_all_notifications_read'
  )
ORDER BY p.proname;

-- 5. Verify auth.users sync trigger and public table triggers
SELECT
  event_object_schema,
  event_object_table,
  trigger_name,
  action_timing,
  event_manipulation
FROM information_schema.triggers
WHERE (event_object_schema = 'auth' AND event_object_table = 'users' AND trigger_name = 'on_auth_user_created')
   OR event_object_schema = 'public'
ORDER BY event_object_schema, event_object_table, trigger_name;

-- 6. Verify all 3 private Supabase Storage buckets exist (public MUST be false)
SELECT
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
FROM storage.buckets
WHERE id IN ('avatars', 'organization-logos', 'organization-files')
ORDER BY id;

-- 7. Optional row counts summary (useful after seeding or onboarding)
SELECT
  (SELECT count(*) FROM public.profiles) AS profiles_count,
  (SELECT count(*) FROM public.organizations) AS organizations_count,
  (SELECT count(*) FROM public.organization_members) AS memberships_count,
  (SELECT count(*) FROM public.issues) AS issues_count,
  (SELECT count(*) FROM public.tasks) AS tasks_count,
  (SELECT count(*) FROM public.announcements) AS announcements_count,
  (SELECT count(*) FROM public.initiatives) AS initiatives_count;
