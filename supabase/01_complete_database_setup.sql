-- ============================================================================
-- CommonGround — 01: Complete Core Database Setup
-- ============================================================================
-- Includes:
--   1. Extensions (pgcrypto)
--   2. 15 Core Tables, Composite Foreign Keys, Constraints & Core Indexes
--   3. Triggers & Trigger Functions (updated_at, active assignee, auth.users sync)
--   4. Row Level Security (RLS) Enablement & Authorization Helper Functions
--   5. Row Level Security Policies for all 15 Public Tables
--   6. 18 Transactional Operational & Governance RPC Functions
--   7. Explicit Schema, Table, and Function Grants & Permissions
--
-- Execution Order: Run this file FIRST on a fresh Supabase project, followed by:
--   02_storage_setup.sql
--   03_analytics_setup.sql
--   04_demo_data.sql (optional)
--   05_verify_database.sql
--
-- Safe & Non-Destructive: No DROP TABLE, TRUNCATE, or DELETE resets.
-- ============================================================================

BEGIN;

-- ============================================================================
-- SECTION 1: EXTENSIONS
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- SECTION 2: 15 CORE TABLES, COMPOSITE FOREIGN KEYS, CONSTRAINTS & INDEXES
-- ============================================================================

-- 1. Profiles (1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  avatar_path text,
  phone text,
  bio text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_email_lower
  ON public.profiles (lower(email));

-- 2. Organizations
CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 2 AND 64),
  community_type text NOT NULL CHECK (community_type IN ('residential_society', 'college_club', 'neighborhood', 'ngo', 'community_org')),
  location text,
  description text,
  logo_path text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  issue_seq integer NOT NULL DEFAULT 0 CHECK (issue_seq >= 0),
  task_seq integer NOT NULL DEFAULT 0 CHECK (task_seq >= 0),
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_organizations_status
  ON public.organizations (status);

-- 3. Organization Members
CREATE TABLE IF NOT EXISTS public.organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'admin', 'manager', 'member')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'removed')),
  title text,
  joined_at timestamptz NOT NULL DEFAULT now(),
  removed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);

-- Enforce exactly one active owner per organization
CREATE UNIQUE INDEX IF NOT EXISTS uq_org_single_active_owner
  ON public.organization_members (organization_id)
  WHERE role = 'owner' AND status = 'active';

CREATE INDEX IF NOT EXISTS idx_org_members_user_active
  ON public.organization_members (user_id, organization_id)
  WHERE status = 'active';

-- 4. Organization Invitations
CREATE TABLE IF NOT EXISTS public.organization_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  email text NOT NULL CHECK (position('@' IN email) > 1),
  role text NOT NULL CHECK (role IN ('admin', 'manager', 'member')),
  token_hash text NOT NULL UNIQUE CHECK (char_length(token_hash) = 64),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  invited_by uuid NOT NULL REFERENCES public.profiles(id),
  accepted_by uuid REFERENCES public.profiles(id),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (organization_id, invited_by) REFERENCES public.organization_members(organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_invitations_org_status
  ON public.organization_invitations (organization_id, status);

CREATE INDEX IF NOT EXISTS idx_invitations_email_lower
  ON public.organization_invitations (lower(email));

-- 5. Organization Settings
CREATE TABLE IF NOT EXISTS public.organization_settings (
  organization_id uuid PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  allow_member_issue_reporting boolean NOT NULL DEFAULT true,
  require_manager_review_before_resolve boolean NOT NULL DEFAULT true,
  allow_member_initiative_join boolean NOT NULL DEFAULT true,
  default_issue_priority text NOT NULL DEFAULT 'medium' CHECK (default_issue_priority IN ('low', 'medium', 'high', 'urgent')),
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  notification_digest_enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Issue Categories
CREATE TABLE IF NOT EXISTS public.issue_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  description text,
  color text NOT NULL DEFAULT '#2563EB',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, name),
  UNIQUE (id, organization_id)
);

