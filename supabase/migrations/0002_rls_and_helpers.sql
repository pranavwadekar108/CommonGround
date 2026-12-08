-- CommonGround PostgreSQL Migration 0002
-- Row Level Security (RLS) Policies and Authorization Helper Functions

-- Enable RLS on all 15 application tables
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

-- Authorization Helpers (SECURITY DEFINER with fixed search_path)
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

REVOKE ALL ON FUNCTION public.is_org_member(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_org_role(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_org_role(uuid, text[], uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_org_active(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_org_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_org_role(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_org_role(uuid, text[], uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_org_active(uuid) TO authenticated;

-- 1. Profiles Policies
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

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- 2. Organizations Policies
CREATE POLICY "Active members can view their organizations"
  ON public.organizations FOR SELECT
  TO authenticated
  USING (public.is_org_member(id));

CREATE POLICY "Owners and admins can update active organization metadata"
  ON public.organizations FOR UPDATE
  TO authenticated
  USING (public.has_org_role(id, ARRAY['owner', 'admin']) AND status = 'active')
  WITH CHECK (public.has_org_role(id, ARRAY['owner', 'admin']) AND status = 'active');

-- Direct INSERT/DELETE blocked (must use RPC create_organization / archive_organization)

-- 3. Organization Members Policies
CREATE POLICY "Active members can view organization member directory"
  ON public.organization_members FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

-- Direct INSERT/UPDATE/DELETE blocked (must use transactional RPCs to prevent self-promotion or leaving org without owner)

-- 4. Organization Invitations Policies
CREATE POLICY "Owners and admins can view organization invitations"
  ON public.organization_invitations FOR SELECT
  TO authenticated
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin']));

-- Direct INSERT/UPDATE/DELETE blocked (must use create_organization_invitation / accept_organization_invitation / revoke_organization_invitation RPCs)

-- 5. Organization Settings Policies
CREATE POLICY "Members can view organization settings"
  ON public.organization_settings FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY "Owners and admins can update organization settings"
  ON public.organization_settings FOR UPDATE
  TO authenticated
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin']) AND public.is_org_active(organization_id))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin']) AND public.is_org_active(organization_id));

-- 6. Issue Categories Policies
CREATE POLICY "Members can view issue categories"
  ON public.issue_categories FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY "Owners and admins can manage issue categories"
  ON public.issue_categories FOR ALL
  TO authenticated
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin']) AND public.is_org_active(organization_id))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin']) AND public.is_org_active(organization_id));

-- 7. Issues Policies (Writes controlled via RPCs to enforce reference numbers, permissions, and audit logs)
CREATE POLICY "Members can view organization issues"
  ON public.issues FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

-- 8. Tasks Policies (Writes controlled via RPCs to enforce TASK-###, permissions, and prevent self-approval)
CREATE POLICY "Members can view organization tasks"
  ON public.tasks FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

-- 9. Announcements Policies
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

-- Direct INSERT/UPDATE/DELETE blocked (must use announcement RPCs)

-- 10. Initiatives Policies
CREATE POLICY "Members can view organization initiatives"
  ON public.initiatives FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY "Managers+ can insert initiatives"
  ON public.initiatives FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager'])
    AND public.is_org_active(organization_id)
    AND created_by = auth.uid()
  );

CREATE POLICY "Managers+ can update initiatives"
  ON public.initiatives FOR UPDATE
  TO authenticated
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager']) AND public.is_org_active(organization_id))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager']) AND public.is_org_active(organization_id));

-- 11. Initiative Members Policies
CREATE POLICY "Members can view initiative participants"
  ON public.initiative_members FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

-- Direct INSERT/DELETE controlled via toggle_initiative_membership RPC

-- 12. Comments Policies
CREATE POLICY "Members can view comments in their organization"
  ON public.comments FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY "Active members can post comments"
  ON public.comments FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_org_member(organization_id)
    AND public.is_org_active(organization_id)
    AND author_id = auth.uid()
  );

CREATE POLICY "Authors can edit their own comments"
  ON public.comments FOR UPDATE
  TO authenticated
  USING (author_id = auth.uid() AND public.is_org_member(organization_id) AND public.is_org_active(organization_id))
  WITH CHECK (author_id = auth.uid() AND public.is_org_member(organization_id) AND public.is_org_active(organization_id));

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
CREATE POLICY "Members can view organization attachment metadata"
  ON public.attachments FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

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

-- 14. Notifications Policies (Users can only view and mark their own notifications read; creation is server-RPC only)
CREATE POLICY "Users can view their own notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() AND public.is_org_member(organization_id));

CREATE POLICY "Users can mark their own notifications read"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() AND public.is_org_member(organization_id))
  WITH CHECK (user_id = auth.uid() AND public.is_org_member(organization_id));

-- 15. Activity Logs Policies (Read-only for org members; inserts happen strictly inside SECURITY DEFINER RPCs)
CREATE POLICY "Members can view organization activity logs"
  ON public.activity_logs FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));
