export type OrgRole = 'owner' | 'admin' | 'manager' | 'member';
export type CommunityType =
  | 'residential_society'
  | 'college_club'
  | 'neighborhood'
  | 'ngo'
  | 'community_org';

export type OrgStatus = 'active' | 'archived';
export type MemberStatus = 'active' | 'removed';
export type InvitationStatus = 'pending' | 'accepted' | 'revoked' | 'expired';

export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type IssueStatus = 'open' | 'under_review' | 'in_progress' | 'resolved' | 'rejected';
export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'completed' | 'cancelled';
export type AnnouncementStatus = 'draft' | 'published' | 'archived';
export type InitiativeStatus = 'planned' | 'active' | 'completed' | 'cancelled';

export type NotificationType =
  | 'issue_assigned'
  | 'issue_status_changed'
  | 'issue_reopen_requested'
  | 'task_assigned'
  | 'task_submitted'
  | 'task_reviewed'
  | 'announcement_published'
  | 'initiative_updated'
  | 'member_joined'
  | 'role_changed'
  | 'comment_added';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_path: string | null;
  phone: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  community_type: CommunityType;
  location: string | null;
  description: string | null;
  logo_path: string | null;
  status: OrgStatus;
  issue_seq: number;
  task_seq: number;
  created_by: string;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrganizationMember {
  id: string;
  organization_id: string;
  user_id: string;
  role: OrgRole;
  status: MemberStatus;
  title: string | null;
  joined_at: string;
  removed_at: string | null;
  updated_at: string;
  profile?: Profile;
}

export interface OrganizationMembershipSummary {
  organization: Organization;
  role: OrgRole;
  status: MemberStatus;
  title: string | null;
  joined_at: string;
}

export interface OrganizationInvitation {
  id: string;
  organization_id: string;
  email: string;
  role: Exclude<OrgRole, 'owner'>;
  token_hash: string;
  status: InvitationStatus;
  invited_by: string;
  accepted_by: string | null;
  expires_at: string;
  accepted_at: string | null;
  created_at: string;
}

export interface OrganizationSettings {
  organization_id: string;
  allow_member_issue_reporting: boolean;
  require_manager_review_before_resolve: boolean;
  allow_member_initiative_join: boolean;
  default_issue_priority: Priority;
  timezone: string;
  notification_digest_enabled: boolean;
  updated_at: string;
}

export interface IssueCategory {
  id: string;
  organization_id: string;
  name: string;
  description: string | null;
  color: string;
  is_active: boolean;
  created_at: string;
}

export interface Issue {
  id: string;
  organization_id: string;
  reference_code: string;
  title: string;
  description: string;
  category_id: string | null;
  priority: Priority;
  status: IssueStatus;
  location_detail: string | null;
  reported_by: string;
  assigned_to: string | null;
  resolution_notes: string | null;
  reopen_requested: boolean;
  reopen_reason: string | null;
  reopen_requested_by: string | null;
  reopen_requested_at: string | null;
  resolved_at: string | null;
  resolved_by: string | null;
  created_at: string;
  updated_at: string;
  category?: IssueCategory | null;
  reporter?: Profile | null;
  assignee?: Profile | null;
}

export interface Task {
  id: string;
  organization_id: string;
  reference_code: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: Priority;
  issue_id: string | null;
  initiative_id: string | null;
  assigned_to: string | null;
  created_by: string;
  approved_by: string | null;
  due_date: string | null;
  submitted_for_review_at: string | null;
  completed_at: string | null;
  review_notes: string | null;
  created_at: string;
  updated_at: string;
  assignee?: Profile | null;
  creator?: Profile | null;
  issue?: Pick<Issue, 'id' | 'reference_code' | 'title'> | null;
  initiative?: Pick<Initiative, 'id' | 'title'> | null;
}

export interface Announcement {
  id: string;
  organization_id: string;
  title: string;
  content: string;
  status: AnnouncementStatus;
  is_pinned: boolean;
  author_id: string;
  published_by: string | null;
  published_at: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  author?: Profile | null;
}

export interface Initiative {
  id: string;
  organization_id: string;
  title: string;
  description: string;
  category: string;
  status: InitiativeStatus;
  coordinator_id: string | null;
  created_by: string;
  start_date: string | null;
  target_date: string | null;
  allow_self_join: boolean;
  max_participants: number | null;
  created_at: string;
  updated_at: string;
  coordinator?: Profile | null;
}

export interface InitiativeMember {
  id: string;
  organization_id: string;
  initiative_id: string;
  user_id: string;
  role: 'coordinator' | 'participant';
  joined_at: string;
  profile?: Profile;
}

export interface CommentItem {
  id: string;
  organization_id: string;
  issue_id: string | null;
  task_id: string | null;
  initiative_id: string | null;
  author_id: string;
  body: string;
  is_edited: boolean;
  created_at: string;
  updated_at: string;
  author?: Profile | null;
}

export interface AttachmentItem {
  id: string;
  organization_id: string;
  issue_id: string | null;
  task_id: string | null;
  announcement_id: string | null;
  uploaded_by: string;
  bucket_name: 'organization-files';
  storage_path: string;
  file_name: string;
  mime_type: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';
  size_bytes: number;
  created_at: string;
  signed_url?: string;
}

export interface NotificationItem {
  id: string;
  organization_id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  entity_type: 'issue' | 'task' | 'announcement' | 'initiative' | 'member' | null;
  entity_id: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  organization_id: string;
  actor_id: string | null;
  action: string;
  entity_type:
    | 'organization'
    | 'member'
    | 'invitation'
    | 'issue'
    | 'task'
    | 'announcement'
    | 'initiative'
    | 'comment'
    | 'attachment'
    | 'settings';
  entity_id: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
  actor?: Profile | null;
}