-- 7. Issues
CREATE TABLE IF NOT EXISTS public.issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  reference_code text NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) >= 3),
  description text NOT NULL CHECK (char_length(trim(description)) >= 5),
  category_id uuid,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'under_review', 'in_progress', 'resolved', 'rejected')),
  location_detail text,
  reported_by uuid NOT NULL REFERENCES public.profiles(id),
  assigned_to uuid REFERENCES public.profiles(id),
  resolution_notes text,
  reopen_requested boolean NOT NULL DEFAULT false,
  reopen_reason text,
  reopen_requested_by uuid REFERENCES public.profiles(id),
  reopen_requested_at timestamptz,
  resolved_at timestamptz,
  resolved_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, reference_code),
  UNIQUE (id, organization_id),
  FOREIGN KEY (category_id, organization_id) REFERENCES public.issue_categories(id, organization_id) ON DELETE SET NULL,
  FOREIGN KEY (organization_id, reported_by) REFERENCES public.organization_members(organization_id, user_id),
  FOREIGN KEY (organization_id, assigned_to) REFERENCES public.organization_members(organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_issues_org_status
  ON public.issues (organization_id, status);

CREATE INDEX IF NOT EXISTS idx_issues_org_priority
  ON public.issues (organization_id, priority);

CREATE INDEX IF NOT EXISTS idx_issues_org_assigned
  ON public.issues (organization_id, assigned_to);

CREATE INDEX IF NOT EXISTS idx_issues_org_created
  ON public.issues (organization_id, created_at DESC);

-- 8. Initiatives (defined before tasks so tasks can composite-FK initiatives)
CREATE TABLE IF NOT EXISTS public.initiatives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 3),
  description text NOT NULL CHECK (char_length(trim(description)) >= 5),
  category text NOT NULL DEFAULT 'Community',
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'active', 'completed', 'cancelled')),
  coordinator_id uuid REFERENCES public.profiles(id),
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  start_date date,
  target_date date,
  allow_self_join boolean NOT NULL DEFAULT true,
  max_participants integer CHECK (max_participants IS NULL OR max_participants > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, organization_id),
  CHECK (target_date IS NULL OR start_date IS NULL OR target_date >= start_date),
  FOREIGN KEY (organization_id, coordinator_id) REFERENCES public.organization_members(organization_id, user_id),
  FOREIGN KEY (organization_id, created_by) REFERENCES public.organization_members(organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_initiatives_org_status
  ON public.initiatives (organization_id, status);

-- 9. Tasks
CREATE TABLE IF NOT EXISTS public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  reference_code text NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) >= 3),
  description text,
  status text NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'in_review', 'completed', 'cancelled')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  issue_id uuid,
  initiative_id uuid,
  assigned_to uuid REFERENCES public.profiles(id),
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  approved_by uuid REFERENCES public.profiles(id),
  due_date date,
  submitted_for_review_at timestamptz,
  completed_at timestamptz,
  review_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, reference_code),
  UNIQUE (id, organization_id),
  CHECK (issue_id IS NULL OR initiative_id IS NULL),
  FOREIGN KEY (issue_id, organization_id) REFERENCES public.issues(id, organization_id) ON DELETE SET NULL,
  FOREIGN KEY (initiative_id, organization_id) REFERENCES public.initiatives(id, organization_id) ON DELETE SET NULL,
  FOREIGN KEY (organization_id, assigned_to) REFERENCES public.organization_members(organization_id, user_id),
  FOREIGN KEY (organization_id, created_by) REFERENCES public.organization_members(organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_tasks_org_status
  ON public.tasks (organization_id, status);

CREATE INDEX IF NOT EXISTS idx_tasks_org_assignee
  ON public.tasks (organization_id, assigned_to);

CREATE INDEX IF NOT EXISTS idx_tasks_org_due_date
  ON public.tasks (organization_id, due_date);

CREATE INDEX IF NOT EXISTS idx_tasks_issue
  ON public.tasks (issue_id) WHERE issue_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_tasks_initiative
  ON public.tasks (initiative_id) WHERE initiative_id IS NOT NULL;

-- 10. Announcements
CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 3),
  content text NOT NULL CHECK (char_length(trim(content)) >= 5),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  is_pinned boolean NOT NULL DEFAULT false,
  author_id uuid NOT NULL REFERENCES public.profiles(id),
  published_by uuid REFERENCES public.profiles(id),
  published_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, organization_id),
  FOREIGN KEY (organization_id, author_id) REFERENCES public.organization_members(organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_announcements_org_status
  ON public.announcements (organization_id, status, is_pinned DESC, published_at DESC);

-- 11. Initiative Members
CREATE TABLE IF NOT EXISTS public.initiative_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  initiative_id uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'participant' CHECK (role IN ('coordinator', 'participant')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (initiative_id, user_id),
  FOREIGN KEY (initiative_id, organization_id) REFERENCES public.initiatives(id, organization_id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, user_id) REFERENCES public.organization_members(organization_id, user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_initiative_members_user
  ON public.initiative_members (user_id, organization_id);

-- 12. Comments (belongs to exactly one issue, task, or initiative)
CREATE TABLE IF NOT EXISTS public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  issue_id uuid,
  task_id uuid,
  initiative_id uuid,
  author_id uuid NOT NULL REFERENCES public.profiles(id),
  body text NOT NULL CHECK (char_length(trim(body)) > 0),
  is_edited boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(issue_id, task_id, initiative_id) = 1),
  FOREIGN KEY (issue_id, organization_id) REFERENCES public.issues(id, organization_id) ON DELETE CASCADE,
  FOREIGN KEY (task_id, organization_id) REFERENCES public.tasks(id, organization_id) ON DELETE CASCADE,
  FOREIGN KEY (initiative_id, organization_id) REFERENCES public.initiatives(id, organization_id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, author_id) REFERENCES public.organization_members(organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_comments_issue
  ON public.comments (issue_id, created_at) WHERE issue_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_comments_task
  ON public.comments (task_id, created_at) WHERE task_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_comments_initiative
  ON public.comments (initiative_id, created_at) WHERE initiative_id IS NOT NULL;

-- 13. Attachments (belongs to exactly one issue, task, or announcement)
CREATE TABLE IF NOT EXISTS public.attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  issue_id uuid,
  task_id uuid,
  announcement_id uuid,
  uploaded_by uuid NOT NULL REFERENCES public.profiles(id),
  bucket_name text NOT NULL DEFAULT 'organization-files' CHECK (bucket_name = 'organization-files'),
  storage_path text NOT NULL UNIQUE,
  file_name text NOT NULL,
  mime_type text NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  size_bytes bigint NOT NULL CHECK (
    size_bytes > 0
    AND (
      (mime_type = 'application/pdf' AND size_bytes <= 10485760)
      OR (mime_type <> 'application/pdf' AND size_bytes <= 5242880)
    )
  ),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(issue_id, task_id, announcement_id) = 1),
  FOREIGN KEY (issue_id, organization_id) REFERENCES public.issues(id, organization_id) ON DELETE CASCADE,
  FOREIGN KEY (task_id, organization_id) REFERENCES public.tasks(id, organization_id) ON DELETE CASCADE,
  FOREIGN KEY (announcement_id, organization_id) REFERENCES public.announcements(id, organization_id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, uploaded_by) REFERENCES public.organization_members(organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_attachments_org
  ON public.attachments (organization_id);

-- 14. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN (
    'issue_assigned', 'issue_status_changed', 'issue_reopen_requested',
    'task_assigned', 'task_submitted', 'task_reviewed',
    'announcement_published', 'initiative_updated', 'member_joined',
    'role_changed', 'comment_added'
  )),
  title text NOT NULL,
  message text NOT NULL,
  entity_type text CHECK (entity_type IN ('issue', 'task', 'announcement', 'initiative', 'member')),
  entity_id uuid,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications (user_id, organization_id, is_read, created_at DESC);

-- 15. Activity Logs
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles(id),
  action text NOT NULL,
  entity_type text NOT NULL CHECK (entity_type IN (
    'organization', 'member', 'invitation', 'issue', 'task',
    'announcement', 'initiative', 'comment', 'attachment', 'settings'
  )),
  entity_id uuid,
  summary text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_org_created
  ON public.activity_logs (organization_id, created_at DESC);

-- ============================================================================
-- SECTION 3: TRIGGERS & TRIGGER FUNCTIONS
-- ============================================================================

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_organizations_updated_at ON public.organizations;
CREATE TRIGGER trg_organizations_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_org_members_updated_at ON public.organization_members;
CREATE TRIGGER trg_org_members_updated_at
  BEFORE UPDATE ON public.organization_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_org_settings_updated_at ON public.organization_settings;
CREATE TRIGGER trg_org_settings_updated_at
  BEFORE UPDATE ON public.organization_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_issues_updated_at ON public.issues;
CREATE TRIGGER trg_issues_updated_at
  BEFORE UPDATE ON public.issues
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_tasks_updated_at ON public.tasks;
CREATE TRIGGER trg_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_announcements_updated_at ON public.announcements;
CREATE TRIGGER trg_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_initiatives_updated_at ON public.initiatives;
CREATE TRIGGER trg_initiatives_updated_at
  BEFORE UPDATE ON public.initiatives
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_comments_updated_at ON public.comments;
CREATE TRIGGER trg_comments_updated_at
  BEFORE UPDATE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enforce active member status on new assignments (preserving historical attribution)
CREATE OR REPLACE FUNCTION public.verify_active_assignee()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_target_user uuid;
BEGIN
  IF TG_TABLE_NAME = 'issues' THEN
    v_target_user := NEW.assigned_to;
  ELSIF TG_TABLE_NAME = 'tasks' THEN
    v_target_user := NEW.assigned_to;
  ELSIF TG_TABLE_NAME = 'initiatives' THEN
    v_target_user := NEW.coordinator_id;
  END IF;

  IF v_target_user IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.organization_members om
      WHERE om.organization_id = NEW.organization_id
        AND om.user_id = v_target_user
        AND om.status = 'active'
    ) THEN
      RAISE EXCEPTION 'Assigned user must be an active member of this organization';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_issues_verify_active_assignee ON public.issues;
CREATE TRIGGER trg_issues_verify_active_assignee
  BEFORE INSERT OR UPDATE OF assigned_to ON public.issues
  FOR EACH ROW EXECUTE FUNCTION public.verify_active_assignee();

DROP TRIGGER IF EXISTS trg_tasks_verify_active_assignee ON public.tasks;
CREATE TRIGGER trg_tasks_verify_active_assignee
  BEFORE INSERT OR UPDATE OF assigned_to ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.verify_active_assignee();

DROP TRIGGER IF EXISTS trg_initiatives_verify_active_coordinator ON public.initiatives;
CREATE TRIGGER trg_initiatives_verify_active_coordinator
  BEFORE INSERT OR UPDATE OF coordinator_id ON public.initiatives
  FOR EACH ROW EXECUTE FUNCTION public.verify_active_assignee();

-- Auto-create profile when auth.users record is created
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
      split_part(COALESCE(NEW.email, 'Member'), '@', 1)
    )
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = COALESCE(NULLIF(trim(EXCLUDED.full_name), ''), public.profiles.full_name);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- ============================================================================
-- SECTION 4: ROW LEVEL SECURITY (RLS) ENABLEMENT & AUTHORIZATION HELPERS
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.initiatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.initiative_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_org_member(p_org_id uuid, p_user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members om
    WHERE om.organization_id = p_org_id
      AND om.user_id = COALESCE(p_user_id, auth.uid())
      AND om.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.get_org_role(p_org_id uuid, p_user_id uuid DEFAULT auth.uid())
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT om.role
  FROM public.organization_members om
  WHERE om.organization_id = p_org_id
    AND om.user_id = COALESCE(p_user_id, auth.uid())
    AND om.status = 'active'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.has_org_role(p_org_id uuid, p_allowed_roles text[], p_user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members om
    WHERE om.organization_id = p_org_id
      AND om.user_id = COALESCE(p_user_id, auth.uid())
      AND om.status = 'active'
      AND om.role = ANY(p_allowed_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_org_active(p_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organizations o
    WHERE o.id = p_org_id
      AND o.status = 'active'
  );
$$;

-- ============================================================================
-- SECTION 5: ROW LEVEL SECURITY POLICIES (ALL 15 TABLES)
-- ============================================================================

-- 1. Profiles Policies
DROP POLICY IF EXISTS "Users can view profiles in shared organizations or self" ON public.profiles;
CREATE POLICY "Users can view profiles in shared organizations or self"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.organization_members m1
      JOIN public.organization_members m2 ON m1.organization_id = m2.organization_id
      WHERE m1.user_id = auth.uid()
        AND m1.status = 'active'
        AND m2.user_id = public.profiles.id
    )
  );

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- 2. Organizations Policies
DROP POLICY IF EXISTS "Active members can view their organizations" ON public.organizations;
CREATE POLICY "Active members can view their organizations"
  ON public.organizations FOR SELECT
  TO authenticated
  USING (public.is_org_member(id));

DROP POLICY IF EXISTS "Owners and admins can update active organization metadata" ON public.organizations;
CREATE POLICY "Owners and admins can update active organization metadata"
  ON public.organizations FOR UPDATE
  TO authenticated
  USING (public.has_org_role(id, ARRAY['owner', 'admin']) AND status = 'active')
  WITH CHECK (public.has_org_role(id, ARRAY['owner', 'admin']) AND status = 'active');

-- Direct INSERT/DELETE blocked (must use create_organization / archive_organization RPCs)

-- 3. Organization Members Policies
DROP POLICY IF EXISTS "Active members can view organization member directory" ON public.organization_members;
CREATE POLICY "Active members can view organization member directory"
  ON public.organization_members FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

-- Direct INSERT/UPDATE/DELETE blocked (must use transactional governance RPCs)

-- 4. Organization Invitations Policies
DROP POLICY IF EXISTS "Owners and admins can view organization invitations" ON public.organization_invitations;
CREATE POLICY "Owners and admins can view organization invitations"
  ON public.organization_invitations FOR SELECT
  TO authenticated
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin']));

-- Direct INSERT/UPDATE/DELETE blocked (must use invitation RPCs)

-- 5. Organization Settings Policies
DROP POLICY IF EXISTS "Members can view organization settings" ON public.organization_settings;
CREATE POLICY "Members can view organization settings"
  ON public.organization_settings FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

DROP POLICY IF EXISTS "Owners and admins can update organization settings" ON public.organization_settings;
CREATE POLICY "Owners and admins can update organization settings"
  ON public.organization_settings FOR UPDATE
  TO authenticated
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin']) AND public.is_org_active(organization_id))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin']) AND public.is_org_active(organization_id));

