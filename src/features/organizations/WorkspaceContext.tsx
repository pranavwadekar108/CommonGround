import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthContext';
import { queryKeys } from '../../lib/queryKeys';
import * as api from '../../lib/api';
import {
  createInitialPreviewState,
  PREVIEW_USER_IDS,
  type PreviewStoreState,
} from '../../lib/previewData';
import {
  formatReferenceCode,
  generateCryptographicToken,
  sha256Hex,
  slugifyOrganizationName,
  validateUploadFile,
} from '../../lib/domain';
import {
  canArchiveOrganization,
  canChangeMemberRole,
  canCreateTasks,
  canDecideIssueReopen,
  canDeleteComment,
  canInviteRole,
  canManageInitiatives,
  canManageIssues,
  canManageSettings,
  canPublishAnnouncements,
  canRemoveMember,
  canRequestIssueReopen,
  canTransferOwnership,
  canUpdateTaskStatus,
} from '../../lib/permissions';
import type {
  ActivityLog,
  Announcement,
  AttachmentItem,
  CommentItem,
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
} from '../../types/database';

export interface WorkspaceContextValue {
  mode: 'supabase' | 'preview';
  organization: Organization;
  role: OrgRole;
  currentUser: Profile;
  memberships: OrganizationMembershipSummary[];
  categories: IssueCategory[];
  members: OrganizationMember[];
  issues: Issue[];
  tasks: Task[];
  announcements: Announcement[];
  initiatives: Initiative[];
  initiativeMembers: InitiativeMember[];
  invitations: OrganizationInvitation[];
  notifications: NotificationItem[];
  activityLogs: ActivityLog[];
  comments: CommentItem[];
  settings: OrganizationSettings | null;
  serverAnalytics: api.ServerAnalyticsPayload | null;
  analyticsReferenceDate: string;
  isLoading: boolean;
  error: string | null;
  refetchAll: () => Promise<void>;
  basePath: string;
  // Preview-only persona switcher
  previewPersonas?: Profile[];
  switchPreviewPersona?: (userId: string) => void;
  // Operational mutations
  createIssue: (input: {
    title: string;
    description: string;
    categoryId?: string | null;
    priority: Priority;
    locationDetail?: string;
  }) => Promise<Issue>;
  transitionIssue: (input: {
    issueId: string;
    newStatus?: IssueStatus;
    assignedTo?: string | null;
    resolutionNotes?: string;
    clearAssignee?: boolean;
  }) => Promise<void>;
  requestReopen: (issueId: string, reason: string) => Promise<void>;
  decideReopen: (issueId: string, approve: boolean) => Promise<void>;
  createTask: (input: {
    title: string;
    description?: string;
    priority: Priority;
    assignedTo?: string | null;
    dueDate?: string | null;
    issueId?: string | null;
    initiativeId?: string | null;
  }) => Promise<Task>;
  updateTaskStatus: (input: {
    taskId: string;
    newStatus: TaskStatus;
    reviewNotes?: string;
  }) => Promise<void>;
  saveAnnouncement: (input: {
    announcementId?: string;
    title?: string;
    content?: string;
    isPinned?: boolean;
    publish?: boolean;
    archive?: boolean;
  }) => Promise<void>;
  createInitiative: (input: {
    title: string;
    description: string;
    category: string;
    coordinatorId?: string | null;
    startDate?: string | null;
    targetDate?: string | null;
    allowSelfJoin: boolean;
    maxParticipants?: number | null;
  }) => Promise<void>;
  toggleInitiativeJoin: (initiativeId: string, join: boolean) => Promise<void>;
  createInvitation: (input: {
    email: string;
    role: Exclude<OrgRole, 'owner'>;
  }) => Promise<{ rawToken: string; invitation: OrganizationInvitation }>;
  revokeInvitation: (invitationId: string) => Promise<void>;
  changeMemberRole: (targetUserId: string, newRole: Exclude<OrgRole, 'owner'>) => Promise<void>;
  removeMember: (targetUserId: string) => Promise<void>;
  leaveOrganization: () => Promise<void>;
  transferOwnership: (newOwnerId: string) => Promise<void>;
  archiveOrganization: () => Promise<void>;
  updateOrgSettings: (input: {
    name: string;
    location: string | null;
    description: string | null;
    settings: Partial<OrganizationSettings>;
  }) => Promise<void>;
  getComments: (entityType: 'issue' | 'task' | 'initiative', entityId: string) => Promise<CommentItem[]>;
  addComment: (input: {
    entityType: 'issue' | 'task' | 'initiative';
    entityId: string;
    body: string;
  }) => Promise<void>;
  deleteComment: (commentId: string, authorId: string) => Promise<void>;
  getAttachments: (
    entityType: 'issue' | 'task' | 'announcement',
    entityId: string
  ) => Promise<AttachmentItem[]>;
  uploadAttachment: (input: {
    entityType: 'issue' | 'task' | 'announcement';
    entityId: string;
    file: File;
  }) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  createPreviewOrganization?: (input: {
    name: string;
    community_type: Organization['community_type'];
    location?: string;
    description?: string;
  }) => Promise<Organization>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export const SupabaseWorkspaceProvider: React.FC<{
  slug: string;
  children: React.ReactNode;
}> = ({ slug, children }) => {
  const { user, profile, memberships, refreshMemberships } = useAuth();
  const qc = useQueryClient();

  const currentMembership = memberships.find((m) => m.organization.slug === slug);
  const org = currentMembership?.organization;
  const orgId = org?.id ?? '';

  const invalidateOrg = useCallback(async () => {
    if (!orgId) return;
    await qc.invalidateQueries({ queryKey: ['org', orgId] });
  }, [orgId, qc]);

  const categoriesQuery = useQuery({
    queryKey: queryKeys.categories(orgId),
    queryFn: () => api.fetchOrgCategories(orgId),
    enabled: Boolean(orgId),
  });

  const membersQuery = useQuery({
    queryKey: queryKeys.members(orgId),
    queryFn: () => api.fetchOrgMembers(orgId),
    enabled: Boolean(orgId),
  });

  const issuesQuery = useQuery({
    queryKey: queryKeys.issues(orgId),
    queryFn: () => api.fetchOrgIssues(orgId),
    enabled: Boolean(orgId),
  });

  const tasksQuery = useQuery({
    queryKey: queryKeys.tasks(orgId),
    queryFn: () => api.fetchOrgTasks(orgId),
    enabled: Boolean(orgId),
  });

  const announcementsQuery = useQuery({
    queryKey: queryKeys.announcements(orgId),
    queryFn: () => api.fetchOrgAnnouncements(orgId),
    enabled: Boolean(orgId),
  });

  const initiativesQuery = useQuery({
    queryKey: queryKeys.initiatives(orgId),
    queryFn: () => api.fetchOrgInitiatives(orgId),
    enabled: Boolean(orgId),
  });

  const invitationsQuery = useQuery({
    queryKey: queryKeys.invitations(orgId),
    queryFn: () => api.fetchOrgInvitations(orgId),
    enabled:
      Boolean(orgId) &&
      (currentMembership?.role === 'owner' || currentMembership?.role === 'admin'),
  });

  const notificationsQuery = useQuery({
    queryKey: queryKeys.notifications(orgId),
    queryFn: () => api.fetchNotifications(orgId),
    enabled: Boolean(orgId),
  });

  const activityQuery = useQuery({
    queryKey: queryKeys.activity(orgId),
    queryFn: () => api.fetchActivityLogs(orgId),
    enabled: Boolean(orgId),
  });

  const settingsQuery = useQuery({
    queryKey: queryKeys.settings(orgId),
    queryFn: () => api.fetchOrgSettings(orgId),
    enabled: Boolean(orgId),
  });

  const commentsQuery = useQuery({
    queryKey: ['org', orgId, 'comments-analytics'],
    queryFn: () => api.fetchOrgCommentsForAnalytics(orgId),
    enabled: Boolean(orgId),
  });

  const serverAnalyticsQuery = useQuery({
    queryKey: queryKeys.analytics(orgId),
    queryFn: () => api.fetchOrganizationAnalyticsRpc(orgId),
    enabled: Boolean(orgId),
  });

  if (!currentMembership || !org || !user) {
    return null;
  }

  const effectiveProfile: Profile = profile ?? {
    id: user.id,
    email: user.email ?? '',
    full_name:
      (user.user_metadata?.full_name as string | undefined) ||
      user.email?.split('@')[0] ||
      'Member',
    avatar_path: null,
    phone: null,
    bio: null,
    created_at: user.created_at ?? new Date().toISOString(),
    updated_at: user.updated_at ?? new Date().toISOString(),
  };

  const isLoading =
    categoriesQuery.isLoading ||
    membersQuery.isLoading ||
    issuesQuery.isLoading ||
    tasksQuery.isLoading ||
    announcementsQuery.isLoading ||
    initiativesQuery.isLoading;

  const firstError =
    categoriesQuery.error ||
    membersQuery.error ||
    issuesQuery.error ||
    tasksQuery.error ||
    announcementsQuery.error ||
    initiativesQuery.error;

  const value: WorkspaceContextValue = {
    mode: 'supabase',
    organization: org,
    role: currentMembership.role,
    currentUser: effectiveProfile,
    memberships,
    categories: categoriesQuery.data ?? [],
    members: membersQuery.data ?? [],
    issues: issuesQuery.data ?? [],
    tasks: tasksQuery.data ?? [],
    announcements: announcementsQuery.data ?? [],
    initiatives: initiativesQuery.data?.initiatives ?? [],
    initiativeMembers: initiativesQuery.data?.members ?? [],
    invitations: invitationsQuery.data ?? [],
    notifications: notificationsQuery.data ?? [],
    activityLogs: activityQuery.data ?? [],
    comments: commentsQuery.data ?? [],
    settings: settingsQuery.data ?? null,
    serverAnalytics: serverAnalyticsQuery.data ?? null,
    analyticsReferenceDate: new Date().toISOString().slice(0, 10),
    isLoading,
    error: firstError ? (firstError as Error).message : null,
    basePath: `/app/o/${org.slug}`,
    refetchAll: invalidateOrg,
    createIssue: async (input) => {
      const created = await api.createIssueRpc({ orgId: org.id, ...input });
      await invalidateOrg();
      return created;
    },
    transitionIssue: async (input) => {
      await api.transitionIssueRpc(input);
      await invalidateOrg();
    },
    requestReopen: async (issueId, reason) => {
      await api.requestIssueReopenRpc(issueId, reason);
      await invalidateOrg();
    },
    decideReopen: async (issueId, approve) => {
      await api.decideIssueReopenRpc(issueId, approve);
      await invalidateOrg();
    },
    createTask: async (input) => {
      const created = await api.createTaskRpc({ orgId: org.id, ...input });
      await invalidateOrg();
      return created;
    },
    updateTaskStatus: async (input) => {
      await api.updateTaskStatusRpc(input);
      await invalidateOrg();
    },
    saveAnnouncement: async (input) => {
      await api.saveAnnouncementRpc({ orgId: org.id, ...input });
      await invalidateOrg();
    },
    createInitiative: async (input) => {
      await api.createInitiativeDirect({ orgId: org.id, createdBy: user.id, ...input });
      await invalidateOrg();
    },
    toggleInitiativeJoin: async (initiativeId, join) => {
      await api.toggleInitiativeMembershipRpc(initiativeId, join);
      await invalidateOrg();
    },
    createInvitation: async (input) => {
      const res = await api.createInvitationWithRawToken({ orgId: org.id, ...input });
      await invalidateOrg();
      return res;
    },
    revokeInvitation: async (invitationId) => {
      await api.revokeInvitationRpc(invitationId);
      await invalidateOrg();
    },
    changeMemberRole: async (targetUserId, newRole) => {
      await api.changeMemberRoleRpc(org.id, targetUserId, newRole);
      await invalidateOrg();
    },
    removeMember: async (targetUserId) => {
      await api.removeMemberRpc(org.id, targetUserId);
      await invalidateOrg();
    },
    leaveOrganization: async () => {
      await api.leaveOrganizationRpc(org.id);
      await refreshMemberships();
    },
    transferOwnership: async (newOwnerId) => {
      await api.transferOwnershipRpc(org.id, newOwnerId);
      await Promise.all([invalidateOrg(), refreshMemberships()]);
    },
    archiveOrganization: async () => {
      await api.archiveOrganizationRpc(org.id);
      await Promise.all([invalidateOrg(), refreshMemberships()]);
    },
    updateOrgSettings: async (input) => {
      await api.updateOrgDetailsAndSettings({ orgId: org.id, ...input });
      await Promise.all([invalidateOrg(), refreshMemberships()]);
    },
    getComments: (entityType, entityId) => api.fetchComments(org.id, entityType, entityId),
    addComment: async (input) => {
      await api.postComment({ orgId: org.id, authorId: user.id, ...input });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['org', org.id, 'comments-analytics'] }),
        qc.invalidateQueries({ queryKey: queryKeys.analytics(org.id) }),
      ]);
    },
    deleteComment: async (commentId) => {
      await api.deleteCommentDirect(commentId);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['org', org.id, 'comments-analytics'] }),
        qc.invalidateQueries({ queryKey: queryKeys.analytics(org.id) }),
      ]);
    },
    getAttachments: (entityType, entityId) =>
      api.fetchEntityAttachments(org.id, entityType, entityId),
    uploadAttachment: async (input) => {
      await api.uploadPrivateAttachment({ orgId: org.id, uploadedBy: user.id, ...input });
      await qc.invalidateQueries({ queryKey: queryKeys.analytics(org.id) });
    },
    markNotificationRead: async (notificationId) => {
      await api.markNotificationReadDirect(notificationId);
      await qc.invalidateQueries({ queryKey: queryKeys.notifications(org.id) });
    },
    markAllNotificationsRead: async () => {
      await api.markAllNotificationsReadRpc(org.id);
      await qc.invalidateQueries({ queryKey: queryKeys.notifications(org.id) });
    },
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export const PreviewWorkspaceProvider: React.FC<{
  slug: string;
  children: React.ReactNode;
}> = ({ slug, children }) => {
  const [store, setStore] = useState<PreviewStoreState>(() => createInitialPreviewState());
  const [activeUserId, setActiveUserId] = useState<string>(PREVIEW_USER_IDS.priya);

  const currentUser = useMemo(
    () => store.profiles.find((p) => p.id === activeUserId) ?? store.profiles[0],
    [store.profiles, activeUserId]
  );

  const memberships = useMemo<OrganizationMembershipSummary[]>(() => {
    return store.members
      .filter((m) => m.user_id === currentUser.id && m.status === 'active')
      .map((m) => ({
        organization: store.organizations.find((o) => o.id === m.organization_id)!,
        role: m.role,
        status: m.status,
        title: m.title,
        joined_at: m.joined_at,
      }))
      .filter((m) => Boolean(m.organization));
  }, [store.members, store.organizations, currentUser.id]);

  const activeMembership =
    memberships.find((m) => m.organization.slug === slug) ?? memberships[0];

  const org = activeMembership.organization;
  const role = activeMembership.role;
  const profileMap = useMemo(
    () => new Map(store.profiles.map((p) => [p.id, p])),
    [store.profiles]
  );

  const categories = useMemo(
    () => store.categories.filter((c) => c.organization_id === org.id && c.is_active),
    [store.categories, org.id]
  );
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const members = useMemo(
    () =>
      store.members
        .filter((m) => m.organization_id === org.id)
        .map((m) => ({ ...m, profile: profileMap.get(m.user_id) })),
    [store.members, org.id, profileMap]
  );

  const issues = useMemo(
    () =>
      store.issues
        .filter((i) => i.organization_id === org.id)
        .map((i) => ({
          ...i,
          category: i.category_id ? catMap.get(i.category_id) ?? null : null,
          reporter: profileMap.get(i.reported_by) ?? null,
          assignee: i.assigned_to ? profileMap.get(i.assigned_to) ?? null : null,
        })),
    [store.issues, org.id, catMap, profileMap]
  );

  const initiatives = useMemo(
    () =>
      store.initiatives
        .filter((init) => init.organization_id === org.id)
        .map((init) => ({
          ...init,
          coordinator: init.coordinator_id ? profileMap.get(init.coordinator_id) ?? null : null,
        })),
    [store.initiatives, org.id, profileMap]
  );

  const issueMap = useMemo(() => new Map(issues.map((i) => [i.id, i])), [issues]);
  const initMap = useMemo(() => new Map(initiatives.map((i) => [i.id, i])), [initiatives]);

  const tasks = useMemo(
    () =>
      store.tasks
        .filter((t) => t.organization_id === org.id)
        .map((t) => ({
          ...t,
          assignee: t.assigned_to ? profileMap.get(t.assigned_to) ?? null : null,
          creator: profileMap.get(t.created_by) ?? null,
          issue: t.issue_id ? issueMap.get(t.issue_id) ?? null : null,
          initiative: t.initiative_id ? initMap.get(t.initiative_id) ?? null : null,
        })),
    [store.tasks, org.id, profileMap, issueMap, initMap]
  );

  const announcements = useMemo(
    () =>
      store.announcements
        .filter(
          (a) =>
            a.organization_id === org.id &&
            (a.status === 'published' || canPublishAnnouncements(role))
        )
        .map((a) => ({ ...a, author: profileMap.get(a.author_id) ?? null })),
    [store.announcements, org.id, role, profileMap]
  );

  const initiativeMembers = useMemo(
    () =>
      store.initiativeMembers
        .filter((im) => im.organization_id === org.id)
        .map((im) => ({ ...im, profile: profileMap.get(im.user_id) })),
    [store.initiativeMembers, org.id, profileMap]
  );

  const invitations = useMemo(
    () =>
      canManageSettings(role)
        ? store.invitations.filter((inv) => inv.organization_id === org.id)
        : [],
    [store.invitations, org.id, role]
  );

  const notifications = useMemo(
    () =>
      store.notifications.filter(
        (n) => n.organization_id === org.id && n.user_id === currentUser.id
      ),
    [store.notifications, org.id, currentUser.id]
  );

  const activityLogs = useMemo(
    () =>
      store.activityLogs
        .filter((a) => a.organization_id === org.id)
        .map((a) => ({ ...a, actor: a.actor_id ? profileMap.get(a.actor_id) ?? null : null })),
    [store.activityLogs, org.id, profileMap]
  );

  const settings = useMemo(
    () => store.settings.find((s) => s.organization_id === org.id) ?? null,
    [store.settings, org.id]
  );

  const value: WorkspaceContextValue = {
    mode: 'preview',
    organization: org,
    role,
    currentUser,
    memberships,
    categories,
    members,
    issues,
    tasks,
    announcements,
    initiatives,
    initiativeMembers,
    invitations,
    notifications,
    activityLogs,
    comments: store.comments.filter((c) => c.organization_id === org.id),
    settings,
    serverAnalytics: null,
    analyticsReferenceDate: '2026-12-07',
    isLoading: false,
    error: null,
    basePath: `/preview/o/${org.slug}`,
    previewPersonas: store.profiles,
    switchPreviewPersona: (uid) => setActiveUserId(uid),
    refetchAll: async () => {},
    createIssue: async (input) => {
      const now = new Date().toISOString();
      const nextSeq = org.issue_seq + 1;
      const newIssue: Issue = {
        id: crypto.randomUUID(),
        organization_id: org.id,
        reference_code: formatReferenceCode('ISS', nextSeq),
        title: input.title.trim(),
        description: input.description.trim(),
        category_id: input.categoryId ?? null,
        priority: input.priority,
        status: 'open',
        location_detail: input.locationDetail?.trim() || null,
        reported_by: currentUser.id,
        assigned_to: null,
        resolution_notes: null,
        reopen_requested: false,
        reopen_reason: null,
        reopen_requested_by: null,
        reopen_requested_at: null,
        resolved_at: null,
        resolved_by: null,
        created_at: now,
        updated_at: now,
      };
      setStore((prev) => ({
        ...prev,
        organizations: prev.organizations.map((o) =>
          o.id === org.id ? { ...o, issue_seq: nextSeq } : o
        ),
        issues: [newIssue, ...prev.issues],
        activityLogs: [
          {
            id: crypto.randomUUID(),
            organization_id: org.id,
            actor_id: currentUser.id,
            action: 'issue_created',
            entity_type: 'issue',
            entity_id: newIssue.id,
            summary: `Reported ${newIssue.reference_code}: ${newIssue.title}`,
            metadata: {},
            created_at: now,
          },
          ...prev.activityLogs,
        ],
      }));
      return newIssue;
    },
    transitionIssue: async (input) => {
      if (!canManageIssues(role)) {
        throw new Error('Only managers, admins, or owners can transition or assign issues.');
      }
      const now = new Date().toISOString();
      setStore((prev) => {
        const target = prev.issues.find((i) => i.id === input.issueId && i.organization_id === org.id);
        if (!target) return prev;
        const nextStatus = input.newStatus ?? target.status;
        return {
          ...prev,
          issues: prev.issues.map((i) =>
            i.id === target.id
              ? {
                  ...i,
                  status: nextStatus,
                  assigned_to: input.clearAssignee
                    ? null
                    : input.assignedTo !== undefined
                    ? input.assignedTo
                    : i.assigned_to,
                  resolution_notes: input.resolutionNotes ?? i.resolution_notes,
                  resolved_at:
                    nextStatus === 'resolved' || nextStatus === 'rejected'
                      ? i.resolved_at ?? now
                      : null,
                  resolved_by:
                    nextStatus === 'resolved' || nextStatus === 'rejected'
                      ? i.resolved_by ?? currentUser.id
                      : null,
                  updated_at: now,
                }
              : i
          ),
          activityLogs: [
            {
              id: crypto.randomUUID(),
              organization_id: org.id,
              actor_id: currentUser.id,
              action: 'issue_updated',
              entity_type: 'issue',
              entity_id: target.id,
              summary: `Updated ${target.reference_code} (${nextStatus.replace('_', ' ')})`,
              metadata: {},
              created_at: now,
            },
            ...prev.activityLogs,
          ],
        };
      });
    },
    requestReopen: async (issueId, reason) => {
      const target = store.issues.find((i) => i.id === issueId && i.organization_id === org.id);
      if (!target || !canRequestIssueReopen(currentUser.id, target)) {
        throw new Error('Only the original reporter can request reopening on a resolved issue.');
      }
      const now = new Date().toISOString();
      setStore((prev) => ({
        ...prev,
        issues: prev.issues.map((i) =>
          i.id === issueId
            ? {
                ...i,
                reopen_requested: true,
                reopen_reason: reason.trim(),
                reopen_requested_by: currentUser.id,
                reopen_requested_at: now,
              }
            : i
        ),
        activityLogs: [
          {
            id: crypto.randomUUID(),
            organization_id: org.id,
            actor_id: currentUser.id,
            action: 'issue_reopen_requested',
            entity_type: 'issue',
            entity_id: issueId,
            summary: `Requested reopening for ${target.reference_code}`,
            metadata: {},
            created_at: now,
          },
          ...prev.activityLogs,
        ],
      }));
    },
    decideReopen: async (issueId, approve) => {
      if (!canDecideIssueReopen(role)) {
        throw new Error('Only authorized operational roles can approve reopening.');
      }
      const now = new Date().toISOString();
      setStore((prev) => {
        const target = prev.issues.find((i) => i.id === issueId);
        if (!target) return prev;
        return {
          ...prev,
          issues: prev.issues.map((i) =>
            i.id === issueId
              ? {
                  ...i,
                  status: approve ? 'under_review' : i.status,
                  reopen_requested: false,
                  resolved_at: approve ? null : i.resolved_at,
                  resolved_by: approve ? null : i.resolved_by,
                }
              : i
          ),
          activityLogs: [
            {
              id: crypto.randomUUID(),
              organization_id: org.id,
              actor_id: currentUser.id,
              action: approve ? 'issue_reopened' : 'issue_reopen_declined',
              entity_type: 'issue',
              entity_id: issueId,
              summary: `${approve ? 'Approved' : 'Declined'} reopen request for ${target.reference_code}`,
              metadata: {},
              created_at: now,
            },
            ...prev.activityLogs,
          ],
        };
      });
    },
    createTask: async (input) => {
      if (!canCreateTasks(role)) {
        throw new Error('Only managers, admins, or owners can create tasks.');
      }
      const now = new Date().toISOString();
      const nextSeq = org.task_seq + 1;
      const newTask: Task = {
        id: crypto.randomUUID(),
        organization_id: org.id,
        reference_code: formatReferenceCode('TASK', nextSeq),
        title: input.title.trim(),
        description: input.description?.trim() || null,
        status: 'todo',
        priority: input.priority,
        issue_id: input.issueId ?? null,
        initiative_id: input.initiativeId ?? null,
        assigned_to: input.assignedTo ?? null,
        created_by: currentUser.id,
        approved_by: null,
        due_date: input.dueDate || null,
        submitted_for_review_at: null,
        completed_at: null,
        review_notes: null,
        created_at: now,
        updated_at: now,
      };
      setStore((prev) => ({
        ...prev,
        organizations: prev.organizations.map((o) =>
          o.id === org.id ? { ...o, task_seq: nextSeq } : o
        ),
        tasks: [newTask, ...prev.tasks],
        notifications:
          newTask.assigned_to && newTask.assigned_to !== currentUser.id
            ? [
                {
                  id: crypto.randomUUID(),
                  organization_id: org.id,
                  user_id: newTask.assigned_to,
                  type: 'task_assigned',
                  title: 'New Task Assigned',
                  message: `${newTask.reference_code} — ${newTask.title}`,
                  entity_type: 'task',
                  entity_id: newTask.id,
                  is_read: false,
                  read_at: null,
                  created_at: now,
                },
                ...prev.notifications,
              ]
            : prev.notifications,
        activityLogs: [
          {
            id: crypto.randomUUID(),
            organization_id: org.id,
            actor_id: currentUser.id,
            action: 'task_created',
            entity_type: 'task',
            entity_id: newTask.id,
            summary: `Created ${newTask.reference_code}: ${newTask.title}`,
            metadata: {},
            created_at: now,
          },
          ...prev.activityLogs,
        ],
      }));
      return newTask;
    },
    updateTaskStatus: async (input) => {
      const target = store.tasks.find((t) => t.id === input.taskId && t.organization_id === org.id);
      if (!target) throw new Error('Task not found.');
      const check = canUpdateTaskStatus(role, currentUser.id, target, input.newStatus);
      if (!check.allowed) throw new Error(check.reason);

      const now = new Date().toISOString();
      setStore((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === target.id
            ? {
                ...t,
                status: input.newStatus,
                review_notes: input.reviewNotes ?? t.review_notes,
                submitted_for_review_at:
                  input.newStatus === 'in_review' ? now : t.submitted_for_review_at,
                completed_at: input.newStatus === 'completed' ? now : null,
                approved_by: input.newStatus === 'completed' ? currentUser.id : null,
                updated_at: now,
              }
            : t
        ),
        activityLogs: [
          {
            id: crypto.randomUUID(),
            organization_id: org.id,
            actor_id: currentUser.id,
            action: 'task_status_changed',
            entity_type: 'task',
            entity_id: target.id,
            summary: `${target.reference_code} moved to ${input.newStatus.replace('_', ' ')}`,
            metadata: {},
            created_at: now,
          },
          ...prev.activityLogs,
        ],
      }));
    },
    saveAnnouncement: async (input) => {
      if (!canPublishAnnouncements(role)) {
        throw new Error('Only owners, admins, and managers can manage announcements.');
      }
      const now = new Date().toISOString();
      setStore((prev) => {
        if (!input.announcementId) {
          const created: Announcement = {
            id: crypto.randomUUID(),
            organization_id: org.id,
            title: (input.title ?? '').trim(),
            content: (input.content ?? '').trim(),
            status: input.publish ? 'published' : 'draft',
            is_pinned: Boolean(input.isPinned),
            author_id: currentUser.id,
            published_by: input.publish ? currentUser.id : null,
            published_at: input.publish ? now : null,
            archived_at: null,
            created_at: now,
            updated_at: now,
          };
          const notifs: NotificationItem[] = input.publish
            ? prev.members
                .filter(
                  (m) =>
                    m.organization_id === org.id &&
                    m.status === 'active' &&
                    m.user_id !== currentUser.id
                )
                .map((m) => ({
                  id: crypto.randomUUID(),
                  organization_id: org.id,
                  user_id: m.user_id,
                  type: 'announcement_published',
                  title: 'New Announcement',
                  message: created.title,
                  entity_type: 'announcement',
                  entity_id: created.id,
                  is_read: false,
                  read_at: null,
                  created_at: now,
                }))
            : [];

          return {
            ...prev,
            announcements: [created, ...prev.announcements],
            notifications: [...notifs, ...prev.notifications],
            activityLogs: input.publish
              ? [
                  {
                    id: crypto.randomUUID(),
                    organization_id: org.id,
                    actor_id: currentUser.id,
                    action: 'announcement_published',
                    entity_type: 'announcement',
                    entity_id: created.id,
                    summary: `Published announcement "${created.title}"`,
                    metadata: {},
                    created_at: now,
                  },
                  ...prev.activityLogs,
                ]
              : prev.activityLogs,
          };
        }

        const existing = prev.announcements.find((a) => a.id === input.announcementId);
        if (!existing) return prev;
        const newlyPublished = Boolean(input.publish && existing.status !== 'published');

        return {
          ...prev,
          announcements: prev.announcements.map((a) =>
            a.id === existing.id
              ? {
                  ...a,
                  title: input.title?.trim() || a.title,
                  content: input.content?.trim() || a.content,
                  is_pinned: input.isPinned !== undefined ? input.isPinned : a.is_pinned,
                  status: input.archive
                    ? 'archived'
                    : input.publish
                    ? 'published'
                    : a.status,
                  published_by: newlyPublished ? currentUser.id : a.published_by,
                  published_at: newlyPublished ? now : a.published_at,
                  archived_at: input.archive ? now : a.archived_at,
                  updated_at: now,
                }
              : a
          ),
          activityLogs: newlyPublished
            ? [
                {
                  id: crypto.randomUUID(),
                  organization_id: org.id,
                  actor_id: currentUser.id,
                  action: 'announcement_published',
                  entity_type: 'announcement',
                  entity_id: existing.id,
                  summary: `Published announcement "${input.title?.trim() || existing.title}"`,
                  metadata: {},
                  created_at: now,
                },
                ...prev.activityLogs,
              ]
            : prev.activityLogs,
        };
      });
    },
    createInitiative: async (input) => {
      if (!canManageInitiatives(role)) {
        throw new Error('Only managers, admins, or owners can create initiatives.');
      }
      const now = new Date().toISOString();
      const created: Initiative = {
        id: crypto.randomUUID(),
        organization_id: org.id,
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category.trim(),
        status: 'active',
        coordinator_id: input.coordinatorId ?? null,
        created_by: currentUser.id,
        start_date: input.startDate || null,
        target_date: input.targetDate || null,
        allow_self_join: input.allowSelfJoin,
        max_participants: input.maxParticipants ?? null,
        created_at: now,
        updated_at: now,
      };
      setStore((prev) => ({
        ...prev,
        initiatives: [created, ...prev.initiatives],
        activityLogs: [
          {
            id: crypto.randomUUID(),
            organization_id: org.id,
            actor_id: currentUser.id,
            action: 'initiative_created',
            entity_type: 'initiative',
            entity_id: created.id,
            summary: `Launched initiative "${created.title}"`,
            metadata: {},
            created_at: now,
          },
          ...prev.activityLogs,
        ],
      }));
    },
    toggleInitiativeJoin: async (initiativeId, join) => {
      const now = new Date().toISOString();
      const init = store.initiatives.find((i) => i.id === initiativeId);
      if (!init) throw new Error('Initiative not found.');
      if (join && !init.allow_self_join && !canManageInitiatives(role)) {
        throw new Error('Self-joining is disabled for this initiative.');
      }
      setStore((prev) => ({
        ...prev,
        initiativeMembers: join
          ? [
              ...prev.initiativeMembers.filter(
                (m) => !(m.initiative_id === initiativeId && m.user_id === currentUser.id)
              ),
              {
                id: crypto.randomUUID(),
                organization_id: org.id,
                initiative_id: initiativeId,
                user_id: currentUser.id,
                role: 'participant',
                joined_at: now,
              },
            ]
          : prev.initiativeMembers.filter(
              (m) => !(m.initiative_id === initiativeId && m.user_id === currentUser.id)
            ),
        activityLogs: [
          {
            id: crypto.randomUUID(),
            organization_id: org.id,
            actor_id: currentUser.id,
            action: join ? 'initiative_joined' : 'initiative_left',
            entity_type: 'initiative',
            entity_id: initiativeId,
            summary: `${join ? 'Joined' : 'Withdrew from'} initiative "${init.title}"`,
            metadata: {},
            created_at: now,
          },
          ...prev.activityLogs,
        ],
      }));
    },
    createInvitation: async (input) => {
      const check = canInviteRole(role, input.role);
      if (!check.allowed) throw new Error(check.reason);
      const rawToken = generateCryptographicToken(32);
      const tokenHash = await sha256Hex(rawToken);
      const now = new Date();
      const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const inv: OrganizationInvitation = {
        id: crypto.randomUUID(),
        organization_id: org.id,
        email: input.email.trim().toLowerCase(),
        role: input.role,
        token_hash: tokenHash,
        status: 'pending',
        invited_by: currentUser.id,
        accepted_by: null,
        expires_at: expires.toISOString(),
        accepted_at: null,
        created_at: now.toISOString(),
      };
      setStore((prev) => ({
        ...prev,
        invitations: [inv, ...prev.invitations],
        activityLogs: [
          {
            id: crypto.randomUUID(),
            organization_id: org.id,
            actor_id: currentUser.id,
            action: 'invitation_created',
            entity_type: 'invitation',
            entity_id: inv.id,
            summary: `Invited ${inv.email} as ${inv.role}`,
            metadata: {},
            created_at: now.toISOString(),
          },
          ...prev.activityLogs,
        ],
      }));
      return { rawToken, invitation: inv };
    },
    revokeInvitation: async (invitationId) => {
      if (!canManageSettings(role)) throw new Error('Insufficient permissions.');
      setStore((prev) => ({
        ...prev,
        invitations: prev.invitations.map((inv) =>
          inv.id === invitationId ? { ...inv, status: 'revoked' } : inv
        ),
      }));
    },
    changeMemberRole: async (targetUserId, newRole) => {
      const target = store.members.find(
        (m) => m.organization_id === org.id && m.user_id === targetUserId && m.status === 'active'
      );
      if (!target) throw new Error('Active member not found.');
      const check = canChangeMemberRole(role, currentUser.id, target.role, targetUserId, newRole);
      if (!check.allowed) throw new Error(check.reason);
      const now = new Date().toISOString();
      setStore((prev) => ({
        ...prev,
        members: prev.members.map((m) => (m.id === target.id ? { ...m, role: newRole } : m)),
        activityLogs: [
          {
            id: crypto.randomUUID(),
            organization_id: org.id,
            actor_id: currentUser.id,
            action: 'member_role_changed',
            entity_type: 'member',
            entity_id: targetUserId,
            summary: `Changed member role from ${target.role} to ${newRole}`,
            metadata: {},
            created_at: now,
          },
          ...prev.activityLogs,
        ],
      }));
    },
    removeMember: async (targetUserId) => {
      const target = store.members.find(
        (m) => m.organization_id === org.id && m.user_id === targetUserId && m.status === 'active'
      );
      if (!target) throw new Error('Active member not found.');
      const check = canRemoveMember(role, currentUser.id, target.role, targetUserId);
      if (!check.allowed) throw new Error(check.reason);
      const now = new Date().toISOString();
      setStore((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === target.id ? { ...m, status: 'removed', removed_at: now } : m
        ),
        activityLogs: [
          {
            id: crypto.randomUUID(),
            organization_id: org.id,
            actor_id: currentUser.id,
            action: 'member_removed',
            entity_type: 'member',
            entity_id: targetUserId,
            summary: 'Removed member from organization',
            metadata: {},
            created_at: now,
          },
          ...prev.activityLogs,
        ],
      }));
    },
    leaveOrganization: async () => {
      if (role === 'owner') {
        throw new Error('Organization owner must transfer ownership before leaving.');
      }
      const now = new Date().toISOString();
      setStore((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.organization_id === org.id && m.user_id === currentUser.id
            ? { ...m, status: 'removed', removed_at: now }
            : m
        ),
      }));
    },
    transferOwnership: async (newOwnerId) => {
      const targetActive = store.members.some(
        (m) => m.organization_id === org.id && m.user_id === newOwnerId && m.status === 'active'
      );
      const check = canTransferOwnership(role, currentUser.id, newOwnerId, targetActive);
      if (!check.allowed) throw new Error(check.reason);
      const now = new Date().toISOString();
      setStore((prev) => ({
        ...prev,
        members: prev.members.map((m) => {
          if (m.organization_id !== org.id) return m;
          if (m.user_id === currentUser.id) return { ...m, role: 'admin' };
          if (m.user_id === newOwnerId) return { ...m, role: 'owner' };
          return m;
        }),
        activityLogs: [
          {
            id: crypto.randomUUID(),
            organization_id: org.id,
            actor_id: currentUser.id,
            action: 'ownership_transferred',
            entity_type: 'organization',
            entity_id: org.id,
            summary: 'Transferred organization ownership',
            metadata: {},
            created_at: now,
          },
          ...prev.activityLogs,
        ],
      }));
    },
    archiveOrganization: async () => {
      if (!canArchiveOrganization(role)) {
        throw new Error('Only the organization owner can archive the organization.');
      }
      const now = new Date().toISOString();
      setStore((prev) => ({
        ...prev,
        organizations: prev.organizations.map((o) =>
          o.id === org.id ? { ...o, status: 'archived', archived_at: now } : o
        ),
      }));
    },
    updateOrgSettings: async (input) => {
      if (!canManageSettings(role)) throw new Error('Insufficient permissions.');
      setStore((prev) => ({
        ...prev,
        organizations: prev.organizations.map((o) =>
          o.id === org.id
            ? { ...o, name: input.name, location: input.location, description: input.description }
            : o
        ),
        settings: prev.settings.map((s) =>
          s.organization_id === org.id ? { ...s, ...input.settings } : s
        ),
      }));
    },
    getComments: async (entityType, entityId) => {
      return store.comments
        .filter((c) => {
          if (c.organization_id !== org.id) return false;
          if (entityType === 'issue') return c.issue_id === entityId;
          if (entityType === 'task') return c.task_id === entityId;
          return c.initiative_id === entityId;
        })
        .map((c) => ({ ...c, author: profileMap.get(c.author_id) ?? null }));
    },
    addComment: async (input) => {
      const now = new Date().toISOString();
      const created: CommentItem = {
        id: crypto.randomUUID(),
        organization_id: org.id,
        issue_id: input.entityType === 'issue' ? input.entityId : null,
        task_id: input.entityType === 'task' ? input.entityId : null,
        initiative_id: input.entityType === 'initiative' ? input.entityId : null,
        author_id: currentUser.id,
        body: input.body.trim(),
        is_edited: false,
        created_at: now,
        updated_at: now,
      };
      setStore((prev) => ({ ...prev, comments: [...prev.comments, created] }));
    },
    deleteComment: async (commentId, authorId) => {
      if (!canDeleteComment(role, currentUser.id, authorId)) {
        throw new Error('You do not have permission to delete this comment.');
      }
      setStore((prev) => ({
        ...prev,
        comments: prev.comments.filter((c) => c.id !== commentId),
      }));
    },
    getAttachments: async (entityType, entityId) => {
      return store.attachments.filter((a) => {
        if (a.organization_id !== org.id) return false;
        if (entityType === 'issue') return a.issue_id === entityId;
        if (entityType === 'task') return a.task_id === entityId;
        return a.announcement_id === entityId;
      });
    },
    uploadAttachment: async (input) => {
      const check = validateUploadFile('attachment', {
        name: input.file.name,
        type: input.file.type,
        size: input.file.size,
      });
      if (!check.valid) throw new Error(check.error);
      const now = new Date().toISOString();
      const item: AttachmentItem = {
        id: crypto.randomUUID(),
        organization_id: org.id,
        issue_id: input.entityType === 'issue' ? input.entityId : null,
        task_id: input.entityType === 'task' ? input.entityId : null,
        announcement_id: input.entityType === 'announcement' ? input.entityId : null,
        uploaded_by: currentUser.id,
        bucket_name: 'organization-files',
        storage_path: `${org.id}/${input.entityType}/${input.entityId}/${input.file.name}`,
        file_name: input.file.name,
        mime_type: input.file.type as AttachmentItem['mime_type'],
        size_bytes: input.file.size,
        created_at: now,
      };
      setStore((prev) => ({ ...prev, attachments: [item, ...prev.attachments] }));
    },
    markNotificationRead: async (notificationId) => {
      const now = new Date().toISOString();
      setStore((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === notificationId ? { ...n, is_read: true, read_at: now } : n
        ),
      }));
    },
    markAllNotificationsRead: async () => {
      const now = new Date().toISOString();
      setStore((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.organization_id === org.id && n.user_id === currentUser.id
            ? { ...n, is_read: true, read_at: now }
            : n
        ),
      }));
    },
    createPreviewOrganization: async (input) => {
      const now = new Date().toISOString();
      const newOrg: Organization = {
        id: crypto.randomUUID(),
        name: input.name.trim(),
        slug: slugifyOrganizationName(input.name) || `org-${Date.now()}`,
        community_type: input.community_type,
        location: input.location?.trim() || null,
        description: input.description?.trim() || null,
        logo_path: null,
        status: 'active',
        issue_seq: 0,
        task_seq: 0,
        created_by: currentUser.id,
        archived_at: null,
        created_at: now,
        updated_at: now,
      };
      setStore((prev) => ({
        ...prev,
        organizations: [...prev.organizations, newOrg],
        members: [
          ...prev.members,
          {
            id: crypto.randomUUID(),
            organization_id: newOrg.id,
            user_id: currentUser.id,
            role: 'owner',
            status: 'active',
            title: 'Organization Owner',
            joined_at: now,
            removed_at: null,
            updated_at: now,
          },
        ],
        settings: [
          ...prev.settings,
          {
            organization_id: newOrg.id,
            allow_member_issue_reporting: true,
            require_manager_review_before_resolve: true,
            allow_member_initiative_join: true,
            default_issue_priority: 'medium',
            timezone: 'Asia/Kolkata',
            notification_digest_enabled: true,
            updated_at: now,
          },
        ],
        categories: [
          ...prev.categories,
          {
            id: crypto.randomUUID(),
            organization_id: newOrg.id,
            name: 'General Operations',
            description: 'General community operations',
            color: '#2563EB',
            is_active: true,
            created_at: now,
          },
        ],
      }));
      return newOrg;
    },
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
