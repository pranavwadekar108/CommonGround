import { supabase } from './supabase';
import {
  formatReferenceCode,
  generateCryptographicToken,
  sha256Hex,
  validateUploadFile,
  type UploadKind,
} from './domain';
import type {
  ActivityLog,
  Announcement,
  AttachmentItem,
  CommentItem,
  CommunityType,
  Initiative,
  InitiativeMember,
  Issue,
  IssueCategory,
  IssueStatus,
  NotificationItem,
  OrgRole,
  Organization,
  OrganizationInvitation,
  OrganizationMember,
  OrganizationMembershipSummary,
  OrganizationSettings,
  Priority,
  Profile,
  Task,
  TaskStatus,
} from '../types/database';

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }
  return supabase;
}

export async function fetchUserProfile(userId: string): Promise<Profile | null> {
  const client = requireClient();
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateUserProfile(
  userId: string,
  updates: Partial<Pick<Profile, 'full_name' | 'phone' | 'bio' | 'avatar_path'>>
): Promise<Profile> {
  const client = requireClient();
  const { data, error } = await client
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function fetchUserMemberships(userId: string): Promise<OrganizationMembershipSummary[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('organization_members')
    .select('role, status, title, joined_at, organizations!inner(*)')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('joined_at', { ascending: true });

  if (error) throw error;
  return (data ?? []).map((row: Record<string, unknown>) => ({
    organization: row.organizations as Organization,
    role: row.role as OrgRole,
    status: row.status as 'active' | 'removed',
    title: (row.title as string | null) ?? null,
    joined_at: row.joined_at as string,
  }));
}

export async function createOrganizationRpc(params: {
  name: string;
  slug: string;
  community_type: CommunityType;
  location?: string;
  description?: string;
}): Promise<Organization> {
  const client = requireClient();
  const { data, error } = await client.rpc('create_organization', {
    p_name: params.name,
    p_slug: params.slug,
    p_community_type: params.community_type,
    p_location: params.location ?? null,
    p_description: params.description ?? null,
  });
  if (error) throw error;
  return data as Organization;
}

export async function fetchOrgCategories(orgId: string): Promise<IssueCategory[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('issue_categories')
    .select('*')
    .eq('organization_id', orgId)
    .eq('is_active', true)
    .order('name');
  if (error) throw error;
  return data ?? [];
}

export async function fetchOrgMembers(orgId: string): Promise<OrganizationMember[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('organization_members')
    .select('*, profile:profiles(*)')
    .eq('organization_id', orgId)
    .order('joined_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as OrganizationMember[];
}

export async function fetchOrgIssues(orgId: string): Promise<Issue[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('issues')
    .select('*, category:issue_categories(*), reporter:profiles!issues_reported_by_fkey(*), assignee:profiles!issues_assigned_to_fkey(*)')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Issue[];
}

export async function createIssueRpc(params: {
  orgId: string;
  title: string;
  description: string;
  categoryId?: string | null;
  priority: Priority;
  locationDetail?: string;
}): Promise<Issue> {
  const client = requireClient();
  const { data, error } = await client.rpc('create_issue', {
    p_org_id: params.orgId,
    p_title: params.title,
    p_description: params.description,
    p_category_id: params.categoryId ?? null,
    p_priority: params.priority,
    p_location_detail: params.locationDetail ?? null,
  });
  if (error) throw error;
  return data as Issue;
}

export async function transitionIssueRpc(params: {
  issueId: string;
  newStatus?: IssueStatus;
  assignedTo?: string | null;
  resolutionNotes?: string;
  clearAssignee?: boolean;
}): Promise<Issue> {
  const client = requireClient();
  const { data, error } = await client.rpc('transition_issue', {
    p_issue_id: params.issueId,
    p_new_status: params.newStatus ?? null,
    p_assigned_to: params.assignedTo ?? null,
    p_resolution_notes: params.resolutionNotes ?? null,
    p_clear_assignee: params.clearAssignee ?? false,
  });
  if (error) throw error;
  return data as Issue;
}

export async function requestIssueReopenRpc(issueId: string, reason: string): Promise<Issue> {
  const client = requireClient();
  const { data, error } = await client.rpc('request_issue_reopen', {
    p_issue_id: issueId,
    p_reason: reason,
  });
  if (error) throw error;
  return data as Issue;
}

export async function decideIssueReopenRpc(issueId: string, approve: boolean): Promise<Issue> {
  const client = requireClient();
  const { data, error } = await client.rpc('decide_issue_reopen', {
    p_issue_id: issueId,
    p_approve: approve,
  });
  if (error) throw error;
  return data as Issue;
}

export async function fetchOrgTasks(orgId: string): Promise<Task[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('tasks')
    .select(
      '*, assignee:profiles!tasks_assigned_to_fkey(*), creator:profiles!tasks_created_by_fkey(*), issue:issues(id, reference_code, title), initiative:initiatives(id, title)'
    )
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Task[];
}

export async function createTaskRpc(params: {
  orgId: string;
  title: string;
  description?: string;
  priority: Priority;
  assignedTo?: string | null;
  dueDate?: string | null;
  issueId?: string | null;
  initiativeId?: string | null;
}): Promise<Task> {
  const client = requireClient();
  const { data, error } = await client.rpc('create_task', {
    p_org_id: params.orgId,
    p_title: params.title,
    p_description: params.description ?? null,
    p_priority: params.priority,
    p_assigned_to: params.assignedTo ?? null,
    p_due_date: params.dueDate || null,
    p_issue_id: params.issueId ?? null,
    p_initiative_id: params.initiativeId ?? null,
  });
  if (error) throw error;
  return data as Task;
}

export async function updateTaskStatusRpc(params: {
  taskId: string;
  newStatus: TaskStatus;
  reviewNotes?: string;
}): Promise<Task> {
  const client = requireClient();
  const { data, error } = await client.rpc('update_task_status', {
    p_task_id: params.taskId,
    p_new_status: params.newStatus,
    p_review_notes: params.reviewNotes ?? null,
  });
  if (error) throw error;
  return data as Task;
}

export async function fetchOrgAnnouncements(orgId: string): Promise<Announcement[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('announcements')
    .select('*, author:profiles!announcements_author_id_fkey(*)')
    .eq('organization_id', orgId)
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Announcement[];
}

export async function saveAnnouncementRpc(params: {
  orgId: string;
  announcementId?: string;
  title?: string;
  content?: string;
  isPinned?: boolean;
  publish?: boolean;
  archive?: boolean;
}): Promise<Announcement> {
  const client = requireClient();
  const { data, error } = await client.rpc('save_announcement', {
    p_org_id: params.orgId,
    p_announcement_id: params.announcementId ?? null,
    p_title: params.title ?? null,
    p_content: params.content ?? null,
    p_is_pinned: params.isPinned ?? false,
    p_publish: params.publish ?? false,
    p_archive: params.archive ?? false,
  });
  if (error) throw error;
  return data as Announcement;
}

export async function fetchOrgInitiatives(orgId: string): Promise<{
  initiatives: Initiative[];
  members: InitiativeMember[];
}> {
  const client = requireClient();
  const [initRes, memRes] = await Promise.all([
    client
      .from('initiatives')
      .select('*, coordinator:profiles!initiatives_coordinator_id_fkey(*)')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false }),
    client
      .from('initiative_members')
      .select('*, profile:profiles(*)')
      .eq('organization_id', orgId),
  ]);
  if (initRes.error) throw initRes.error;
  if (memRes.error) throw memRes.error;
  return {
    initiatives: (initRes.data ?? []) as Initiative[],
    members: (memRes.data ?? []) as InitiativeMember[],
  };
}

export async function createInitiativeDirect(params: {
  orgId: string;
  title: string;
  description: string;
  category: string;
  coordinatorId?: string | null;
  createdBy: string;
  startDate?: string | null;
  targetDate?: string | null;
  allowSelfJoin: boolean;
  maxParticipants?: number | null;
}): Promise<Initiative> {
  const client = requireClient();
  const { data, error } = await client
    .from('initiatives')
    .insert({
      organization_id: params.orgId,
      title: params.title,
      description: params.description,
      category: params.category,
      status: 'active',
      coordinator_id: params.coordinatorId || null,
      created_by: params.createdBy,
      start_date: params.startDate || null,
      target_date: params.targetDate || null,
      allow_self_join: params.allowSelfJoin,
      max_participants: params.maxParticipants ?? null,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as Initiative;
}

export async function toggleInitiativeMembershipRpc(
  initiativeId: string,
  join: boolean
): Promise<void> {
  const client = requireClient();
  const { error } = await client.rpc('toggle_initiative_membership', {
    p_initiative_id: initiativeId,
    p_join: join,
  });
  if (error) throw error;
}

export async function fetchOrgInvitations(orgId: string): Promise<OrganizationInvitation[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('organization_invitations')
    .select('*')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as OrganizationInvitation[];
}

export async function createInvitationWithRawToken(params: {
  orgId: string;
  email: string;
  role: Exclude<OrgRole, 'owner'>;
}): Promise<{ invitation: OrganizationInvitation; rawToken: string }> {
  const client = requireClient();
  const rawToken = generateCryptographicToken(32);
  const tokenHash = await sha256Hex(rawToken);
  const { data, error } = await client.rpc('create_organization_invitation', {
    p_org_id: params.orgId,
    p_email: params.email,
    p_role: params.role,
    p_token_hash: tokenHash,
  });
  if (error) throw error;
  return { invitation: data as OrganizationInvitation, rawToken };
}

export async function acceptInvitationByToken(rawToken: string): Promise<Organization> {
  const client = requireClient();
  const tokenHash = await sha256Hex(rawToken.trim());
  const { data, error } = await client.rpc('accept_organization_invitation', {
    p_token_hash: tokenHash,
  });
  if (error) throw error;
  return data as Organization;
}

export async function revokeInvitationRpc(invitationId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.rpc('revoke_organization_invitation', {
    p_invitation_id: invitationId,
  });
  if (error) throw error;
}

export async function changeMemberRoleRpc(
  orgId: string,
  targetUserId: string,
  newRole: Exclude<OrgRole, 'owner'>
): Promise<void> {
  const client = requireClient();
  const { error } = await client.rpc('change_member_role', {
    p_org_id: orgId,
    p_target_user_id: targetUserId,
    p_new_role: newRole,
  });
  if (error) throw error;
}

export async function removeMemberRpc(orgId: string, targetUserId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.rpc('remove_organization_member', {
    p_org_id: orgId,
    p_target_user_id: targetUserId,
  });
  if (error) throw error;
}

export async function leaveOrganizationRpc(orgId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.rpc('leave_organization', { p_org_id: orgId });
  if (error) throw error;
}

export async function transferOwnershipRpc(orgId: string, newOwnerId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.rpc('transfer_organization_ownership', {
    p_org_id: orgId,
    p_new_owner_id: newOwnerId,
  });
  if (error) throw error;
}

export async function archiveOrganizationRpc(orgId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.rpc('archive_organization', { p_org_id: orgId });
  if (error) throw error;
}

export async function fetchComments(
  orgId: string,
  entityType: 'issue' | 'task' | 'initiative',
  entityId: string
): Promise<CommentItem[]> {
  const client = requireClient();
  const col =
    entityType === 'issue'
      ? 'issue_id'
      : entityType === 'task'
      ? 'task_id'
      : 'initiative_id';

  const { data, error } = await client
    .from('comments')
    .select('*, author:profiles(*)')
    .eq('organization_id', orgId)
    .eq(col, entityId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as CommentItem[];
}

export async function postComment(params: {
  orgId: string;
  entityType: 'issue' | 'task' | 'initiative';
  entityId: string;
  authorId: string;
  body: string;
}): Promise<CommentItem> {
  const client = requireClient();
  const payload = {
    organization_id: params.orgId,
    issue_id: params.entityType === 'issue' ? params.entityId : null,
    task_id: params.entityType === 'task' ? params.entityId : null,
    initiative_id: params.entityType === 'initiative' ? params.entityId : null,
    author_id: params.authorId,
    body: params.body.trim(),
  };
  const { data, error } = await client
    .from('comments')
    .insert(payload)
    .select('*, author:profiles(*)')
    .single();
  if (error) throw error;
  return data as CommentItem;
}

export async function deleteCommentDirect(commentId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('comments').delete().eq('id', commentId);
  if (error) throw error;
}

export async function fetchNotifications(orgId: string): Promise<NotificationItem[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('notifications')
    .select('*')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as NotificationItem[];
}

export async function markNotificationReadDirect(notificationId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('id', notificationId);
  if (error) throw error;
}

export async function markAllNotificationsReadRpc(orgId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.rpc('mark_all_notifications_read', { p_org_id: orgId });
  if (error) throw error;
}

export async function fetchActivityLogs(orgId: string): Promise<ActivityLog[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('activity_logs')
    .select('*, actor:profiles(*)')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as ActivityLog[];
}

export async function fetchOrgSettings(orgId: string): Promise<OrganizationSettings | null> {
  const client = requireClient();
  const { data, error } = await client
    .from('organization_settings')
    .select('*')
    .eq('organization_id', orgId)
    .maybeSingle();
  if (error) throw error;
  return data as OrganizationSettings | null;
}

export async function updateOrgDetailsAndSettings(params: {
  orgId: string;
  name: string;
  location: string | null;
  description: string | null;
  settings: Partial<OrganizationSettings>;
}): Promise<void> {
  const client = requireClient();
  const [orgRes, setRes] = await Promise.all([
    client
      .from('organizations')
      .update({
        name: params.name,
        location: params.location,
        description: params.description,
      })
      .eq('id', params.orgId),
    client.from('organization_settings').update(params.settings).eq('organization_id', params.orgId),
  ]);
  if (orgRes.error) throw orgRes.error;
  if (setRes.error) throw setRes.error;
}

export async function uploadPrivateAttachment(params: {
  orgId: string;
  entityType: 'issue' | 'task' | 'announcement';
  entityId: string;
  uploadedBy: string;
  file: File;
}): Promise<AttachmentItem> {
  const client = requireClient();
  const check = validateUploadFile('attachment', {
    name: params.file.name,
    type: params.file.type,
    size: params.file.size,
  });
  if (!check.valid) {
    throw new Error(check.error);
  }

  const safeName = params.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${params.orgId}/${params.entityType}/${params.entityId}/${Date.now()}-${safeName}`;

  const { error: uploadError } = await client.storage
    .from('organization-files')
    .upload(storagePath, params.file, { contentType: params.file.type, upsert: false });

  if (uploadError) throw uploadError;

  const { data, error: metaError } = await client
    .from('attachments')
    .insert({
      organization_id: params.orgId,
      issue_id: params.entityType === 'issue' ? params.entityId : null,
      task_id: params.entityType === 'task' ? params.entityId : null,
      announcement_id: params.entityType === 'announcement' ? params.entityId : null,
      uploaded_by: params.uploadedBy,
      bucket_name: 'organization-files',
      storage_path: storagePath,
      file_name: params.file.name,
      mime_type: params.file.type as AttachmentItem['mime_type'],
      size_bytes: params.file.size,
    })
    .select('*')
    .single();

  if (metaError) {
    // Clean up orphaned file if metadata insert fails
    await client.storage.from('organization-files').remove([storagePath]);
    throw metaError;
  }

  return data as AttachmentItem;
}

export async function fetchEntityAttachments(
  orgId: string,
  entityType: 'issue' | 'task' | 'announcement',
  entityId: string
): Promise<AttachmentItem[]> {
  const client = requireClient();
  const col =
    entityType === 'issue'
      ? 'issue_id'
      : entityType === 'task'
      ? 'task_id'
      : 'announcement_id';
  const { data, error } = await client
    .from('attachments')
    .select('*')
    .eq('organization_id', orgId)
    .eq(col, entityId)
    .order('created_at', { ascending: false });
  if (error) throw error;

  const items = (data ?? []) as AttachmentItem[];
  // Generate short-lived signed URLs (120 seconds)
  return Promise.all(
    items.map(async (item) => {
      const { data: signed } = await client.storage
        .from(item.bucket_name)
        .createSignedUrl(item.storage_path, 120);
      return { ...item, signed_url: signed?.signedUrl };
    })
  );
}

export async function uploadPrivateProfileOrOrgAsset(
  kind: Extract<UploadKind, 'avatar' | 'logo'>,
  ownerId: string,
  file: File
): Promise<string> {
  const client = requireClient();
  const check = validateUploadFile(kind, {
    name: file.name,
    type: file.type,
    size: file.size,
  });
  if (!check.valid) throw new Error(check.error);

  const bucket = kind === 'avatar' ? 'avatars' : 'organization-logos';
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${ownerId}/${Date.now()}-${safeName}`;
  const { error } = await client.storage.from(bucket).upload(path, file, {
    contentType: file.type,
    upsert: true,
  });
  if (error) throw error;
  return path;
}

export async function getSignedAssetUrl(
  bucket: 'avatars' | 'organization-logos' | 'organization-files',
  path: string | null
): Promise<string | null> {
  if (!path || !supabase) return null;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 180);
  if (error) return null;
  return data.signedUrl;
}

export interface ServerAnalyticsPayload {
  kpis: {
    total_issues: number;
    open_issues: number;
    resolved_issues: number;
    urgent_unresolved: number;
    active_tasks: number;
    overdue_tasks: number;
    completed_tasks: number;
    in_review_tasks: number;
    active_initiatives: number;
    active_members: number;
  };
  resolution: {
    avg_hours: number | null;
    median_hours: number | null;
    sample_count: number;
  };
  task_deadlines: {
    completed_on_time: number;
    completed_late: number;
    currently_overdue: number;
    upcoming_on_track: number;
    no_due_date: number;
  };
  role_distribution: Array<{ role: OrgRole; count: number }>;
  activity_heatmap: Array<{ date: string; count: number }>;
}

export async function fetchOrganizationAnalyticsRpc(
  orgId: string,
  startDate?: string | null,
  endDate?: string | null
): Promise<ServerAnalyticsPayload | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('get_organization_analytics', {
    p_org_id: orgId,
    p_start_date: startDate || null,
    p_end_date: endDate || null,
  });
  if (error) {
    // Gracefully fall back if migration 0005 has not been applied yet
    return null;
  }
  return data as ServerAnalyticsPayload;
}

export async function fetchOrgCommentsForAnalytics(orgId: string): Promise<CommentItem[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('comments')
    .select('*')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) return [];
  return (data ?? []) as CommentItem[];
}

export { formatReferenceCode };
