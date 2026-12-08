-- ============================================================================
-- CommonGround — 05: Read-Only Database Configuration Verification
-- ============================================================================
-- Execute AFTER running:
--   01_complete_database_setup.sql
--   02_storage_setup.sql
--   03_analytics_setup.sql
--   (and optionally 04_demo_data.sql)
--
-- Strictly read-only SELECT statements. Safe to run in Supabase SQL Editor.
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

-- 2. Verify RLS policy counts and policy names across public tables & storage.objects
SELECT
  schemaname,
  tablename,
  count(*) AS policy_count,
  array_agg(policyname ORDER BY policyname) AS policies
FROM pg_policies
WHERE schemaname = 'public'
   OR (schemaname = 'storage' AND tablename = 'objects')
GROUP BY schemaname, tablename
ORDER BY schemaname, tablename;

-- 3. Verify critical single-active-owner unique index, core indexes, and analytics indexes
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
    'idx_issues_org_resolved_at',
    'idx_tasks_org_status',
    'idx_tasks_org_completed_at',
    'idx_comments_org_created',
    'idx_initiative_members_org_joined',
    'idx_org_members_org_joined',
    'idx_notifications_user_unread',
    'idx_activity_logs_org_created'
  )
ORDER BY tablename, indexname;

-- 4. Verify all 26 functions (3 triggers, 4 RLS helpers, 18 workflow RPCs, 1 analytics RPC)
--    Confirm pinned search_path and execute permissions for authenticated vs anon
SELECT
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS arguments,
  p.prosecdef AS is_security_definer,
  p.proconfig AS function_config,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_can_execute,
  has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_can_execute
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
    'mark_all_notifications_read',
    'get_organization_analytics'
  )
ORDER BY p.proname;

-- 5. Verify analytics reporting views exist with security_invoker = true
SELECT
  c.relname AS view_name,
  c.reloptions AS view_options,
  has_table_privilege('authenticated', c.oid, 'SELECT') AS authenticated_can_select,
  has_table_privilege('anon', c.oid, 'SELECT') AS anon_can_select
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'v'
  AND c.relname IN (
    'v_org_issue_resolution_metrics',
    'v_org_task_deadline_metrics',
    'v_org_initiative_progress'
  )
ORDER BY c.relname;

-- 6. Verify auth.users profile sync trigger and public table triggers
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

-- 7. Verify all 3 private Supabase Storage buckets exist (public MUST be false)
SELECT
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
FROM storage.buckets
WHERE id IN ('avatars', 'organization-logos', 'organization-files')
ORDER BY id;

-- 8. Verify anonymous role has zero table privileges on public multi-tenant tables
SELECT
  table_name,
  string_agg(privilege_type, ', ' ORDER BY privilege_type) AS anon_privileges
FROM information_schema.role_table_grants
WHERE grantee = 'anon'
  AND table_schema = 'public'
GROUP BY table_name
ORDER BY table_name;

-- 9. Optional row count summary (useful after running 04_demo_data.sql or onboarding)
SELECT
  (SELECT count(*) FROM public.profiles) AS profiles_count,
  (SELECT count(*) FROM public.organizations) AS organizations_count,
  (SELECT count(*) FROM public.organization_members) AS memberships_count,
  (SELECT count(*) FROM public.issues) AS issues_count,
  (SELECT count(*) FROM public.tasks) AS tasks_count,
  (SELECT count(*) FROM public.announcements) AS announcements_count,
  (SELECT count(*) FROM public.initiatives) AS initiatives_count,
  (SELECT count(*) FROM public.comments) AS comments_count,
  (SELECT count(*) FROM public.activity_logs) AS activity_logs_count;