-- 6. Issue Categories Policies
DROP POLICY IF EXISTS "Members can view issue categories" ON public.issue_categories;
CREATE POLICY "Members can view issue categories"
  ON public.issue_categories FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

DROP POLICY IF EXISTS "Owners and admins can manage issue categories" ON public.issue_categories;
CREATE POLICY "Owners and admins can manage issue categories"
  ON public.issue_categories FOR ALL
  TO authenticated
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin']) AND public.is_org_active(organization_id))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin']) AND public.is_org_active(organization_id));

-- 7. Issues Policies (Writes controlled via RPCs to enforce reference numbers, permissions, and audit logs)
DROP POLICY IF EXISTS "Members can view organization issues" ON public.issues;
CREATE POLICY "Members can view organization issues"
  ON public.issues FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

-- 8. Tasks Policies (Writes controlled via RPCs to enforce TASK-###, permissions, and prevent self-approval)
DROP POLICY IF EXISTS "Members can view organization tasks" ON public.tasks;
CREATE POLICY "Members can view organization tasks"
  ON public.tasks FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

-- 9. Announcements Policies (Writes controlled via save_announcement RPC)
DROP POLICY IF EXISTS "Members view published announcements; managers+ view all" ON public.announcements;
CREATE POLICY "Members view published announcements; managers+ view all"
  ON public.announcements FOR SELECT
  TO authenticated
  USING (
    public.is_org_member(organization_id)
    AND (
      status = 'published'
      OR public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager'])
    )
  );

-- 10. Initiatives Policies
DROP POLICY IF EXISTS "Members can view organization initiatives" ON public.initiatives;
CREATE POLICY "Members can view organization initiatives"
  ON public.initiatives FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

DROP POLICY IF EXISTS "Managers+ can insert initiatives" ON public.initiatives;
CREATE POLICY "Managers+ can insert initiatives"
  ON public.initiatives FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager'])
    AND public.is_org_active(organization_id)
    AND created_by = auth.uid()
  );

DROP POLICY IF EXISTS "Managers+ can update initiatives" ON public.initiatives;
CREATE POLICY "Managers+ can update initiatives"
  ON public.initiatives FOR UPDATE
  TO authenticated
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager']) AND public.is_org_active(organization_id))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager']) AND public.is_org_active(organization_id));

-- 11. Initiative Members Policies (Writes controlled via toggle_initiative_membership RPC)
DROP POLICY IF EXISTS "Members can view initiative participants" ON public.initiative_members;
CREATE POLICY "Members can view initiative participants"
  ON public.initiative_members FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

-- 12. Comments Policies
DROP POLICY IF EXISTS "Members can view comments in their organization" ON public.comments;
CREATE POLICY "Members can view comments in their organization"
  ON public.comments FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

DROP POLICY IF EXISTS "Active members can post comments" ON public.comments;
CREATE POLICY "Active members can post comments"
  ON public.comments FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_org_member(organization_id)
    AND public.is_org_active(organization_id)
    AND author_id = auth.uid()
  );

DROP POLICY IF EXISTS "Authors can edit their own comments" ON public.comments;
CREATE POLICY "Authors can edit their own comments"
  ON public.comments FOR UPDATE
  TO authenticated
  USING (author_id = auth.uid() AND public.is_org_member(organization_id) AND public.is_org_active(organization_id))
  WITH CHECK (author_id = auth.uid() AND public.is_org_member(organization_id) AND public.is_org_active(organization_id));

DROP POLICY IF EXISTS "Authors or managers+ can delete comments" ON public.comments;
CREATE POLICY "Authors or managers+ can delete comments"
  ON public.comments FOR DELETE
  TO authenticated
  USING (
    public.is_org_member(organization_id)
    AND public.is_org_active(organization_id)
    AND (
      author_id = auth.uid()
      OR public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager'])
    )
  );

-- 13. Attachments Policies
DROP POLICY IF EXISTS "Members can view organization attachment metadata" ON public.attachments;
CREATE POLICY "Members can view organization attachment metadata"
  ON public.attachments FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

