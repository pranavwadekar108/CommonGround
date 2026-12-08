export const queryKeys = {
  session: ['auth', 'session'] as const,
  profile: (userId: string) => ['profile', userId] as const,
  memberships: (userId: string) => ['memberships', userId] as const,
  organization: (orgId: string) => ['org', orgId] as const,
  dashboard: (orgId: string) => ['org', orgId, 'dashboard'] as const,
  categories: (orgId: string) => ['org', orgId, 'categories'] as const,
  issues: (orgId: string) => ['org', orgId, 'issues'] as const,
  issue: (orgId: string, issueId: string) => ['org', orgId, 'issues', issueId] as const,
  tasks: (orgId: string) => ['org', orgId, 'tasks'] as const,
  task: (orgId: string, taskId: string) => ['org', orgId, 'tasks', taskId] as const,
  announcements: (orgId: string) => ['org', orgId, 'announcements'] as const,
  initiatives: (orgId: string) => ['org', orgId, 'initiatives'] as const,
  initiative: (orgId: string, initiativeId: string) =>
    ['org', orgId, 'initiatives', initiativeId] as const,
  members: (orgId: string) => ['org', orgId, 'members'] as const,
  invitations: (orgId: string) => ['org', orgId, 'invitations'] as const,
  notifications: (orgId: string) => ['org', orgId, 'notifications'] as const,
  activity: (orgId: string) => ['org', orgId, 'activity'] as const,
  settings: (orgId: string) => ['org', orgId, 'settings'] as const,
  comments: (orgId: string, entityType: string, entityId: string) =>
    ['org', orgId, 'comments', entityType, entityId] as const,
  attachments: (orgId: string, entityType: string, entityId: string) =>
    ['org', orgId, 'attachments', entityType, entityId] as const,
  analytics: (orgId: string) => ['org', orgId, 'analytics'] as const,
};
