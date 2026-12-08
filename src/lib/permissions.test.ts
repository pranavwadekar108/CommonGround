import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canApproveOrCancelTasks,
  canArchiveOrganization,
  canChangeMemberRole,
  canCreateTasks,
  canDecideIssueReopen,
  canDeleteComment,
  canInviteRole,
  canManageIssues,
  canPublishAnnouncements,
  canRemoveMember,
  canRequestIssueReopen,
  canTransferOwnership,
  canUpdateTaskStatus,
  isSameOrganization,
} from './permissions';

test('role hierarchy enforces issue, task, and announcement permissions', () => {
  assert.equal(canManageIssues('owner'), true);
  assert.equal(canManageIssues('admin'), true);
  assert.equal(canManageIssues('manager'), true);
  assert.equal(canManageIssues('member'), false);

  assert.equal(canCreateTasks('manager'), true);
  assert.equal(canCreateTasks('member'), false);

  assert.equal(canApproveOrCancelTasks('manager'), true);
  assert.equal(canApproveOrCancelTasks('member'), false);

  assert.equal(canPublishAnnouncements('manager'), true);
  assert.equal(canPublishAnnouncements('member'), false);
});

test('ordinary members cannot approve their own tasks or mutate unassigned tasks', () => {
  const assignedTask = { assigned_to: 'user-a', status: 'in_progress' as const };
  assert.equal(canUpdateTaskStatus('member', 'user-a', assignedTask, 'in_review').allowed, true);
  assert.equal(canUpdateTaskStatus('member', 'user-a', assignedTask, 'completed').allowed, false);
  assert.equal(canUpdateTaskStatus('member', 'user-b', assignedTask, 'in_review').allowed, false);
  assert.equal(canUpdateTaskStatus('manager', 'user-m', assignedTask, 'completed').allowed, true);
});

test('role escalation and owner removal protections hold', () => {
  assert.equal(canInviteRole('owner', 'admin').allowed, true);
  assert.equal(canInviteRole('admin', 'admin').allowed, false);
  assert.equal(canInviteRole('admin', 'manager').allowed, true);
  assert.equal(canInviteRole('manager', 'member').allowed, false);

  // Self-promotion prevented
  assert.equal(
    canChangeMemberRole('admin', 'u1', 'member', 'u1', 'manager').allowed,
    false
  );
  // Admin cannot promote to admin or demote admin
  assert.equal(
    canChangeMemberRole('admin', 'u1', 'member', 'u2', 'admin').allowed,
    false
  );
  assert.equal(
    canChangeMemberRole('admin', 'u1', 'admin', 'u2', 'member').allowed,
    false
  );
  // Owner cannot be removed or demoted directly
  assert.equal(canRemoveMember('admin', 'u1', 'owner', 'u0').allowed, false);
  assert.equal(canRemoveMember('owner', 'u0', 'admin', 'u1').allowed, true);
  assert.equal(canArchiveOrganization('owner'), true);
  assert.equal(canArchiveOrganization('admin'), false);
  assert.equal(canTransferOwnership('owner', 'u0', 'u1', true).allowed, true);
  assert.equal(canTransferOwnership('admin', 'u1', 'u2', true).allowed, false);
});

test('issue reopening and comment moderation rules', () => {
  const resolvedIssue = {
    reported_by: 'member-1',
    status: 'resolved' as const,
    reopen_requested: false,
  };
  assert.equal(canRequestIssueReopen('member-1', resolvedIssue), true);
  assert.equal(canRequestIssueReopen('member-2', resolvedIssue), false);
  assert.equal(canDecideIssueReopen('member'), false);
  assert.equal(canDecideIssueReopen('manager'), true);

  assert.equal(canDeleteComment('member', 'u1', 'u1'), true);
  assert.equal(canDeleteComment('member', 'u2', 'u1'), false);
  assert.equal(canDeleteComment('manager', 'u2', 'u1'), true);
});

test('cross-organization isolation check rejects mismatched organization IDs', () => {
  assert.equal(isSameOrganization('org-greenview', 'org-greenview'), true);
  assert.equal(isSameOrganization('org-greenview', 'org-innovate'), false);
});
