import { calculateInitiativeProgress, isTaskOverdue } from './domain';
import { hasAtLeastRole } from './permissions';
import type {
  ActivityLog,
  Announcement,
  CommentItem,
  Initiative,
  InitiativeMember,
  Issue,
  IssueCategory,
  IssueStatus,
  OrgRole,
  OrganizationInvitation,
  OrganizationMember,
  Priority,
  Task,
  TaskStatus,
} from '../types/database';

export type DateRangePreset =
  | '7d'
  | '30d'
  | '90d'
  | 'this_month'
  | 'last_month'
  | 'this_year'
  | 'all'
  | 'custom';

export interface AnalyticsFilterState {
  preset: DateRangePreset;
  customStart: string; // YYYY-MM-DD or ''
  customEnd: string;   // YYYY-MM-DD or ''
  categoryId: string;  // 'all' or id
  issueStatus: 'all' | IssueStatus;
  taskStatus: 'all' | TaskStatus;
  priority: 'all' | Priority;
  assigneeId: string;  // 'all', 'unassigned', or user_id
  initiativeId: string; // 'all' or id
}

export const DEFAULT_ANALYTICS_FILTERS: AnalyticsFilterState = {
  preset: '30d',
  customStart: '',
  customEnd: '',
  categoryId: 'all',
  issueStatus: 'all',
  taskStatus: 'all',
  priority: 'all',
  assigneeId: 'all',
  initiativeId: 'all',
};

export interface ResolvedDateRange {
  startDate: string | null; // YYYY-MM-DD inclusive
  endDate: string | null;   // YYYY-MM-DD inclusive
  label: string;
}

export interface AnalyticsDataset {
  issues: Issue[];
  tasks: Task[];
  initiatives: Initiative[];
  initiativeMembers: InitiativeMember[];
  members: OrganizationMember[];
  announcements: Announcement[];
  comments: CommentItem[];
  activityLogs: ActivityLog[];
  categories: IssueCategory[];
  invitations?: OrganizationInvitation[];
}

export interface PeriodComparison {
  previousValue: number | null;
  deltaPct: number | null;
  direction: 'up' | 'down' | 'flat' | 'unavailable';
  label: string;
}

export interface KpiCardMetric {
  key:
    | 'total_issues'
    | 'open_issues'
    | 'resolved_issues'
    | 'active_tasks'
    | 'overdue_tasks'
    | 'task_completion_rate'
    | 'active_initiatives'
    | 'active_members';
  label: string;
  value: number;
  unit?: '%';
  description: string;
  comparison: PeriodComparison;
  sparkline: Array<{ date: string; value: number }>;
  drilldownPath: string;
}

export interface IssueTrendPoint {
  bucket: string;
  label: string;
  created: number;
  resolved: number;
  openBacklog: number;
}

export interface CategoryDistributionItem {
  categoryId: string;
  name: string;
  color: string;
  count: number;
  openCount: number;
  resolvedCount: number;
}

export interface ResolutionTimeSummary {
  sampleCount: number;
  averageHours: number | null;
  medianHours: number | null;
  byCategory: Array<{
    categoryId: string;
    name: string;
    sampleCount: number;
    averageHours: number;
    medianHours: number;
  }>;
  trend: Array<{
    bucket: string;
    label: string;
    averageHours: number;
    medianHours: number;
    count: number;
  }>;
}

export interface TaskTrendPoint {
  bucket: string;
  label: string;
  created: number;
  completed: number;
  cancelled: number;
  outstanding: number;
}

export interface TaskDeadlinePerformance {
  completedOnTime: number;
  completedLate: number;
  currentlyOverdue: number;
  upcomingOnTrack: number;
  noDueDate: number;
  onTimeRatePct: number | null;
}

export interface TeamWorkloadRow {
  userId: string;
  name: string;
  role: OrgRole;
  todo: number;
  inProgress: number;
  inReview: number;
  completed: number;
  totalActive: number;
}

export interface MembershipGrowthPoint {
  bucket: string;
  label: string;
  joined: number;
  activeTotal: number;
}

export interface HeatmapDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  breakdown: {
    issues: number;
    tasks: number;
    comments: number;
    announcements: number;
    initiatives: number;
  };
}

export interface InitiativeAnalyticsRow {
  id: string;
  title: string;
  category: string;
  status: Initiative['status'];
  targetDate: string | null;
  participantCount: number;
  maxParticipants: number | null;
  completedTasks: number;
  eligibleTasks: number;
  completionPct: number | null;
}

export interface OperationalSummary {
  unresolvedUrgentIssues: number;
  overdueTasks: number;
  pendingTaskReviews: number;
  issueResolutionRatePct: number | null;
  onTimeCompletionRatePct: number | null;
  upcomingInitiativeDeadlines: Array<{
    id: string;
    title: string;
    targetDate: string;
    daysRemaining: number;
  }>;
}