DROP POLICY IF EXISTS "Active members can insert attachments they upload" ON public.attachments;
CREATE POLICY "Active members can insert attachments they upload"
  ON public.attachments FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_org_member(organization_id)
    AND public.is_org_active(organization_id)
    AND uploaded_by = auth.uid()
    AND (
      announcement_id IS NULL
      OR public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager'])
    )
  );

DROP POLICY IF EXISTS "Uploaders or managers+ can delete attachments" ON public.attachments;
CREATE POLICY "Uploaders or managers+ can delete attachments"
  ON public.attachments FOR DELETE
  TO authenticated
  USING (
    public.is_org_member(organization_id)
    AND public.is_org_active(organization_id)
    AND (
      uploaded_by = auth.uid()
      OR public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager'])
    )
  );

-- 14. Notifications Policies (Users only read/mark their own notifications; inserts happen strictly inside RPCs)
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
CREATE POLICY "Users can view their own notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() AND public.is_org_member(organization_id));

DROP POLICY IF EXISTS "Users can mark their own notifications read" ON public.notifications;
CREATE POLICY "Users can mark their own notifications read"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() AND public.is_org_member(organization_id))
  WITH CHECK (user_id = auth.uid() AND public.is_org_member(organization_id));

-- 15. Activity Logs Policies (Read-only for org members; inserts happen strictly inside RPCs)
DROP POLICY IF EXISTS "Members can view organization activity logs" ON public.activity_logs;
CREATE POLICY "Members can view organization activity logs"
  ON public.activity_logs FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

-- ============================================================================
-- SECTION 6: TRANSACTIONAL WORKFLOW & GOVERNANCE RPC FUNCTIONS (18 RPCs)
-- ============================================================================

-- 1. Create Organization (atomically creates org, settings, default categories, and owner membership)
CREATE OR REPLACE FUNCTION public.create_organization(
  p_name text,
  p_slug text,
  p_community_type text,
  p_location text DEFAULT NULL,
  p_description text DEFAULT NULL
)
RETURNS public.organizations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_org public.organizations;
  v_clean_slug text := lower(trim(p_slug));
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF char_length(trim(p_name)) < 2 THEN
    RAISE EXCEPTION 'Organization name must be at least 2 characters';
  END IF;

  INSERT INTO public.organizations (name, slug, community_type, location, description, created_by)
  VALUES (trim(p_name), v_clean_slug, p_community_type, NULLIF(trim(p_location), ''), NULLIF(trim(p_description), ''), v_uid)
  RETURNING * INTO v_org;

  INSERT INTO public.organization_members (organization_id, user_id, role, status, title)
  VALUES (v_org.id, v_uid, 'owner', 'active', 'Organization Owner');

  INSERT INTO public.organization_settings (organization_id)
  VALUES (v_org.id);

  INSERT INTO public.issue_categories (organization_id, name, color)
  VALUES
    (v_org.id, 'Infrastructure', '#2563EB'),
    (v_org.id, 'Maintenance', '#D97706'),
    (v_org.id, 'Safety & Security', '#DC2626'),
    (v_org.id, 'Sanitation & Grounds', '#16A34A'),
    (v_org.id, 'General Operations', '#64748B');

  INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
  VALUES (v_org.id, v_uid, 'organization_created', 'organization', v_org.id, 'Created organization "' || v_org.name || '"');

  RETURN v_org;
END;
$$;

-- 2. Create Invitation (stores hashed token, enforces Owner vs Admin boundaries)
CREATE OR REPLACE FUNCTION public.create_organization_invitation(
  p_org_id uuid,
  p_email text,
  p_role text,
  p_token_hash text
)
RETURNS public.organization_invitations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_actor_role text;
  v_clean_email text := lower(trim(p_email));
  v_inv public.organization_invitations;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT public.is_org_active(p_org_id) THEN RAISE EXCEPTION 'Organization is archived'; END IF;

  v_actor_role := public.get_org_role(p_org_id, v_uid);
  IF v_actor_role NOT IN ('owner', 'admin') THEN
    RAISE EXCEPTION 'Only owners and administrators can invite members';
  END IF;

  IF p_role NOT IN ('admin', 'manager', 'member') THEN
    RAISE EXCEPTION 'Invalid invitation role';
  END IF;

  IF v_actor_role = 'admin' AND p_role = 'admin' THEN
    RAISE EXCEPTION 'Administrators cannot invite other administrators';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.organization_members om
    JOIN public.profiles p ON p.id = om.user_id
    WHERE om.organization_id = p_org_id
      AND om.status = 'active'
      AND lower(p.email) = v_clean_email
  ) THEN
    RAISE EXCEPTION 'User is already an active member of this organization';
  END IF;

  UPDATE public.organization_invitations
  SET status = 'revoked'
  WHERE organization_id = p_org_id
    AND lower(email) = v_clean_email
    AND status = 'pending';

  INSERT INTO public.organization_invitations (organization_id, email, role, token_hash, invited_by)
  VALUES (p_org_id, v_clean_email, p_role, p_token_hash, v_uid)
  RETURNING * INTO v_inv;

  INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
  VALUES (p_org_id, v_uid, 'invitation_created', 'invitation', v_inv.id, 'Invited ' || v_clean_email || ' as ' || p_role);

  RETURN v_inv;
END;
$$;

-- 3. Accept Invitation (verified email match, single-use, 7-day expiry)
CREATE OR REPLACE FUNCTION public.accept_organization_invitation(p_token_hash text)
RETURNS public.organizations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_user_email text;
  v_email_confirmed timestamptz;
  v_inv public.organization_invitations;
  v_org public.organizations;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  SELECT email, email_confirmed_at INTO v_user_email, v_email_confirmed
  FROM auth.users WHERE id = v_uid;

  IF v_email_confirmed IS NULL THEN
    RAISE EXCEPTION 'Email address must be verified before accepting an invitation';
  END IF;

  SELECT * INTO v_inv
  FROM public.organization_invitations
  WHERE token_hash = p_token_hash
  FOR UPDATE;

  IF v_inv.id IS NULL THEN
    RAISE EXCEPTION 'Invitation not found';
  END IF;

  IF v_inv.status <> 'pending' THEN
    RAISE EXCEPTION 'Invitation has already been used or revoked';
  END IF;

  IF v_inv.expires_at < now() THEN
    UPDATE public.organization_invitations SET status = 'expired' WHERE id = v_inv.id;
    RAISE EXCEPTION 'Invitation has expired';
  END IF;

  IF lower(v_inv.email) <> lower(v_user_email) THEN
    RAISE EXCEPTION 'Invitation recipient email does not match authenticated user';
  END IF;

  SELECT * INTO v_org FROM public.organizations WHERE id = v_inv.organization_id AND status = 'active';
  IF v_org.id IS NULL THEN
    RAISE EXCEPTION 'Target organization is not active';
  END IF;

  INSERT INTO public.organization_members (organization_id, user_id, role, status, joined_at, removed_at)
  VALUES (v_inv.organization_id, v_uid, v_inv.role, 'active', now(), NULL)
  ON CONFLICT (organization_id, user_id) DO UPDATE
    SET role = EXCLUDED.role,
        status = 'active',
        joined_at = now(),
        removed_at = NULL;

  UPDATE public.organization_invitations
  SET status = 'accepted', accepted_by = v_uid, accepted_at = now()
  WHERE id = v_inv.id;

  INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
  VALUES (v_inv.organization_id, v_uid, 'invitation_accepted', 'member', v_uid, v_user_email || ' joined as ' || v_inv.role);

  RETURN v_org;
END;
$$;

