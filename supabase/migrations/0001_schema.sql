-- CommonGround PostgreSQL Schema Migration 0001
-- 15 Core Tables, Composite Foreign Keys, Constraints, Indexes, and Concurrency-Safe Sequences

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Profiles (1:1 with auth.users)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  avatar_path text,
  phone text,
  bio text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_profiles_email_lower ON public.profiles (lower(email));

-- 2. Organizations
CREATE TABLE public.organizations (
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

CREATE INDEX idx_organizations_status ON public.organizations (status);

-- 3. Organization Members
CREATE TABLE public.organization_members (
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
CREATE UNIQUE INDEX uq_org_single_active_owner
  ON public.organization_members (organization_id)
  WHERE role = 'owner' AND status = 'active';

CREATE INDEX idx_org_members_user_active
  ON public.organization_members (user_id, organization_id)
  WHERE status = 'active';

-- 4. Organization Invitations
CREATE TABLE public.organization_invitations (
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

CREATE INDEX idx_invitations_org_status ON public.organization_invitations (organization_id, status);
CREATE INDEX idx_invitations_email_lower ON public.organization_invitations (lower(email));

-- 5. Organization Settings
CREATE TABLE public.organization_settings (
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
CREATE TABLE public.issue_categories (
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
CREATE TABLE public.issues (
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

CREATE INDEX idx_issues_org_status ON public.issues (organization_id, status);
CREATE INDEX idx_issues_org_priority ON public.issues (organization_id, priority);
CREATE INDEX idx_issues_org_assigned ON public.issues (organization_id, assigned_to);
CREATE INDEX idx_issues_org_created ON public.issues (organization_id, created_at DESC);

-- 8. Initiatives (defined before tasks so tasks can composite-FK initiatives)
CREATE TABLE public.initiatives (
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

CREATE INDEX idx_initiatives_org_status ON public.initiatives (organization_id, status);

-- 9. Tasks
CREATE TABLE public.tasks (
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

CREATE INDEX idx_tasks_org_status ON public.tasks (organization_id, status);
CREATE INDEX idx_tasks_org_assignee ON public.tasks (organization_id, assigned_to);
CREATE INDEX idx_tasks_org_due_date ON public.tasks (organization_id, due_date);
CREATE INDEX idx_tasks_issue ON public.tasks (issue_id) WHERE issue_id IS NOT NULL;
CREATE INDEX idx_tasks_initiative ON public.tasks (initiative_id) WHERE initiative_id IS NOT NULL;

-- 10. Announcements
CREATE TABLE public.announcements (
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

CREATE INDEX idx_announcements_org_status ON public.announcements (organization_id, status, is_pinned DESC, published_at DESC);

-- 11. Initiative Members
CREATE TABLE public.initiative_members (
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

CREATE INDEX idx_initiative_members_user ON public.initiative_members (user_id, organization_id);

-- 12. Comments (belongs to exactly one issue, task, or initiative)
CREATE TABLE public.comments (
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

CREATE INDEX idx_comments_issue ON public.comments (issue_id, created_at) WHERE issue_id IS NOT NULL;
CREATE INDEX idx_comments_task ON public.comments (task_id, created_at) WHERE task_id IS NOT NULL;
CREATE INDEX idx_comments_initiative ON public.comments (initiative_id, created_at) WHERE initiative_id IS NOT NULL;

-- 13. Attachments (belongs to exactly one issue, task, or announcement)
CREATE TABLE public.attachments (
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

CREATE INDEX idx_attachments_org ON public.attachments (organization_id);

-- 14. Notifications
CREATE TABLE public.notifications (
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

CREATE INDEX idx_notifications_user_unread ON public.notifications (user_id, organization_id, is_read, created_at DESC);

-- 15. Activity Logs
CREATE TABLE public.activity_logs (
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

CREATE INDEX idx_activity_logs_org_created ON public.activity_logs (organization_id, created_at DESC);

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

CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_organizations_updated_at BEFORE UPDATE ON public.organizations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_org_members_updated_at BEFORE UPDATE ON public.organization_members FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_org_settings_updated_at BEFORE UPDATE ON public.organization_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_issues_updated_at BEFORE UPDATE ON public.issues FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_tasks_updated_at BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_announcements_updated_at BEFORE UPDATE ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_initiatives_updated_at BEFORE UPDATE ON public.initiatives FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_comments_updated_at BEFORE UPDATE ON public.comments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Trigger to enforce active member status on new assignments (while keeping historical attribution intact when removed later)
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

CREATE TRIGGER trg_issues_verify_active_assignee
  BEFORE INSERT OR UPDATE OF assigned_to ON public.issues
  FOR EACH ROW EXECUTE FUNCTION public.verify_active_assignee();

CREATE TRIGGER trg_tasks_verify_active_assignee
  BEFORE INSERT OR UPDATE OF assigned_to ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.verify_active_assignee();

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