function parseIsoDay(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

function toIsoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(isoDay: string, delta: number): string {
  const d = parseIsoDay(isoDay);
  d.setUTCDate(d.getUTCDate() + delta);
  return toIsoDay(d);
}

function diffDaysInclusive(startIso: string, endIso: string): number {
  const ms = parseIsoDay(endIso).getTime() - parseIsoDay(startIso).getTime();
  return Math.max(1, Math.floor(ms / 86400000) + 1);
}

export function resolveDateRange(
  filters: Pick<AnalyticsFilterState, 'preset' | 'customStart' | 'customEnd'>,
  referenceDateIso = new Date().toISOString().slice(0, 10)
): ResolvedDateRange {
  const ref = referenceDateIso.slice(0, 10);
  const refDate = parseIsoDay(ref);

  switch (filters.preset) {
    case '7d':
      return { startDate: addDays(ref, -6), endDate: ref, label: 'Last 7 days' };
    case '30d':
      return { startDate: addDays(ref, -29), endDate: ref, label: 'Last 30 days' };
    case '90d':
      return { startDate: addDays(ref, -89), endDate: ref, label: 'Last 90 days' };
    case 'this_month': {
      const start = `${ref.slice(0, 7)}-01`;
      return { startDate: start, endDate: ref, label: 'This month' };
    }
    case 'last_month': {
      const year = refDate.getUTCFullYear();
      const month = refDate.getUTCMonth(); // 0-indexed
      const prevStart = new Date(Date.UTC(year, month - 1, 1));
      const prevEnd = new Date(Date.UTC(year, month, 0));
      return {
        startDate: toIsoDay(prevStart),
        endDate: toIsoDay(prevEnd),
        label: 'Last month',
      };
    }
    case 'this_year':
      return {
        startDate: `${ref.slice(0, 4)}-01-01`,
        endDate: ref,
        label: 'This year',
      };
    case 'custom': {
      const s = filters.customStart?.slice(0, 10) || null;
      const e = filters.customEnd?.slice(0, 10) || null;
      if (s && e && s > e) {
        return { startDate: e, endDate: s, label: `${e} to ${s}` };
      }
      return {
        startDate: s,
        endDate: e,
        label: s && e ? `${s} to ${e}` : s ? `From ${s}` : e ? `Until ${e}` : 'Custom range',
      };
    }
    case 'all':
    default:
      return { startDate: null, endDate: null, label: 'All time' };
  }
}

export function isIsoInRange(
  isoTimestamp: string | null | undefined,
  range: Pick<ResolvedDateRange, 'startDate' | 'endDate'>
): boolean {
  if (!isoTimestamp) return false;
  const day = isoTimestamp.slice(0, 10);
  if (range.startDate && day < range.startDate) return false;
  if (range.endDate && day > range.endDate) return false;
  return true;
}

export function computePreviousPeriodRange(
  range: ResolvedDateRange
): { startDate: string; endDate: string } | null {
  if (!range.startDate || !range.endDate) return null;
  const spanDays = diffDaysInclusive(range.startDate, range.endDate);
  const prevEnd = addDays(range.startDate, -1);
  const prevStart = addDays(prevEnd, -(spanDays - 1));
  return { startDate: prevStart, endDate: prevEnd };
}

export function comparePeriods(
  currentValue: number,
  previousValue: number | null,
  hasPriorWindow: boolean
): PeriodComparison {
  if (!hasPriorWindow || previousValue === null) {
    return {
      previousValue: null,
      deltaPct: null,
      direction: 'unavailable',
      label: 'All-time view',
    };
  }
  if (previousValue === 0) {
    return {
      previousValue: 0,
      deltaPct: null,
      direction: 'unavailable',
      label: 'No prior baseline',
    };
  }
  const rawPct = ((currentValue - previousValue) / previousValue) * 100;
  const rounded = Math.round(rawPct * 10) / 10;
  return {
    previousValue,
    deltaPct: rounded,
    direction: rounded > 0 ? 'up' : rounded < 0 ? 'down' : 'flat',
    label: `${rounded > 0 ? '+' : ''}${rounded}% vs prior period`,
  };
}

export function filterAnalyticsDataset(
  dataset: AnalyticsDataset,
  filters: AnalyticsFilterState,
  referenceDateIso = new Date().toISOString().slice(0, 10)
): {
  range: ResolvedDateRange;
  issues: Issue[];
  tasks: Task[];
  initiatives: Initiative[];
  announcements: Announcement[];
  comments: CommentItem[];
  initiativeMembers: InitiativeMember[];
} {
  const range = resolveDateRange(filters, referenceDateIso);

  const issues = dataset.issues.filter((iss) => {
    if (!isIsoInRange(iss.created_at, range)) return false;
    if (filters.categoryId !== 'all' && iss.category_id !== filters.categoryId) return false;
    if (filters.issueStatus !== 'all' && iss.status !== filters.issueStatus) return false;
    if (filters.priority !== 'all' && iss.priority !== filters.priority) return false;
    if (filters.assigneeId === 'unassigned' && iss.assigned_to !== null) return false;
    if (
      filters.assigneeId !== 'all' &&
      filters.assigneeId !== 'unassigned' &&
      iss.assigned_to !== filters.assigneeId
    ) {
      return false;
    }
    return true;
  });

  const tasks = dataset.tasks.filter((task) => {
    if (!isIsoInRange(task.created_at, range)) return false;
    if (filters.taskStatus !== 'all' && task.status !== filters.taskStatus) return false;
    if (filters.priority !== 'all' && task.priority !== filters.priority) return false;
    if (filters.initiativeId !== 'all' && task.initiative_id !== filters.initiativeId) {
      return false;
    }
    if (filters.assigneeId === 'unassigned' && task.assigned_to !== null) return false;
    if (
      filters.assigneeId !== 'all' &&
      filters.assigneeId !== 'unassigned' &&
      task.assigned_to !== filters.assigneeId
    ) {
      return false;
    }
    return true;
  });

  const initiatives = dataset.initiatives.filter((init) => {
    if (filters.initiativeId !== 'all' && init.id !== filters.initiativeId) return false;
    return true;
  });

  const announcements = dataset.announcements.filter((ann) =>
    isIsoInRange(ann.published_at ?? ann.created_at, range)
  );

  const comments = dataset.comments.filter((c) => isIsoInRange(c.created_at, range));

  const initiativeMembers = dataset.initiativeMembers.filter((im) =>
    isIsoInRange(im.joined_at, range)
  );

  return {
    range,
    issues,
    tasks,
    initiatives,
    announcements,
    comments,
    initiativeMembers,
  };
}

function buildDailySparkline(
  timestamps: string[],
  endDateIso: string,
  days = 14
): Array<{ date: string; value: number }> {
  const counts = new Map<string, number>();
  for (const ts of timestamps) {
    const day = ts.slice(0, 10);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  const out: Array<{ date: string; value: number }> = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const day = addDays(endDateIso, -i);
    out.push({ date: day, value: counts.get(day) ?? 0 });
  }
  return out;
}

export function computeKpiMetrics(
  dataset: AnalyticsDataset,
  filters: AnalyticsFilterState,
  basePath: string,
  referenceDateIso = new Date().toISOString().slice(0, 10)
): KpiCardMetric[] {
  const filtered = filterAnalyticsDataset(dataset, filters, referenceDateIso);
  const range = filtered.range;
  const prevRange = computePreviousPeriodRange(range);
  const sparkEnd = range.endDate ?? referenceDateIso;

  // Compute prior period items with the same non-date filters for honest comparisons
  const priorDataset = prevRange
    ? filterAnalyticsDataset(
        dataset,
        {
          ...filters,
          preset: 'custom',
          customStart: prevRange.startDate,
          customEnd: prevRange.endDate,
        },
        referenceDateIso
      )
    : null;

  const totalIssues = filtered.issues.length;
  const openIssues = filtered.issues.filter(
    (i) => i.status === 'open' || i.status === 'under_review' || i.status === 'in_progress'
  ).length;
  const resolvedIssues = filtered.issues.filter((i) => i.status === 'resolved').length;

  const activeTasks = filtered.tasks.filter(
    (t) => t.status === 'todo' || t.status === 'in_progress' || t.status === 'in_review'
  ).length;
  const overdueTasks = filtered.tasks.filter((t) => isTaskOverdue(t, referenceDateIso)).length;
  const eligibleTasks = filtered.tasks.filter((t) => t.status !== 'cancelled');
  const completedTasks = eligibleTasks.filter((t) => t.status === 'completed').length;
  const completionRate =
    eligibleTasks.length > 0 ? Math.round((completedTasks / eligibleTasks.length) * 100) : 0;

  const activeInitiatives = filtered.initiatives.filter((i) => i.status === 'active').length;
  const activeMembers = dataset.members.filter((m) => m.status === 'active').length;

  const priorTotalIssues = priorDataset ? priorDataset.issues.length : null;
  const priorOpenIssues = priorDataset
    ? priorDataset.issues.filter(
        (i) => i.status === 'open' || i.status === 'under_review' || i.status === 'in_progress'
      ).length
    : null;
  const priorResolvedIssues = priorDataset
    ? priorDataset.issues.filter((i) => i.status === 'resolved').length
    : null;
  const priorActiveTasks = priorDataset
    ? priorDataset.tasks.filter(
        (t) => t.status === 'todo' || t.status === 'in_progress' || t.status === 'in_review'
      ).length
    : null;
  const priorOverdueTasks = priorDataset && prevRange
    ? priorDataset.tasks.filter((t) => isTaskOverdue(t, prevRange.endDate)).length
    : null;
  const priorEligible = priorDataset
    ? priorDataset.tasks.filter((t) => t.status !== 'cancelled')
    : [];
  const priorCompletionRate =
    priorDataset && priorEligible.length > 0
      ? Math.round(
          (priorEligible.filter((t) => t.status === 'completed').length / priorEligible.length) *
            100
        )
      : priorDataset
      ? 0
      : null;

  const activeMembersPrior = prevRange
    ? dataset.members.filter((m) => {
        const joinedDay = m.joined_at.slice(0, 10);
        const removedDay = m.removed_at ? m.removed_at.slice(0, 10) : null;
        return joinedDay <= prevRange.endDate && (!removedDay || removedDay > prevRange.endDate);
      }).length
    : null;

  const hasPrior = Boolean(prevRange);

  return [
    {
      key: 'total_issues',
      label: 'Total Issues',
      value: totalIssues,
      description: 'Reported issues in selected window',
      comparison: comparePeriods(totalIssues, priorTotalIssues, hasPrior),
      sparkline: buildDailySparkline(
        filtered.issues.map((i) => i.created_at),
        sparkEnd
      ),
      drilldownPath: `${basePath}/issues`,
    },
    {
      key: 'open_issues',
      label: 'Open Issues',
      value: openIssues,
      description: 'Open, under review, or in progress',
      comparison: comparePeriods(openIssues, priorOpenIssues, hasPrior),
      sparkline: buildDailySparkline(
        filtered.issues
          .filter((i) => i.status !== 'resolved' && i.status !== 'rejected')
          .map((i) => i.created_at),
        sparkEnd
      ),
      drilldownPath: `${basePath}/issues?status=open`,
    },
    {
      key: 'resolved_issues',
      label: 'Resolved Issues',
      value: resolvedIssues,
      description: 'Issues verified and closed',
      comparison: comparePeriods(resolvedIssues, priorResolvedIssues, hasPrior),
      sparkline: buildDailySparkline(
        filtered.issues
          .filter((i) => i.status === 'resolved')
          .map((i) => i.resolved_at ?? i.updated_at),
        sparkEnd
      ),
      drilldownPath: `${basePath}/issues?status=resolved`,
    },
    {
      key: 'active_tasks',
      label: 'Active Tasks',
      value: activeTasks,
      description: 'To do, in progress, and in review',
      comparison: comparePeriods(activeTasks, priorActiveTasks, hasPrior),
      sparkline: buildDailySparkline(
        filtered.tasks
          .filter((t) => t.status !== 'completed' && t.status !== 'cancelled')
          .map((t) => t.created_at),
        sparkEnd
      ),
      drilldownPath: `${basePath}/tasks`,
    },
    {
      key: 'overdue_tasks',
      label: 'Overdue Tasks',
      value: overdueTasks,
      description: 'Past due date and not closed',
      comparison: comparePeriods(overdueTasks, priorOverdueTasks, hasPrior),
      sparkline: buildDailySparkline(
        filtered.tasks
          .filter((t) => isTaskOverdue(t, referenceDateIso) && t.due_date)
          .map((t) => t.due_date as string),
        sparkEnd
      ),
      drilldownPath: `${basePath}/tasks?overdue=1`,
    },
    {
      key: 'task_completion_rate',
      label: 'Task Completion Rate',
      value: completionRate,
      unit: '%',
      description: `${completedTasks}/${eligibleTasks.length} non-cancelled tasks`,
      comparison: comparePeriods(completionRate, priorCompletionRate, hasPrior),
      sparkline: buildDailySparkline(
        filtered.tasks
          .filter((t) => t.status === 'completed')
          .map((t) => t.completed_at ?? t.updated_at),
        sparkEnd
      ),
      drilldownPath: `${basePath}/tasks?status=completed`,
    },
    {
      key: 'active_initiatives',
      label: 'Active Initiatives',
      value: activeInitiatives,
      description: 'Ongoing community campaigns',
      comparison: {
        previousValue: null,
        deltaPct: null,
        direction: 'unavailable',
        label: 'Current active count',
      },
      sparkline: buildDailySparkline(
        filtered.initiativeMembers.map((im) => im.joined_at),
        sparkEnd
      ),
      drilldownPath: `${basePath}/initiatives`,
    },
    {
      key: 'active_members',
      label: 'Active Members',
      value: activeMembers,
      description: 'Verified members in workspace',
      comparison: comparePeriods(activeMembers, activeMembersPrior, hasPrior),
      sparkline: buildDailySparkline(
        dataset.members.filter((m) => m.status === 'active').map((m) => m.joined_at),
        sparkEnd
      ),
      drilldownPath: `${basePath}/members`,
    },
  ];
}

function getBucketSpec(
  range: ResolvedDateRange,
  timestamps: string[]
): { granularity: 'day' | 'week' | 'month'; keys: string[]; formatLabel: (key: string) => string } {
  let start = range.startDate;
  let end = range.endDate;

  if (!start || !end) {
    const validDays = timestamps
      .map((t) => t.slice(0, 10))
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort();
    if (validDays.length > 0) {
      start = start ?? validDays[0];
      end = end ?? validDays[validDays.length - 1];
    }
  }

  if (!start || !end) {
    return {
      granularity: 'month',
      keys: [],
      formatLabel: (k) => k,
    };
  }

  const span = diffDaysInclusive(start, end);
  if (span <= 31) {
    const keys: string[] = [];
    for (let i = 0; i < span; i += 1) {
      keys.push(addDays(start, i));
    }
    return {
      granularity: 'day',
      keys,
      formatLabel: (day) => {
        const d = parseIsoDay(day);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
      },
    };
  }

  if (span <= 120) {
    // Weekly buckets starting from Monday of start week
    const startD = parseIsoDay(start);
    const dayOfWeek = startD.getUTCDay();
    const diffToMon = (dayOfWeek + 6) % 7;
    let cursor = addDays(start, -diffToMon);
    const keys: string[] = [];
    while (cursor <= end) {
      keys.push(cursor);
      cursor = addDays(cursor, 7);
    }
    return {
      granularity: 'week',
      keys,
      formatLabel: (weekStart) => {
        const d = parseIsoDay(weekStart);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
      },
    };
  }

  // Monthly buckets YYYY-MM
  const keys: string[] = [];
  let [y, m] = start.slice(0, 7).split('-').map(Number);
  const endYm = end.slice(0, 7);
  while (`${y}-${String(m).padStart(2, '0')}` <= endYm) {
    keys.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return {
    granularity: 'month',
    keys,
    formatLabel: (ym) => {
      const [yy, mm] = ym.split('-').map(Number);
      const d = new Date(Date.UTC(yy, mm - 1, 1));
      return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
    },
  };
}

function mapTimestampToBucket(
  iso: string,
  granularity: 'day' | 'week' | 'month'
): string {
  const day = iso.slice(0, 10);
  if (granularity === 'day') return day;
  if (granularity === 'month') return day.slice(0, 7);
  const d = parseIsoDay(day);
  const diffToMon = (d.getUTCDay() + 6) % 7;
  return addDays(day, -diffToMon);
}

export function computeIssueTrends(
  issues: Issue[],
  range: ResolvedDateRange
): IssueTrendPoint[] {
  const timestamps = issues.flatMap((i) =>
    i.resolved_at ? [i.created_at, i.resolved_at] : [i.created_at]
  );
  const spec = getBucketSpec(range, timestamps);
  if (spec.keys.length === 0) return [];

  const createdMap = new Map<string, number>();
  const resolvedMap = new Map<string, number>();

  for (const iss of issues) {
    const cKey = mapTimestampToBucket(iss.created_at, spec.granularity);
    createdMap.set(cKey, (createdMap.get(cKey) ?? 0) + 1);
    if (iss.status === 'resolved' && iss.resolved_at) {
      const rKey = mapTimestampToBucket(iss.resolved_at, spec.granularity);
      resolvedMap.set(rKey, (resolvedMap.get(rKey) ?? 0) + 1);
    }
  }

  let runningBacklog = 0;
  return spec.keys.map((bucket) => {
    const created = createdMap.get(bucket) ?? 0;
    const resolved = resolvedMap.get(bucket) ?? 0;
    runningBacklog = Math.max(0, runningBacklog + created - resolved);
    return {
      bucket,
      label: spec.formatLabel(bucket),
      created,
      resolved,
      openBacklog: runningBacklog,
    };
  });
}

export function computeIssueCategoryBreakdown(
  issues: Issue[],
  categories: IssueCategory[]
): CategoryDistributionItem[] {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const counts = new Map<string, CategoryDistributionItem>();

  for (const iss of issues) {
    const catId = iss.category_id ?? 'uncategorized';
    const cat = iss.category ?? (iss.category_id ? catMap.get(iss.category_id) : null);
    const existing = counts.get(catId) ?? {
      categoryId: catId,
      name: cat?.name ?? 'General Operations',
      color: cat?.color ?? '#3B82F6',
      count: 0,
      openCount: 0,
      resolvedCount: 0,
    };
    existing.count += 1;
    if (iss.status === 'resolved') {
      existing.resolvedCount += 1;
    } else if (iss.status !== 'rejected') {
      existing.openCount += 1;
    }
    counts.set(catId, existing);
  }

  return Array.from(counts.values()).sort((a, b) => b.count - a.count);
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

export function computeIssueResolutionMetrics(issues: Issue[]): ResolutionTimeSummary {
  const resolvedWithDuration = issues
    .filter((i) => i.status === 'resolved' && Boolean(i.resolved_at))
    .map((i) => {
      const createdMs = Date.parse(i.created_at);
      const resolvedMs = Date.parse(i.resolved_at as string);
      const hours = (resolvedMs - createdMs) / (1000 * 60 * 60);
      return { issue: i, hours };
    })
    .filter((row) => Number.isFinite(row.hours) && row.hours >= 0);

  if (resolvedWithDuration.length === 0) {
    return {
      sampleCount: 0,
      averageHours: null,
      medianHours: null,
      byCategory: [],
      trend: [],
    };
  }

  const allHours = resolvedWithDuration.map((r) => r.hours);
  const avg = Math.round((allHours.reduce((a, b) => a + b, 0) / allHours.length) * 10) / 10;
  const med = Math.round(median(allHours) * 10) / 10;

  const catBuckets = new Map<string, { name: string; hours: number[] }>();
  const monthBuckets = new Map<string, number[]>();

  for (const row of resolvedWithDuration) {
    const catId = row.issue.category_id ?? 'uncategorized';
    const catName = row.issue.category?.name ?? 'General Operations';
    const existing = catBuckets.get(catId) ?? { name: catName, hours: [] };
    existing.hours.push(row.hours);
    catBuckets.set(catId, existing);

    const ym = (row.issue.resolved_at as string).slice(0, 7);
    const mList = monthBuckets.get(ym) ?? [];
    mList.push(row.hours);
    monthBuckets.set(ym, mList);
  }

  const byCategory = Array.from(catBuckets.entries())
    .map(([categoryId, data]) => ({
      categoryId,
      name: data.name,
      sampleCount: data.hours.length,
      averageHours: Math.round((data.hours.reduce((a, b) => a + b, 0) / data.hours.length) * 10) / 10,
      medianHours: Math.round(median(data.hours) * 10) / 10,
    }))
    .sort((a, b) => b.averageHours - a.averageHours);

  const trend = Array.from(monthBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([ym, hrs]) => {
      const [yy, mm] = ym.split('-').map(Number);
      const d = new Date(Date.UTC(yy, mm - 1, 1));
      return {
        bucket: ym,
        label: d.toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' }),
        averageHours: Math.round((hrs.reduce((a, b) => a + b, 0) / hrs.length) * 10) / 10,
        medianHours: Math.round(median(hrs) * 10) / 10,
        count: hrs.length,
      };
    });

  return {
    sampleCount: resolvedWithDuration.length,
    averageHours: avg,
    medianHours: med,
    byCategory,
    trend,
  };
}

export function computeTaskTrends(
  tasks: Task[],
  range: ResolvedDateRange
): TaskTrendPoint[] {
  const timestamps = tasks.flatMap((t) =>
    t.completed_at ? [t.created_at, t.completed_at] : [t.created_at]
  );
  const spec = getBucketSpec(range, timestamps);
  if (spec.keys.length === 0) return [];

  const createdMap = new Map<string, number>();
  const completedMap = new Map<string, number>();
  const cancelledMap = new Map<string, number>();

  for (const task of tasks) {
    const cKey = mapTimestampToBucket(task.created_at, spec.granularity);
    createdMap.set(cKey, (createdMap.get(cKey) ?? 0) + 1);
    if (task.status === 'completed' && task.completed_at) {
      const doneKey = mapTimestampToBucket(task.completed_at, spec.granularity);
      completedMap.set(doneKey, (completedMap.get(doneKey) ?? 0) + 1);
    } else if (task.status === 'cancelled') {
      const cancelKey = mapTimestampToBucket(task.updated_at, spec.granularity);
      cancelledMap.set(cancelKey, (cancelledMap.get(cancelKey) ?? 0) + 1);
    }
  }

  let outstanding = 0;
  return spec.keys.map((bucket) => {
    const created = createdMap.get(bucket) ?? 0;
    const completed = completedMap.get(bucket) ?? 0;
    const cancelled = cancelledMap.get(bucket) ?? 0;
    outstanding = Math.max(0, outstanding + created - completed - cancelled);
    return {
      bucket,
      label: spec.formatLabel(bucket),
      created,
      completed,
      cancelled,
      outstanding,
    };
  });
}

export function computeTaskDeadlinePerformance(
  tasks: Task[],
  referenceDateIso = new Date().toISOString().slice(0, 10)
): TaskDeadlinePerformance {
  let completedOnTime = 0;
  let completedLate = 0;
  let currentlyOverdue = 0;
  let upcomingOnTrack = 0;
  let noDueDate = 0;

  for (const t of tasks) {
    if (t.status === 'cancelled') continue;
    if (!t.due_date) {
      noDueDate += 1;
      continue;
    }
    if (t.status === 'completed') {
      const completedDay = (t.completed_at ?? t.updated_at).slice(0, 10);
      if (completedDay <= t.due_date) {
        completedOnTime += 1;
      } else {
        completedLate += 1;
      }
    } else if (isTaskOverdue(t, referenceDateIso)) {
      currentlyOverdue += 1;
    } else {
      upcomingOnTrack += 1;
    }
  }

  const completedWithDue = completedOnTime + completedLate;
  return {
    completedOnTime,
    completedLate,
    currentlyOverdue,
    upcomingOnTrack,
    noDueDate,
    onTimeRatePct:
      completedWithDue > 0 ? Math.round((completedOnTime / completedWithDue) * 100) : null,
  };
}

export function computeTeamWorkload(
  tasks: Task[],
  members: OrganizationMember[]
): TeamWorkloadRow[] {
  const activeMembers = members.filter((m) => m.status === 'active');
  const map = new Map<string, TeamWorkloadRow>();

  for (const m of activeMembers) {
    map.set(m.user_id, {
      userId: m.user_id,
      name: m.profile?.full_name ?? 'Member',
      role: m.role,
      todo: 0,
      inProgress: 0,
      inReview: 0,
      completed: 0,
      totalActive: 0,
    });
  }

  for (const task of tasks) {
    if (!task.assigned_to || task.status === 'cancelled') continue;
    const existing = map.get(task.assigned_to) ?? {
      userId: task.assigned_to,
      name: task.assignee?.full_name ?? 'Former Member',
      role: 'member' as OrgRole,
      todo: 0,
      inProgress: 0,
      inReview: 0,
      completed: 0,
      totalActive: 0,
    };

    if (task.status === 'todo') {
      existing.todo += 1;
      existing.totalActive += 1;
    } else if (task.status === 'in_progress') {
      existing.inProgress += 1;
      existing.totalActive += 1;
    } else if (task.status === 'in_review') {
      existing.inReview += 1;
      existing.totalActive += 1;
    } else if (task.status === 'completed') {
      existing.completed += 1;
    }

    map.set(task.assigned_to, existing);
  }

  return Array.from(map.values())
    .filter((r) => r.totalActive + r.completed > 0)
    .sort((a, b) => b.totalActive - a.totalActive || b.completed - a.completed);
}

export function computeMembershipGrowth(
  members: OrganizationMember[],
  range: ResolvedDateRange
): MembershipGrowthPoint[] {
  if (members.length === 0) return [];
  const timestamps = members.map((m) => m.joined_at);
  const spec = getBucketSpec(range, timestamps);
  if (spec.keys.length === 0) return [];

  const joinedMap = new Map<string, number>();
  for (const m of members) {
    if (isIsoInRange(m.joined_at, range)) {
      const k = mapTimestampToBucket(m.joined_at, spec.granularity);
      joinedMap.set(k, (joinedMap.get(k) ?? 0) + 1);
    }
  }

  return spec.keys.map((bucket) => {
    const joined = joinedMap.get(bucket) ?? 0;
    const bucketEndDay =
      spec.granularity === 'day'
        ? bucket
        : spec.granularity === 'week'
        ? addDays(bucket, 6)
        : `${bucket}-31`;
    const activeTotal = members.filter((m) => {
      const j = m.joined_at.slice(0, 10);
      const r = m.removed_at ? m.removed_at.slice(0, 10) : null;
      return j <= bucketEndDay && (!r || r > bucketEndDay);
    }).length;

    return {
      bucket,
      label: spec.formatLabel(bucket),
      joined,
      activeTotal,
    };
  });
}

export function computeCommunityHeatmap(
  dataset: AnalyticsDataset,
  referenceDateIso = new Date().toISOString().slice(0, 10),
  weeks = 18
): HeatmapDay[] {
  const totalDays = weeks * 7;
  const ref = referenceDateIso.slice(0, 10);
  const startDay = addDays(ref, -(totalDays - 1));

  const map = new Map<
    string,
    {
      issues: number;
      tasks: number;
      comments: number;
      announcements: number;
      initiatives: number;
    }
  >();

  const bump = (
    iso: string | null | undefined,
    kind: keyof HeatmapDay['breakdown']
  ) => {
    if (!iso) return;
    const day = iso.slice(0, 10);
    if (day < startDay || day > ref) return;
    const cur = map.get(day) ?? {
      issues: 0,
      tasks: 0,
      comments: 0,
      announcements: 0,
      initiatives: 0,
    };
    cur[kind] += 1;
    map.set(day, cur);
  };

  dataset.issues.forEach((i) => bump(i.created_at, 'issues'));
  dataset.tasks.forEach((t) => bump(t.created_at, 'tasks'));
  dataset.comments.forEach((c) => bump(c.created_at, 'comments'));
  dataset.announcements
    .filter((a) => a.status === 'published')
    .forEach((a) => bump(a.published_at ?? a.created_at, 'announcements'));
  dataset.initiativeMembers.forEach((im) => bump(im.joined_at, 'initiatives'));

  const days: HeatmapDay[] = [];
  for (let i = 0; i < totalDays; i += 1) {
    const date = addDays(startDay, i);
    const b = map.get(date) ?? {
      issues: 0,
      tasks: 0,
      comments: 0,
      announcements: 0,
      initiatives: 0,
    };
    const count = b.issues + b.tasks + b.comments + b.announcements + b.initiatives;
    const level: HeatmapDay['level'] =
      count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4;
    days.push({ date, count, level, breakdown: b });
  }

  return days;
}

export function computeInitiativeProgressRows(
  initiatives: Initiative[],
  tasks: Task[],
  initiativeMembers: InitiativeMember[]
): InitiativeAnalyticsRow[] {
  return initiatives.map((init) => {
    const linkedTasks = tasks.filter((t) => t.initiative_id === init.id);
    const prog = calculateInitiativeProgress(linkedTasks);
    const participantCount = initiativeMembers.filter(
      (im) => im.initiative_id === init.id
    ).length;

    return {
      id: init.id,
      title: init.title,
      category: init.category,
      status: init.status,
      targetDate: init.target_date,
      participantCount,
      maxParticipants: init.max_participants,
      completedTasks: prog.completedCount,
      eligibleTasks: prog.eligibleCount,
      completionPct: prog.percentage,
    };
  });
}

export function computeOperationalSummary(
  dataset: AnalyticsDataset,
  filters: AnalyticsFilterState,
  referenceDateIso = new Date().toISOString().slice(0, 10)
): OperationalSummary {
  const filtered = filterAnalyticsDataset(dataset, filters, referenceDateIso);
  const unresolvedUrgentIssues = filtered.issues.filter(
    (i) =>
      i.priority === 'urgent' &&
      i.status !== 'resolved' &&
      i.status !== 'rejected'
  ).length;

  const overdueTasks = filtered.tasks.filter((t) =>
    isTaskOverdue(t, referenceDateIso)
  ).length;
  const pendingTaskReviews = filtered.tasks.filter(
    (t) => t.status === 'in_review'
  ).length;

  const closedDecisions = filtered.issues.filter((i) => i.status !== 'rejected');
  const resolvedCount = closedDecisions.filter((i) => i.status === 'resolved').length;
  const issueResolutionRatePct =
    closedDecisions.length > 0
      ? Math.round((resolvedCount / closedDecisions.length) * 100)
      : null;

  const deadlinePerf = computeTaskDeadlinePerformance(filtered.tasks, referenceDateIso);

  const upcomingLimit = addDays(referenceDateIso, 21);
  const upcomingInitiativeDeadlines = filtered.initiatives
    .filter(
      (init) =>
        (init.status === 'active' || init.status === 'planned') &&
        Boolean(init.target_date) &&
        (init.target_date as string) >= referenceDateIso &&
        (init.target_date as string) <= upcomingLimit
    )
    .map((init) => ({
      id: init.id,
      title: init.title,
      targetDate: init.target_date as string,
      daysRemaining: diffDaysInclusive(referenceDateIso, init.target_date as string) - 1,
    }))
    .sort((a, b) => a.daysRemaining - b.daysRemaining);

  return {
    unresolvedUrgentIssues,
    overdueTasks,
    pendingTaskReviews,
    issueResolutionRatePct,
    onTimeCompletionRatePct: deadlinePerf.onTimeRatePct,
    upcomingInitiativeDeadlines,
  };
}

export function formatDurationHours(hours: number | null): string {
  if (hours === null || !Number.isFinite(hours)) return 'Unavailable';
  if (hours < 24) return `${hours.toFixed(1)}h`;
  const days = hours / 24;
  return `${days.toFixed(1)}d`;
}

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export type CsvReportKind = 'issues' | 'tasks' | 'initiatives' | 'members' | 'invitations';

export function buildCsvReport(
  kind: CsvReportKind,
  dataset: AnalyticsDataset,
  filters: AnalyticsFilterState,
  role: OrgRole,
  referenceDateIso = new Date().toISOString().slice(0, 10)
): { filename: string; content: string } {
  if (kind === 'invitations' && !hasAtLeastRole(role, 'admin')) {
    throw new Error('Only owners and administrators can export invitation records.');
  }

  const filtered = filterAnalyticsDataset(dataset, filters, referenceDateIso);
  const dateTag = referenceDateIso.slice(0, 10);

  const encodeRows = (headers: string[], rows: Array<Array<string | number | null | undefined>>) =>
    [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.map(escapeCsvCell).join(','))].join(
      '\n'
    );

  if (kind === 'issues') {
    const content = encodeRows(
      ['Reference', 'Title', 'Category', 'Priority', 'Status', 'Reporter', 'Assignee', 'Location', 'Created At', 'Resolved At'],
      filtered.issues.map((i) => [
        i.reference_code,
        i.title,
        i.category?.name ?? 'General',
        i.priority,
        i.status,
        i.reporter?.full_name ?? 'Member',
        i.assignee?.full_name ?? 'Unassigned',
        i.location_detail ?? '',
        i.created_at,
        i.resolved_at ?? '',
      ])
    );
    return { filename: `commonground-issues-${dateTag}.csv`, content };
  }

  if (kind === 'tasks') {
    const content = encodeRows(
      ['Reference', 'Title', 'Status', 'Priority', 'Assignee', 'Due Date', 'Linked Issue', 'Linked Initiative', 'Created At', 'Completed At'],
      filtered.tasks.map((t) => [
        t.reference_code,
        t.title,
        t.status,
        t.priority,
        t.assignee?.full_name ?? 'Unassigned',
        t.due_date ?? '',
        t.issue?.reference_code ?? '',
        t.initiative?.title ?? '',
        t.created_at,
        t.completed_at ?? '',
      ])
    );
    return { filename: `commonground-tasks-${dateTag}.csv`, content };
  }

  if (kind === 'initiatives') {
    const rows = computeInitiativeProgressRows(
      filtered.initiatives,
      dataset.tasks,
      dataset.initiativeMembers
    );
    const content = encodeRows(
      ['Title', 'Category', 'Status', 'Participants', 'Completed Tasks', 'Eligible Tasks', 'Completion %', 'Target Date'],
      rows.map((r) => [
        r.title,
        r.category,
        r.status,
        r.participantCount,
        r.completedTasks,
        r.eligibleTasks,
        r.completionPct === null ? 'No eligible tasks' : `${r.completionPct}%`,
        r.targetDate ?? '',
      ])
    );
    return { filename: `commonground-initiatives-${dateTag}.csv`, content };
  }

  if (kind === 'members') {
    const content = encodeRows(
      ['Name', 'Role', 'Status', 'Title', 'Joined At'],
      dataset.members.map((m) => [
        m.profile?.full_name ?? 'Member',
        m.role,
        m.status,
        m.title ?? '',
        m.joined_at,
      ])
    );
    return { filename: `commonground-members-${dateTag}.csv`, content };
  }

  const invitations = dataset.invitations ?? [];
  const content = encodeRows(
    ['Email', 'Role', 'Status', 'Created At', 'Expires At'],
    invitations.map((inv) => [inv.email, inv.role, inv.status, inv.created_at, inv.expires_at])
  );
  return { filename: `commonground-invitations-${dateTag}.csv`, content };
}