-- 4. Revoke Invitation
CREATE OR REPLACE FUNCTION public.revoke_organization_invitation(p_invitation_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_inv public.organization_invitations;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT * INTO v_inv FROM public.organization_invitations WHERE id = p_invitation_id FOR UPDATE;
  IF v_inv.id IS NULL THEN RAISE EXCEPTION 'Invitation not found'; END IF;
  IF NOT public.has_org_role(v_inv.organization_id, ARRAY['owner', 'admin'], v_uid) THEN
    RAISE EXCEPTION 'Insufficient permissions';
  END IF;
  UPDATE public.organization_invitations SET status = 'revoked' WHERE id = p_invitation_id AND status = 'pending';
END;
$$;

-- 5. Change Member Role (enforces Owner vs Admin boundaries, prevents self-promotion)
CREATE OR REPLACE FUNCTION public.change_member_role(
  p_org_id uuid,
  p_target_user_id uuid,
  p_new_role text
)
RETURNS public.organization_members
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_actor_role text;
  v_target public.organization_members;
  v_updated public.organization_members;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT public.is_org_active(p_org_id) THEN RAISE EXCEPTION 'Organization is archived'; END IF;
  IF p_new_role NOT IN ('admin', 'manager', 'member') THEN
    RAISE EXCEPTION 'Use transfer_organization_ownership to assign owner role';
  END IF;

  v_actor_role := public.get_org_role(p_org_id, v_uid);
  IF v_actor_role NOT IN ('owner', 'admin') THEN
    RAISE EXCEPTION 'Insufficient permissions to change member roles';
  END IF;

  IF p_target_user_id = v_uid THEN
    RAISE EXCEPTION 'Members cannot change their own role';
  END IF;

  SELECT * INTO v_target
  FROM public.organization_members
  WHERE organization_id = p_org_id AND user_id = p_target_user_id AND status = 'active'
  FOR UPDATE;

  IF v_target.id IS NULL THEN RAISE EXCEPTION 'Target active member not found'; END IF;
  IF v_target.role = 'owner' THEN RAISE EXCEPTION 'Cannot demote organization owner; transfer ownership instead'; END IF;
  IF v_actor_role = 'admin' AND (v_target.role = 'admin' OR p_new_role = 'admin') THEN
    RAISE EXCEPTION 'Administrators cannot manage other administrators';
  END IF;

  UPDATE public.organization_members
  SET role = p_new_role
  WHERE id = v_target.id
  RETURNING * INTO v_updated;

  INSERT INTO public.notifications (organization_id, user_id, type, title, message, entity_type, entity_id)
  VALUES (p_org_id, p_target_user_id, 'role_changed', 'Role Updated', 'Your organization role has been updated to ' || p_new_role || '.', 'member', p_target_user_id);

  INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
  VALUES (p_org_id, v_uid, 'member_role_changed', 'member', p_target_user_id, 'Changed member role from ' || v_target.role || ' to ' || p_new_role);

  RETURN v_updated;
END;
$$;

-- 6. Remove Organization Member (preserves historical attribution)
CREATE OR REPLACE FUNCTION public.remove_organization_member(
  p_org_id uuid,
  p_target_user_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_actor_role text;
  v_target public.organization_members;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  v_actor_role := public.get_org_role(p_org_id, v_uid);
  IF v_actor_role NOT IN ('owner', 'admin') THEN RAISE EXCEPTION 'Insufficient permissions'; END IF;
  IF p_target_user_id = v_uid THEN RAISE EXCEPTION 'Use leave_organization to leave'; END IF;

  SELECT * INTO v_target
  FROM public.organization_members
  WHERE organization_id = p_org_id AND user_id = p_target_user_id AND status = 'active'
  FOR UPDATE;

  IF v_target.id IS NULL THEN RAISE EXCEPTION 'Active member not found'; END IF;
  IF v_target.role = 'owner' THEN RAISE EXCEPTION 'Cannot remove the organization owner'; END IF;
  IF v_actor_role = 'admin' AND v_target.role = 'admin' THEN
    RAISE EXCEPTION 'Administrators cannot remove other administrators';
  END IF;

  UPDATE public.organization_members
  SET status = 'removed', removed_at = now()
  WHERE id = v_target.id;

  DELETE FROM public.initiative_members
  WHERE organization_id = p_org_id AND user_id = p_target_user_id;

  INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
  VALUES (p_org_id, v_uid, 'member_removed', 'member', p_target_user_id, 'Removed member from organization');
END;
$$;

-- 7. Leave Organization
CREATE OR REPLACE FUNCTION public.leave_organization(p_org_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_member public.organization_members;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  SELECT * INTO v_member
  FROM public.organization_members
  WHERE organization_id = p_org_id AND user_id = v_uid AND status = 'active'
  FOR UPDATE;

  IF v_member.id IS NULL THEN RAISE EXCEPTION 'Membership not found'; END IF;
  IF v_member.role = 'owner' THEN
    RAISE EXCEPTION 'Organization owner must transfer ownership before leaving';
  END IF;

  UPDATE public.organization_members SET status = 'removed', removed_at = now() WHERE id = v_member.id;
  DELETE FROM public.initiative_members WHERE organization_id = p_org_id AND user_id = v_uid;

  INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
  VALUES (p_org_id, v_uid, 'member_left', 'member', v_uid, 'Member left organization');
END;
$$;

-- 8. Transfer Ownership (atomic)
CREATE OR REPLACE FUNCTION public.transfer_organization_ownership(
  p_org_id uuid,
  p_new_owner_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT public.has_org_role(p_org_id, ARRAY['owner'], v_uid) THEN
    RAISE EXCEPTION 'Only the current owner can transfer ownership';
  END IF;
  IF p_new_owner_id = v_uid THEN RAISE EXCEPTION 'Target user is already the owner'; END IF;
  IF NOT public.is_org_member(p_org_id, p_new_owner_id) THEN
    RAISE EXCEPTION 'New owner must be an active member of this organization';
  END IF;

  -- Demote current owner first so partial unique index remains satisfied
  UPDATE public.organization_members
  SET role = 'admin', title = 'Former Owner'
  WHERE organization_id = p_org_id AND user_id = v_uid AND status = 'active';

  UPDATE public.organization_members
  SET role = 'owner', title = 'Organization Owner'
  WHERE organization_id = p_org_id AND user_id = p_new_owner_id AND status = 'active';

  INSERT INTO public.notifications (organization_id, user_id, type, title, message, entity_type, entity_id)
  VALUES (p_org_id, p_new_owner_id, 'role_changed', 'Ownership Transferred', 'You are now the owner of this organization.', 'member', p_new_owner_id);

  INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
  VALUES (p_org_id, v_uid, 'ownership_transferred', 'organization', p_org_id, 'Transferred organization ownership');
END;
$$;

-- 9. Archive Organization (Owner only)
CREATE OR REPLACE FUNCTION public.archive_organization(p_org_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT public.has_org_role(p_org_id, ARRAY['owner'], v_uid) THEN
    RAISE EXCEPTION 'Only the organization owner can archive the organization';
  END IF;

  UPDATE public.organizations
  SET status = 'archived', archived_at = now()
  WHERE id = p_org_id AND status = 'active';

  INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
  VALUES (p_org_id, v_uid, 'organization_archived', 'organization', p_org_id, 'Archived organization');
END;
$$;

-- 10. Create Issue (Concurrency-safe ISS-### via row lock on organizations)
CREATE OR REPLACE FUNCTION public.create_issue(
  p_org_id uuid,
  p_title text,
  p_description text,
  p_category_id uuid DEFAULT NULL,
  p_priority text DEFAULT 'medium',
  p_location_detail text DEFAULT NULL
)
RETURNS public.issues
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_next_seq integer;
  v_ref text;
  v_issue public.issues;
  v_allow_reporting boolean;
  v_role text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT public.is_org_active(p_org_id) THEN RAISE EXCEPTION 'Organization is archived'; END IF;
  v_role := public.get_org_role(p_org_id, v_uid);
  IF v_role IS NULL THEN RAISE EXCEPTION 'Not an active member of this organization'; END IF;

  SELECT allow_member_issue_reporting INTO v_allow_reporting
  FROM public.organization_settings WHERE organization_id = p_org_id;

  IF v_role = 'member' AND COALESCE(v_allow_reporting, true) = false THEN
    RAISE EXCEPTION 'Member issue reporting is disabled in organization settings';
  END IF;

  UPDATE public.organizations
  SET issue_seq = issue_seq + 1
  WHERE id = p_org_id
  RETURNING issue_seq INTO v_next_seq;

  v_ref := 'ISS-' || lpad(v_next_seq::text, 3, '0');

  INSERT INTO public.issues (
    organization_id, reference_code, title, description, category_id, priority, location_detail, reported_by
  )
  VALUES (
    p_org_id, v_ref, trim(p_title), trim(p_description), p_category_id, p_priority, NULLIF(trim(p_location_detail), ''), v_uid
  )
  RETURNING * INTO v_issue;

  INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
  VALUES (p_org_id, v_uid, 'issue_created', 'issue', v_issue.id, 'Reported ' || v_ref || ': ' || v_issue.title);

  INSERT INTO public.notifications (organization_id, user_id, type, title, message, entity_type, entity_id)
  SELECT p_org_id, om.user_id, 'issue_status_changed', 'New Issue Reported', v_ref || ' — ' || v_issue.title, 'issue', v_issue.id
  FROM public.organization_members om
  WHERE om.organization_id = p_org_id
    AND om.status = 'active'
    AND om.role IN ('owner', 'admin', 'manager')
    AND om.user_id <> v_uid;

  RETURN v_issue;
END;
$$;

-- 11. Transition / Assign Issue (Manager+ only)
CREATE OR REPLACE FUNCTION public.transition_issue(
  p_issue_id uuid,
  p_new_status text DEFAULT NULL,
  p_assigned_to uuid DEFAULT NULL,
  p_resolution_notes text DEFAULT NULL,
  p_clear_assignee boolean DEFAULT false
)
RETURNS public.issues
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_issue public.issues;
  v_updated public.issues;
  v_final_status text;
  v_final_assignee uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT * INTO v_issue FROM public.issues WHERE id = p_issue_id FOR UPDATE;
  IF v_issue.id IS NULL THEN RAISE EXCEPTION 'Issue not found'; END IF;
  IF NOT public.is_org_active(v_issue.organization_id) THEN RAISE EXCEPTION 'Organization is archived'; END IF;
  IF NOT public.has_org_role(v_issue.organization_id, ARRAY['owner', 'admin', 'manager'], v_uid) THEN
    RAISE EXCEPTION 'Only managers, admins, or owners can transition or assign issues';
  END IF;

  v_final_status := COALESCE(p_new_status, v_issue.status);
  v_final_assignee := CASE WHEN p_clear_assignee THEN NULL ELSE COALESCE(p_assigned_to, v_issue.assigned_to) END;

  UPDATE public.issues
  SET status = v_final_status,
      assigned_to = v_final_assignee,
      resolution_notes = COALESCE(NULLIF(trim(p_resolution_notes), ''), resolution_notes),
      resolved_at = CASE WHEN v_final_status IN ('resolved', 'rejected') THEN COALESCE(resolved_at, now()) ELSE NULL END,
      resolved_by = CASE WHEN v_final_status IN ('resolved', 'rejected') THEN COALESCE(resolved_by, v_uid) ELSE NULL END,
      reopen_requested = CASE WHEN v_final_status IN ('open', 'under_review', 'in_progress') THEN false ELSE reopen_requested END
  WHERE id = p_issue_id
  RETURNING * INTO v_updated;

  IF p_assigned_to IS NOT NULL AND p_assigned_to IS DISTINCT FROM v_issue.assigned_to THEN
    INSERT INTO public.notifications (organization_id, user_id, type, title, message, entity_type, entity_id)
    VALUES (v_issue.organization_id, p_assigned_to, 'issue_assigned', 'Issue Assigned', 'You were assigned ' || v_issue.reference_code || ': ' || v_issue.title, 'issue', v_issue.id);
  END IF;

  IF p_new_status IS NOT NULL AND p_new_status <> v_issue.status AND v_issue.reported_by <> v_uid THEN
    INSERT INTO public.notifications (organization_id, user_id, type, title, message, entity_type, entity_id)
    VALUES (v_issue.organization_id, v_issue.reported_by, 'issue_status_changed', 'Issue Updated', v_issue.reference_code || ' status changed to ' || replace(v_final_status, '_', ' '), 'issue', v_issue.id);
  END IF;

  INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
  VALUES (v_issue.organization_id, v_uid, 'issue_updated', 'issue', v_issue.id, 'Updated ' || v_issue.reference_code || ' (' || replace(v_final_status, '_', ' ') || ')');

  RETURN v_updated;
END;
$$;

-- 12. Request Issue Reopen (original reporter on resolved/rejected issue)
CREATE OR REPLACE FUNCTION public.request_issue_reopen(p_issue_id uuid, p_reason text)
RETURNS public.issues
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_issue public.issues;
  v_updated public.issues;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT * INTO v_issue FROM public.issues WHERE id = p_issue_id FOR UPDATE;
  IF v_issue.id IS NULL THEN RAISE EXCEPTION 'Issue not found'; END IF;
  IF NOT public.is_org_member(v_issue.organization_id, v_uid) THEN RAISE EXCEPTION 'Access denied'; END IF;
  IF v_issue.reported_by <> v_uid THEN
    RAISE EXCEPTION 'Only the original reporter can request reopening';
  END IF;
  IF v_issue.status NOT IN ('resolved', 'rejected') THEN
    RAISE EXCEPTION 'Only resolved or rejected issues can be requested for reopening';
  END IF;

  UPDATE public.issues
  SET reopen_requested = true,
      reopen_reason = trim(p_reason),
      reopen_requested_by = v_uid,
      reopen_requested_at = now()
  WHERE id = p_issue_id
  RETURNING * INTO v_updated;

  INSERT INTO public.notifications (organization_id, user_id, type, title, message, entity_type, entity_id)
  SELECT v_issue.organization_id, om.user_id, 'issue_reopen_requested', 'Reopen Requested', v_issue.reference_code || ' reopen requested by reporter', 'issue', v_issue.id
  FROM public.organization_members om
  WHERE om.organization_id = v_issue.organization_id AND om.status = 'active' AND om.role IN ('owner', 'admin', 'manager');

  INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
  VALUES (v_issue.organization_id, v_uid, 'issue_reopen_requested', 'issue', v_issue.id, 'Requested reopening for ' || v_issue.reference_code);

  RETURN v_updated;
END;
$$;

-- 13. Decide Issue Reopen (Manager+ approval or decline)
CREATE OR REPLACE FUNCTION public.decide_issue_reopen(p_issue_id uuid, p_approve boolean)
RETURNS public.issues
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_issue public.issues;
  v_updated public.issues;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT * INTO v_issue FROM public.issues WHERE id = p_issue_id FOR UPDATE;
  IF v_issue.id IS NULL THEN RAISE EXCEPTION 'Issue not found'; END IF;
  IF NOT public.has_org_role(v_issue.organization_id, ARRAY['owner', 'admin', 'manager'], v_uid) THEN
    RAISE EXCEPTION 'Only authorized operational roles can approve reopening';
  END IF;

  UPDATE public.issues
  SET status = CASE WHEN p_approve THEN 'under_review' ELSE status END,
      reopen_requested = false,
      resolved_at = CASE WHEN p_approve THEN NULL ELSE resolved_at END,
      resolved_by = CASE WHEN p_approve THEN NULL ELSE resolved_by END
  WHERE id = p_issue_id
  RETURNING * INTO v_updated;

  INSERT INTO public.notifications (organization_id, user_id, type, title, message, entity_type, entity_id)
  VALUES (
    v_issue.organization_id,
    v_issue.reported_by,
    'issue_status_changed',
    CASE WHEN p_approve THEN 'Issue Reopened' ELSE 'Reopen Request Declined' END,
    v_issue.reference_code || CASE WHEN p_approve THEN ' has been reopened for review.' ELSE ' reopen request was declined.' END,
    'issue',
    v_issue.id
  );

  INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
  VALUES (
    v_issue.organization_id,
    v_uid,
    CASE WHEN p_approve THEN 'issue_reopened' ELSE 'issue_reopen_declined' END,
    'issue',
    v_issue.id,
    CASE WHEN p_approve THEN 'Approved reopen request for ' ELSE 'Declined reopen request for ' END || v_issue.reference_code
  );

  RETURN v_updated;
END;
$$;

-- 14. Create Task (Manager+, concurrency-safe TASK-###)
CREATE OR REPLACE FUNCTION public.create_task(
  p_org_id uuid,
  p_title text,
  p_description text DEFAULT NULL,
  p_priority text DEFAULT 'medium',
  p_assigned_to uuid DEFAULT NULL,
  p_due_date date DEFAULT NULL,
  p_issue_id uuid DEFAULT NULL,
  p_initiative_id uuid DEFAULT NULL
)
RETURNS public.tasks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_next_seq integer;
  v_ref text;
  v_task public.tasks;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT public.is_org_active(p_org_id) THEN RAISE EXCEPTION 'Organization is archived'; END IF;
  IF NOT public.has_org_role(p_org_id, ARRAY['owner', 'admin', 'manager'], v_uid) THEN
    RAISE EXCEPTION 'Only managers, admins, or owners can create tasks';
  END IF;

  UPDATE public.organizations
  SET task_seq = task_seq + 1
  WHERE id = p_org_id
  RETURNING task_seq INTO v_next_seq;

  v_ref := 'TASK-' || lpad(v_next_seq::text, 3, '0');

  INSERT INTO public.tasks (
    organization_id, reference_code, title, description, priority, assigned_to, due_date, issue_id, initiative_id, created_by
  )
  VALUES (
    p_org_id, v_ref, trim(p_title), NULLIF(trim(p_description), ''), p_priority, p_assigned_to, p_due_date, p_issue_id, p_initiative_id, v_uid
  )
  RETURNING * INTO v_task;

  IF p_assigned_to IS NOT NULL AND p_assigned_to <> v_uid THEN
    INSERT INTO public.notifications (organization_id, user_id, type, title, message, entity_type, entity_id)
    VALUES (p_org_id, p_assigned_to, 'task_assigned', 'New Task Assigned', v_ref || ' — ' || v_task.title, 'task', v_task.id);
  END IF;

  INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
  VALUES (p_org_id, v_uid, 'task_created', 'task', v_task.id, 'Created ' || v_ref || ': ' || v_task.title);

  RETURN v_task;
END;
$$;

-- 15. Update Task Status & Review (Members cannot approve their own work)
CREATE OR REPLACE FUNCTION public.update_task_status(
  p_task_id uuid,
  p_new_status text,
  p_review_notes text DEFAULT NULL
)
RETURNS public.tasks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_task public.tasks;
  v_role text;
  v_updated public.tasks;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT * INTO v_task FROM public.tasks WHERE id = p_task_id FOR UPDATE;
  IF v_task.id IS NULL THEN RAISE EXCEPTION 'Task not found'; END IF;
  IF NOT public.is_org_active(v_task.organization_id) THEN RAISE EXCEPTION 'Organization is archived'; END IF;

  v_role := public.get_org_role(v_task.organization_id, v_uid);
  IF v_role IS NULL THEN RAISE EXCEPTION 'Access denied'; END IF;

  IF v_role = 'member' THEN
    IF v_task.assigned_to <> v_uid THEN
      RAISE EXCEPTION 'Members can only update tasks assigned to them';
    END IF;
    IF p_new_status NOT IN ('in_progress', 'in_review') THEN
      RAISE EXCEPTION 'Members cannot approve or cancel tasks; submit for review instead';
    END IF;
  END IF;

  UPDATE public.tasks
  SET status = p_new_status,
      review_notes = COALESCE(NULLIF(trim(p_review_notes), ''), review_notes),
      submitted_for_review_at = CASE WHEN p_new_status = 'in_review' THEN now() ELSE submitted_for_review_at END,
      completed_at = CASE WHEN p_new_status = 'completed' THEN now() ELSE NULL END,
      approved_by = CASE WHEN p_new_status = 'completed' THEN v_uid ELSE NULL END
  WHERE id = p_task_id
  RETURNING * INTO v_updated;

  IF p_new_status = 'in_review' THEN
    INSERT INTO public.notifications (organization_id, user_id, type, title, message, entity_type, entity_id)
    SELECT v_task.organization_id, om.user_id, 'task_submitted', 'Task Ready for Review', v_task.reference_code || ' submitted for verification', 'task', v_task.id
    FROM public.organization_members om
    WHERE om.organization_id = v_task.organization_id AND om.status = 'active' AND om.role IN ('owner', 'admin', 'manager') AND om.user_id <> v_uid;
  ELSIF p_new_status IN ('completed', 'in_progress') AND v_task.assigned_to IS NOT NULL AND v_task.assigned_to <> v_uid THEN
    INSERT INTO public.notifications (organization_id, user_id, type, title, message, entity_type, entity_id)
    VALUES (
      v_task.organization_id,
      v_task.assigned_to,
      'task_reviewed',
      CASE WHEN p_new_status = 'completed' THEN 'Task Approved' ELSE 'Task Returned' END,
      v_task.reference_code || ' marked as ' || replace(p_new_status, '_', ' '),
      'task',
      v_task.id
    );
  END IF;

  INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
  VALUES (v_task.organization_id, v_uid, 'task_status_changed', 'task', v_task.id, v_task.reference_code || ' moved to ' || replace(p_new_status, '_', ' '));

  RETURN v_updated;
END;
$$;

-- 16. Save / Publish / Archive / Pin Announcement (Manager+)
CREATE OR REPLACE FUNCTION public.save_announcement(
  p_org_id uuid,
  p_announcement_id uuid DEFAULT NULL,
  p_title text DEFAULT NULL,
  p_content text DEFAULT NULL,
  p_is_pinned boolean DEFAULT false,
  p_publish boolean DEFAULT false,
  p_archive boolean DEFAULT false
)
RETURNS public.announcements
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ann public.announcements;
  v_was_published boolean := false;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT public.is_org_active(p_org_id) THEN RAISE EXCEPTION 'Organization is archived'; END IF;
  IF NOT public.has_org_role(p_org_id, ARRAY['owner', 'admin', 'manager'], v_uid) THEN
    RAISE EXCEPTION 'Only owners, admins, and managers can manage announcements';
  END IF;

  IF p_announcement_id IS NULL THEN
    INSERT INTO public.announcements (
      organization_id, title, content, is_pinned, status, author_id,
      published_by, published_at
    )
    VALUES (
      p_org_id, trim(p_title), trim(p_content), COALESCE(p_is_pinned, false),
      CASE WHEN p_publish THEN 'published' ELSE 'draft' END,
      v_uid,
      CASE WHEN p_publish THEN v_uid ELSE NULL END,
      CASE WHEN p_publish THEN now() ELSE NULL END
    )
    RETURNING * INTO v_ann;
  ELSE
    SELECT (status = 'published') INTO v_was_published FROM public.announcements WHERE id = p_announcement_id AND organization_id = p_org_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Announcement not found'; END IF;

    UPDATE public.announcements
    SET title = COALESCE(NULLIF(trim(p_title), ''), title),
        content = COALESCE(NULLIF(trim(p_content), ''), content),
        is_pinned = COALESCE(p_is_pinned, is_pinned),
        status = CASE WHEN p_archive THEN 'archived' WHEN p_publish THEN 'published' ELSE status END,
        published_by = CASE WHEN p_publish AND NOT v_was_published THEN v_uid ELSE published_by END,
        published_at = CASE WHEN p_publish AND NOT v_was_published THEN now() ELSE published_at END,
        archived_at = CASE WHEN p_archive THEN now() ELSE archived_at END
    WHERE id = p_announcement_id AND organization_id = p_org_id
    RETURNING * INTO v_ann;
  END IF;

  IF p_publish AND NOT v_was_published THEN
    INSERT INTO public.notifications (organization_id, user_id, type, title, message, entity_type, entity_id)
    SELECT p_org_id, om.user_id, 'announcement_published', 'New Announcement', v_ann.title, 'announcement', v_ann.id
    FROM public.organization_members om
    WHERE om.organization_id = p_org_id AND om.status = 'active' AND om.user_id <> v_uid;

    INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
    VALUES (p_org_id, v_uid, 'announcement_published', 'announcement', v_ann.id, 'Published announcement "' || v_ann.title || '"');
  END IF;

  RETURN v_ann;
END;
$$;

-- 17. Toggle Initiative Membership (enforces self-join & capacity under row lock)
CREATE OR REPLACE FUNCTION public.toggle_initiative_membership(p_initiative_id uuid, p_join boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_init public.initiatives;
  v_count integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT * INTO v_init FROM public.initiatives WHERE id = p_initiative_id FOR UPDATE;
  IF v_init.id IS NULL THEN RAISE EXCEPTION 'Initiative not found'; END IF;
  IF NOT public.is_org_member(v_init.organization_id, v_uid) THEN RAISE EXCEPTION 'Access denied'; END IF;
  IF NOT public.is_org_active(v_init.organization_id) THEN RAISE EXCEPTION 'Organization is archived'; END IF;

  IF p_join THEN
    IF v_init.status IN ('completed', 'cancelled') THEN
      RAISE EXCEPTION 'Cannot join a completed or cancelled initiative';
    END IF;
    IF NOT v_init.allow_self_join AND NOT public.has_org_role(v_init.organization_id, ARRAY['owner', 'admin', 'manager'], v_uid) THEN
      RAISE EXCEPTION 'Self-joining is disabled for this initiative';
    END IF;
    SELECT count(*) INTO v_count FROM public.initiative_members WHERE initiative_id = p_initiative_id;
    IF v_init.max_participants IS NOT NULL AND v_count >= v_init.max_participants THEN
      RAISE EXCEPTION 'Initiative participant capacity reached';
    END IF;

    INSERT INTO public.initiative_members (organization_id, initiative_id, user_id, role)
    VALUES (v_init.organization_id, p_initiative_id, v_uid, 'participant')
    ON CONFLICT (initiative_id, user_id) DO NOTHING;

    INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
    VALUES (v_init.organization_id, v_uid, 'initiative_joined', 'initiative', p_initiative_id, 'Joined initiative "' || v_init.title || '"');
  ELSE
    DELETE FROM public.initiative_members WHERE initiative_id = p_initiative_id AND user_id = v_uid;
    INSERT INTO public.activity_logs (organization_id, actor_id, action, entity_type, entity_id, summary)
    VALUES (v_init.organization_id, v_uid, 'initiative_left', 'initiative', p_initiative_id, 'Withdrew from initiative "' || v_init.title || '"');
  END IF;
END;
$$;

-- 18. Mark All Notifications Read
CREATE OR REPLACE FUNCTION public.mark_all_notifications_read(p_org_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  UPDATE public.notifications
  SET is_read = true, read_at = now()
  WHERE organization_id = p_org_id AND user_id = v_uid AND is_read = false;
END;
$$;

-- ============================================================================
-- SECTION 7: EXPLICIT GRANTS & LEAST-PRIVILEGE PERMISSIONS
-- ============================================================================

-- Schema usage
GRANT USAGE ON SCHEMA public TO authenticated;

-- Block anonymous direct table access on all 15 multi-tenant tables
REVOKE ALL ON TABLE
  public.profiles,
  public.organizations,
  public.organization_members,
  public.organization_invitations,
  public.organization_settings,
  public.issue_categories,
  public.issues,
  public.initiatives,
  public.tasks,
  public.announcements,
  public.initiative_members,
  public.comments,
  public.attachments,
  public.notifications,
  public.activity_logs
FROM PUBLIC, anon;

-- Grant authenticated table permissions strictly scoped by RLS policies
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, UPDATE ON public.organizations TO authenticated;
GRANT SELECT ON public.organization_members TO authenticated;
GRANT SELECT ON public.organization_invitations TO authenticated;
GRANT SELECT, UPDATE ON public.organization_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.issue_categories TO authenticated;
GRANT SELECT ON public.issues TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.initiatives TO authenticated;
GRANT SELECT ON public.tasks TO authenticated;
GRANT SELECT ON public.announcements TO authenticated;
GRANT SELECT ON public.initiative_members TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.comments TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.attachments TO authenticated;
GRANT SELECT, UPDATE ON public.notifications TO authenticated;
GRANT SELECT ON public.activity_logs TO authenticated;

-- Restrict authorization helpers & all 18 transactional RPCs strictly to authenticated users
REVOKE ALL ON FUNCTION public.is_org_member(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_org_role(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.has_org_role(uuid, text[], uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_org_active(uuid) FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.create_organization(text, text, text, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_organization_invitation(uuid, text, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.accept_organization_invitation(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.revoke_organization_invitation(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.change_member_role(uuid, uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.remove_organization_member(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.leave_organization(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.transfer_organization_ownership(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.archive_organization(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_issue(uuid, text, text, uuid, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.transition_issue(uuid, text, uuid, text, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.request_issue_reopen(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.decide_issue_reopen(uuid, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_task(uuid, text, text, text, uuid, date, uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.update_task_status(uuid, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.save_announcement(uuid, uuid, text, text, boolean, boolean, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.toggle_initiative_membership(uuid, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.mark_all_notifications_read(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.is_org_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_org_role(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_org_role(uuid, text[], uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_org_active(uuid) TO authenticated;

GRANT EXECUTE ON FUNCTION public.create_organization(text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_organization_invitation(uuid, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_organization_invitation(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_organization_invitation(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.change_member_role(uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_organization_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.leave_organization(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.transfer_organization_ownership(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.archive_organization(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_issue(uuid, text, text, uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.transition_issue(uuid, text, uuid, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.request_issue_reopen(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.decide_issue_reopen(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_task(uuid, text, text, text, uuid, date, uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_task_status(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_announcement(uuid, uuid, text, text, boolean, boolean, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.toggle_initiative_membership(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_all_notifications_read(uuid) TO authenticated;

COMMIT;
