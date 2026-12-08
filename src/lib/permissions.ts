import type { Issue, OrgRole, Task, TaskStatus } from '../types/database';

const ROLE_WEIGHT: Record<OrgRole, number> = {
  owner: 4,
  admin: 3,
  manager: 2,
  member: 1,
};

export function hasAtLeastRole(role: OrgRole | null | undefined, minRole: OrgRole): boolean {
  if (!role) return false;
  return ROLE_WEIGHT[role] >= ROLE_WEIGHT[minRole];
}

export function canManageIssues(role: OrgRole | null | undefined): boolean {
  return hasAtLeastRole(role, 'manager');
}

export function canCreateTasks(role: OrgRole | null | undefined): boolean {
  return hasAtLeastRole(role, 'manager');
}

export function canApproveOrCancelTasks(role: OrgRole | null | undefined): boolean {
  return hasAtLeastRole(role, 'manager');
}

export function canUpdateTaskStatus(
  role: OrgRole | null | undefined,
  actorUserId: string,
  task: Pick<Task, 'assigned_to' | 'status'>,
  nextStatus: TaskStatus
): { allowed: boolean; reason?: string } {
  if (!role) {
    return { allowed: false, reason: 'Active organization membership required' };
  }

  if (hasAtLeastRole(role, 'manager')) {
    return { allowed: true };
  }

  // Ordinary members can only move tasks assigned to them into in_progress or in_review
  if (task.assigned_to !== actorUserId) {
    return { allowed: false, reason: 'Members can only update tasks assigned to them' };
  }

  if (nextStatus === 'completed' || nextStatus === 'cancelled' || nextStatus === 'todo') {
    return {
      allowed: false,
      reason: 'Members cannot approve or cancel tasks; submit for review instead',
    };
  }

  return { allowed: true };
}

export function canPublishAnnouncements(role: OrgRole | null | undefined): boolean {
  return hasAtLeastRole(role, 'manager');
}

export function canManageInitiatives(role: OrgRole | null | undefined): boolean {
  return hasAtLeastRole(role, 'manager');
}

export function canManageSettings(role: OrgRole | null | undefined): boolean {
  return hasAtLeastRole(role, 'admin');
}

export function canInviteRole(
  actorRole: OrgRole | null | undefined,
  targetRole: Exclude<OrgRole, 'owner'>
): { allowed: boolean; reason?: string } {
  if (!actorRole || !hasAtLeastRole(actorRole, 'admin')) {
    return { allowed: false, reason: 'Only owners and administrators can invite members' };
  }
  if (actorRole === 'admin' && targetRole === 'admin') {
    return { allowed: false, reason: 'Administrators cannot invite other administrators' };
  }
  return { allowed: true };
}

export function canChangeMemberRole(
  actorRole: OrgRole | null | undefined,
  actorUserId: string,
  targetRole: OrgRole,
  targetUserId: string,
  nextRole: Exclude<OrgRole, 'owner'>
): { allowed: boolean; reason?: string } {
  if (!actorRole || !hasAtLeastRole(actorRole, 'admin')) {
    return { allowed: false, reason: 'Insufficient permissions to change member roles' };
  }
  if (actorUserId === targetUserId) {
    return { allowed: false, reason: 'Members cannot promote or change their own role' };
  }
  if (targetRole === 'owner') {
    return { allowed: false, reason: 'Owner role can only be changed via ownership transfer' };
  }
  if (actorRole === 'admin' && (targetRole === 'admin' || nextRole === 'admin')) {
    return { allowed: false, reason: 'Administrators cannot manage other administrators' };
  }
  return { allowed: true };
}

export function canRemoveMember(
  actorRole: OrgRole | null | undefined,
  actorUserId: string,
  targetRole: OrgRole,
  targetUserId: string
): { allowed: boolean; reason?: string } {
  if (!actorRole || !hasAtLeastRole(actorRole, 'admin')) {
    return { allowed: false, reason: 'Only owners and administrators can remove members' };
  }
  if (actorUserId === targetUserId) {
    return { allowed: false, reason: 'Use leave organization to remove yourself' };
  }
  if (targetRole === 'owner') {
    return { allowed: false, reason: 'Cannot remove the organization owner' };
  }
  if (actorRole === 'admin' && targetRole === 'admin') {
    return { allowed: false, reason: 'Administrators cannot remove other administrators' };
  }
  return { allowed: true };
}

export function canTransferOwnership(
  actorRole: OrgRole | null | undefined,
  actorUserId: string,
  targetUserId: string,
  targetIsActiveMember: boolean
): { allowed: boolean; reason?: string } {
  if (actorRole !== 'owner') {
    return { allowed: false, reason: 'Only the current owner can transfer ownership' };
  }
  if (!targetIsActiveMember) {
    return { allowed: false, reason: 'New owner must be an active member' };
  }
  if (actorUserId === targetUserId) {
    return { allowed: false, reason: 'You are already the owner' };
  }
  return { allowed: true };
}

export function canArchiveOrganization(actorRole: OrgRole | null | undefined): boolean {
  return actorRole === 'owner';
}

export function canRequestIssueReopen(
  actorUserId: string,
  issue: Pick<Issue, 'reported_by' | 'status' | 'reopen_requested'>
): boolean {
  return (
    issue.reported_by === actorUserId &&
    (issue.status === 'resolved' || issue.status === 'rejected') &&
    !issue.reopen_requested
  );
}

export function canDecideIssueReopen(role: OrgRole | null | undefined): boolean {
  return hasAtLeastRole(role, 'manager');
}

export function canDeleteComment(
  role: OrgRole | null | undefined,
  actorUserId: string,
  commentAuthorId: string
): boolean {
  if (!role) return false;
  return actorUserId === commentAuthorId || hasAtLeastRole(role, 'manager');
}

export function isSameOrganization(orgId: string, recordOrgId: string): boolean {
  return Boolean(orgId) && orgId === recordOrgId;
}
