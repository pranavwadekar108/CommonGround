import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Download,
  FileSpreadsheet,
  Minus,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useWorkspace } from '../organizations/WorkspaceContext';
import { hasAtLeastRole } from '../../lib/permissions';
import {
  DEFAULT_ANALYTICS_FILTERS,
  buildCsvReport,
  computeCommunityHeatmap,
  computeInitiativeProgressRows,
  computeIssueCategoryBreakdown,
  computeIssueResolutionMetrics,
  computeIssueTrends,
  computeKpiMetrics,
  computeMembershipGrowth,
  computeOperationalSummary,
  computeTaskDeadlinePerformance,
  computeTaskTrends,
  computeTeamWorkload,
  filterAnalyticsDataset,
  formatDurationHours,
  type AnalyticsDataset,
  type AnalyticsFilterState,
  type CsvReportKind,
} from '../../lib/analytics';
import { downloadCsvFile } from '../../lib/exportCsv';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ErrorBanner, LoadingSkeleton } from '../../components/ui/States';
import { InitiativeStatusLabel } from '../../components/ui/StatusIndicator';
import { AnalyticsToolbar } from '../../components/charts/AnalyticsToolbar';
import { ChartCard } from '../../components/charts/ChartCard';
import { ChartTooltip } from '../../components/charts/CustomTooltip';
import { Sparkline } from '../../components/charts/Sparkline';
import { CommunityHeatmap } from '../../components/charts/CommunityHeatmap';
import { useChartTheme } from '../../components/charts/chartTheme';

type AnalyticsTab = 'overview' | 'issues' | 'tasks' | 'community' | 'initiatives' | 'reports';

const TABS: Array<{ id: AnalyticsTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'issues', label: 'Issues' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'community', label: 'Community & Members' },
  { id: 'initiatives', label: 'Initiatives' },
  { id: 'reports', label: 'Reports' },
];

export const AnalyticsPage: React.FC = () => {
  const navigate = useNavigate();
  const chartTheme = useChartTheme();
  const {
    organization,
    role,
    issues,
    tasks,
    initiatives,
    initiativeMembers,
    members,
    announcements,
    comments,
    activityLogs,
    categories,
    invitations,
    serverAnalytics,
    analyticsReferenceDate,
    basePath,
    isLoading,
    error,
    refetchAll,
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState<AnalyticsTab>('overview');
  const [filters, setFilters] = useState<AnalyticsFilterState>({
    ...DEFAULT_ANALYTICS_FILTERS,
    preset: '90d',
  });
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const isAdminOrOwner = hasAtLeastRole(role, 'admin');

  const dataset: AnalyticsDataset = useMemo(
    () => ({
      issues,
      tasks,
      initiatives,
      initiativeMembers,
      members,
      announcements,
      comments,
      activityLogs,
      categories,
      invitations,
    }),
    [
      issues,
      tasks,
      initiatives,
      initiativeMembers,
      members,
      announcements,
      comments,
      activityLogs,
      categories,
      invitations,
    ]
  );

  const filtered = useMemo(
    () => filterAnalyticsDataset(dataset, filters, analyticsReferenceDate),
    [dataset, filters, analyticsReferenceDate]
  );

  const kpis = useMemo(
    () => computeKpiMetrics(dataset, filters, basePath, analyticsReferenceDate),
    [dataset, filters, basePath, analyticsReferenceDate]
  );

  const issueTrends = useMemo(
    () => computeIssueTrends(filtered.issues, filtered.range),
    [filtered.issues, filtered.range]
  );

  const categoryBreakdown = useMemo(
    () => computeIssueCategoryBreakdown(filtered.issues, categories),
    [filtered.issues, categories]
  );

  const resolutionMetrics = useMemo(
    () => computeIssueResolutionMetrics(filtered.issues),
    [filtered.issues]
  );

  const issueStatusData = useMemo(() => {
    const rows = [
      {
        key: 'open',
        name: 'Open',
        value: filtered.issues.filter((i) => i.status === 'open').length,
        color: chartTheme.bluePrimary,
      },
      {
        key: 'under_review',
        name: 'Under Review',
        value: filtered.issues.filter((i) => i.status === 'under_review').length,
        color: chartTheme.amber,
      },
      {
        key: 'in_progress',
        name: 'In Progress',
        value: filtered.issues.filter((i) => i.status === 'in_progress').length,
        color: chartTheme.blueDeep,
      },
      {
        key: 'resolved',
        name: 'Resolved',
        value: filtered.issues.filter((i) => i.status === 'resolved').length,
        color: chartTheme.emerald,
      },
      {
        key: 'rejected',
        name: 'Rejected',
        value: filtered.issues.filter((i) => i.status === 'rejected').length,
        color: chartTheme.slate,
      },
    ];
    return rows.filter((r) => r.value > 0);
  }, [filtered.issues, chartTheme]);

  const issuePriorityData = useMemo(
    () => [
      { name: 'Urgent', count: filtered.issues.filter((i) => i.priority === 'urgent').length },
      { name: 'High', count: filtered.issues.filter((i) => i.priority === 'high').length },
      { name: 'Medium', count: filtered.issues.filter((i) => i.priority === 'medium').length },
      { name: 'Low', count: filtered.issues.filter((i) => i.priority === 'low').length },
    ],
    [filtered.issues]
  );

  const taskTrends = useMemo(
    () => computeTaskTrends(filtered.tasks, filtered.range),
    [filtered.tasks, filtered.range]
  );

  const deadlinePerf = useMemo(
    () => computeTaskDeadlinePerformance(filtered.tasks, analyticsReferenceDate),
    [filtered.tasks, analyticsReferenceDate]
  );

  const taskStatusData = useMemo(
    () => [
      {
        key: 'todo',
        name: 'To Do',
        count: filtered.tasks.filter((t) => t.status === 'todo').length,
        fill: chartTheme.slate,
      },
      {
        key: 'in_progress',
        name: 'In Progress',
        count: filtered.tasks.filter((t) => t.status === 'in_progress').length,
        fill: chartTheme.bluePrimary,
      },
      {
        key: 'in_review',
        name: 'In Review',
        count: filtered.tasks.filter((t) => t.status === 'in_review').length,
        fill: chartTheme.amber,
      },
      {
        key: 'completed',
        name: 'Completed',
        count: filtered.tasks.filter((t) => t.status === 'completed').length,
        fill: chartTheme.emerald,
      },
      {
        key: 'cancelled',
        name: 'Cancelled',
        count: filtered.tasks.filter((t) => t.status === 'cancelled').length,
        fill: chartTheme.red,
      },
    ],
    [filtered.tasks, chartTheme]
  );

  const teamWorkload = useMemo(
    () => computeTeamWorkload(filtered.tasks, members),
    [filtered.tasks, members]
  );

  const membershipGrowth = useMemo(
    () => computeMembershipGrowth(members, filtered.range),
    [members, filtered.range]
  );

  const roleDistribution = useMemo(() => {
    const active = members.filter((m) => m.status === 'active');
    return [
      { name: 'Owner', count: active.filter((m) => m.role === 'owner').length },
      { name: 'Admin', count: active.filter((m) => m.role === 'admin').length },
      { name: 'Manager', count: active.filter((m) => m.role === 'manager').length },
      { name: 'Member', count: active.filter((m) => m.role === 'member').length },
    ];
  }, [members]);

  const heatmapDays = useMemo(
    () => computeCommunityHeatmap(dataset, analyticsReferenceDate, 18),
    [dataset, analyticsReferenceDate]
  );

  const initiativeRows = useMemo(
    () => computeInitiativeProgressRows(filtered.initiatives, tasks, initiativeMembers),
    [filtered.initiatives, tasks, initiativeMembers]
  );

  const operationalSummary = useMemo(
    () => computeOperationalSummary(dataset, filters, analyticsReferenceDate),
    [dataset, filters, analyticsReferenceDate]
  );

  const handleExportCsv = (kind: CsvReportKind) => {
    setExportError(null);
    setExportMessage(null);
    try {
      const { filename, content } = buildCsvReport(
        kind,
        dataset,
        filters,
        role,
        analyticsReferenceDate
      );
      downloadCsvFile(filename, content);
      setExportMessage(`Downloaded ${filename}`);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Unable to export CSV report.');
    }
  };

  if (isLoading) {
    return <LoadingSkeleton rows={6} />;
  }

  if (error) {
    return <ErrorBanner message={error} onRetry={refetchAll} />;
  }

  const deadlineChartData = [
    { name: 'On Time', count: deadlinePerf.completedOnTime, fill: chartTheme.emerald },
    { name: 'Completed Late', count: deadlinePerf.completedLate, fill: chartTheme.amber },
    { name: 'Overdue Open', count: deadlinePerf.currentlyOverdue, fill: chartTheme.red },
    { name: 'On Track', count: deadlinePerf.upcomingOnTrack, fill: chartTheme.bluePrimary },
    { name: 'No Due Date', count: deadlinePerf.noDueDate, fill: chartTheme.slate },
  ];

  const reportCards: Array<{
    kind: CsvReportKind;
    title: string;
    description: string;
    rowCount: number;
    restricted?: boolean;
  }> = [
    {
      kind: 'issues',
      title: 'Issues Operational Export',
      description: 'Filtered issues with reference codes, categories, priorities, statuses, assignees, and resolution timestamps.',
      rowCount: filtered.issues.length,
    },
    {
      kind: 'tasks',
      title: 'Tasks Execution Export',
      description: 'Filtered tasks with assignees, due dates, linked issues, linked initiatives, and completion timestamps.',
      rowCount: filtered.tasks.length,
    },
    {
      kind: 'initiatives',
      title: 'Initiatives Progress Export',
      description: 'Community initiatives with participant counts and real task-based completion percentages.',
      rowCount: initiativeRows.length,
    },
    {
      kind: 'members',
      title: 'Members Directory Export',
      description: 'Workspace membership directory with roles, statuses, titles, and join timestamps.',
      rowCount: members.length,
    },
    ...(isAdminOrOwner
      ? [
          {
            kind: 'invitations' as const,
            title: 'Invitations Audit Export',
            description: 'Role-restricted audit of organization invitations, roles, statuses, and expiration windows.',
            rowCount: invitations.length,
            restricted: true,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Operational Analytics
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            {organization.name} · Deterministic metrics derived from organization records ({filtered.range.label}).
          </p>
        </div>
        {serverAnalytics && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] text-xs text-[#475569] dark:text-[#94A3B8]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A] dark:text-emerald-400" />
            <span>PostgreSQL analytics RPC verified</span>
          </div>
        )}
      </div>

      {/* Shared Analytics Filter Toolbar */}
      <AnalyticsToolbar
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters({ ...DEFAULT_ANALYTICS_FILTERS, preset: '90d' })}
        onRefresh={refetchAll}
        onExportCsv={handleExportCsv}
        categories={categories}
        members={members}
        initiatives={initiatives}
        role={role}
      />

      {exportError && <ErrorBanner message={exportError} />}
      {exportMessage && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-xs font-medium text-emerald-700 dark:text-emerald-300"
        >
          {exportMessage}
        </div>
      )}

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Analytics sections"
        className="flex items-center gap-1 overflow-x-auto border-b border-[#E2E8F0] dark:border-[#263449] pb-px"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-[#2563EB] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#60A5FA]'
                  : 'border-transparent text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {kpis.map((kpi) => {
              const sparkColor =
                kpi.key === 'overdue_tasks' && kpi.value > 0
                  ? chartTheme.red
                  : kpi.key === 'resolved_issues' || kpi.key === 'task_completion_rate'
                  ? chartTheme.emerald
                  : chartTheme.bluePrimary;

              return (
                <Link
                  key={kpi.key}
                  to={kpi.drilldownPath}
                  className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-xl"
                >
                  <Card
                    padding="md"
                    className="h-full transition-colors group-hover:border-[#2563EB]/50 dark:group-hover:border-[#3B82F6]/50"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] truncate">
                          {kpi.label}
                        </p>
                        <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                          {kpi.value}
                          {kpi.unit ?? ''}
                        </p>
                      </div>
                      <Sparkline
                        data={kpi.sparkline}
                        color={sparkColor}
                        gradientId={`an-spark-${kpi.key}`}
                      />
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-[#E2E8F0] dark:border-[#263449] flex items-center justify-between gap-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      <span className="inline-flex items-center gap-1 truncate">
                        {kpi.comparison.direction === 'up' && (
                          <TrendingUp className="w-3 h-3 text-[#16A34A] dark:text-emerald-400 shrink-0" />
                        )}
                        {kpi.comparison.direction === 'down' && (
                          <TrendingDown className="w-3 h-3 text-[#DC2626] dark:text-red-400 shrink-0" />
                        )}
                        {(kpi.comparison.direction === 'flat' ||
                          kpi.comparison.direction === 'unavailable') && (
                          <Minus className="w-3 h-3 shrink-0" />
                        )}
                        <span className="truncate">{kpi.comparison.label}</span>
                      </span>
                      <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <ChartCard
              title="Issue Volume & Open Backlog"
              subtitle="Reported vs resolved volume across selected period"
              heightClass="h-64"
              isEmpty={issueTrends.length === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={issueTrends} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridColor} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="created" name="Reported" fill={chartTheme.bluePrimary} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="resolved" name="Resolved" fill={chartTheme.emerald} radius={[4, 4, 0, 0]} />
                  <Line
                    type="monotone"
                    dataKey="openBacklog"
                    name="Open Backlog"
                    stroke={chartTheme.amber}
                    strokeWidth={2}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Task Execution Velocity"
              subtitle="Created vs completed tasks and active queue"
              heightClass="h-64"
              isEmpty={taskTrends.length === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={taskTrends} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                  <defs>
                    <linearGradient id="an-task-c" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chartTheme.bluePrimary} stopOpacity={0.28} />
                      <stop offset="100%" stopColor={chartTheme.bluePrimary} stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="an-task-d" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chartTheme.emerald} stopOpacity={0.3} />
                      <stop offset="100%" stopColor={chartTheme.emerald} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridColor} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Created"
                    stroke={chartTheme.bluePrimary}
                    fill="url(#an-task-c)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name="Completed"
                    stroke={chartTheme.emerald}
                    fill="url(#an-task-d)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card padding="md">
              <div className="flex items-center gap-2 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                <Clock className="w-4 h-4 text-[#2563EB] dark:text-[#3B82F6]" />
                <span>Average Issue Resolution Time</span>
              </div>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                {formatDurationHours(resolutionMetrics.averageHours)}
              </p>
              <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                Median: {formatDurationHours(resolutionMetrics.medianHours)} ({resolutionMetrics.sampleCount} resolved issues)
              </p>
            </Card>

            <Card padding="md">
              <div className="flex items-center gap-2 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                <AlertCircle className="w-4 h-4 text-[#D97706] dark:text-amber-400" />
                <span>Operational Attention Queue</span>
              </div>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                {operationalSummary.unresolvedUrgentIssues + operationalSummary.overdueTasks}
              </p>
              <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                {operationalSummary.unresolvedUrgentIssues} urgent issues · {operationalSummary.overdueTasks} overdue tasks
              </p>
            </Card>

            <Card padding="md">
              <div className="flex items-center gap-2 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                <TrendingUp className="w-4 h-4 text-[#16A34A] dark:text-emerald-400" />
                <span>On-Time Task Completion</span>
              </div>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                {operationalSummary.onTimeCompletionRatePct !== null
                  ? `${operationalSummary.onTimeCompletionRatePct}%`
                  : 'Unavailable'}
              </p>
              <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                {deadlinePerf.completedOnTime} on-time · {deadlinePerf.completedLate} late
              </p>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: ISSUES */}
      {activeTab === 'issues' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card padding="md">
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Resolved Sample Size
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                {resolutionMetrics.sampleCount}
              </p>
              <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                Issues with verified resolution timestamps
              </p>
            </Card>
            <Card padding="md">
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Mean Resolution Duration
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                {formatDurationHours(resolutionMetrics.averageHours)}
              </p>
              <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                Created to resolved timestamp delta
              </p>
            </Card>
            <Card padding="md">
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Median Resolution Duration
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#16A34A] dark:text-emerald-400">
                {formatDurationHours(resolutionMetrics.medianHours)}
              </p>
              <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                50th percentile turnaround
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <ChartCard
              title="Issue Status Breakdown"
              subtitle="Click any slice to inspect matching issues"
              className="lg:col-span-5"
              heightClass="h-64"
              isEmpty={issueStatusData.length === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={issueStatusData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    onClick={(_data, index) => {
                      const item = issueStatusData[index];
                      if (item?.key) navigate(`${basePath}/issues?status=${item.key}`);
                    }}
                    className="cursor-pointer"
                  >
                    {issueStatusData.map((item) => (
                      <Cell key={item.key} fill={item.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Category Volume Breakdown"
              subtitle="Open vs resolved distribution across categories"
              className="lg:col-span-7"
              heightClass="h-64"
              isEmpty={categoryBreakdown.length === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryBreakdown} margin={{ top: 8, right: 12, left: -16, bottom: 18 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridColor} vertical={false} />
                  <XAxis
                    dataKey="name"
                    interval={0}
                    tick={{ fontSize: 10, fill: chartTheme.axisColor }}
                    tickFormatter={(v: string) => (v.length > 14 ? `${v.slice(0, 13)}…` : v)}
                    stroke={chartTheme.gridColor}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="openCount"
                    name="Open"
                    stackId="cat"
                    fill={chartTheme.bluePrimary}
                    onClick={(_data, index) => {
                      const row = categoryBreakdown[index];
                      if (row?.categoryId && row.categoryId !== 'uncategorized') {
                        navigate(`${basePath}/issues?category=${row.categoryId}`);
                      }
                    }}
                    className="cursor-pointer"
                  />
                  <Bar
                    dataKey="resolvedCount"
                    name="Resolved"
                    stackId="cat"
                    fill={chartTheme.emerald}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <ChartCard
              title="Resolution Time by Category (Hours)"
              subtitle="Average hours from report to resolution"
              heightClass="h-64"
              isEmpty={resolutionMetrics.byCategory.length === 0}
              emptyMessage="No resolved issues in the selected range."
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={resolutionMetrics.byCategory}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 12, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridColor} horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={126}
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    tickFormatter={(v: string) => (v.length > 18 ? `${v.slice(0, 17)}…` : v)}
                    stroke={chartTheme.gridColor}
                  />
                  <Tooltip content={<ChartTooltip valueSuffix="h" />} />
                  <Bar
                    dataKey="averageHours"
                    name="Avg Hours"
                    fill={chartTheme.blueDeep}
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Monthly Resolution Time & Priority Mix"
              subtitle="Average vs median resolution hours per month"
              heightClass="h-64"
              isEmpty={resolutionMetrics.trend.length === 0}
              emptyMessage="Monthly resolution metrics require resolved issues."
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={resolutionMetrics.trend} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridColor} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <Tooltip content={<ChartTooltip valueSuffix="h" />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    type="monotone"
                    dataKey="averageHours"
                    name="Average (h)"
                    stroke={chartTheme.bluePrimary}
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="medianHours"
                    name="Median (h)"
                    stroke={chartTheme.emerald}
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <ChartCard
            title="Issue Priority Distribution"
            subtitle="Urgency breakdown of filtered issues"
            heightClass="h-52"
            isEmpty={filtered.issues.length === 0}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={issuePriorityData} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridColor} vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                  stroke={chartTheme.gridColor}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                  stroke={chartTheme.gridColor}
                />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" name="Issues" fill={chartTheme.bluePrimary} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      )}

      {/* TAB 3: TASKS */}
      {activeTab === 'tasks' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'On Time', value: deadlinePerf.completedOnTime, tone: 'text-[#16A34A] dark:text-emerald-400' },
              { label: 'Completed Late', value: deadlinePerf.completedLate, tone: 'text-[#D97706] dark:text-amber-400' },
              { label: 'Currently Overdue', value: deadlinePerf.currentlyOverdue, tone: 'text-[#DC2626] dark:text-red-400' },
              { label: 'Upcoming On Track', value: deadlinePerf.upcomingOnTrack, tone: 'text-[#2563EB] dark:text-[#60A5FA]' },
              {
                label: 'On-Time Rate',
                value: deadlinePerf.onTimeRatePct !== null ? `${deadlinePerf.onTimeRatePct}%` : 'N/A',
                tone: 'text-[#0F172A] dark:text-[#F8FAFC]',
              },
            ].map((stat) => (
              <Card key={stat.label} padding="md">
                <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                  {stat.label}
                </p>
                <p className={`mt-1 font-display text-xl font-bold tabular-nums ${stat.tone}`}>
                  {stat.value}
                </p>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <ChartCard
              title="Task Creation & Completion Trend"
              subtitle="Created, completed, and outstanding task count"
              heightClass="h-64"
              isEmpty={taskTrends.length === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={taskTrends} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridColor} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="created" name="Created" fill={chartTheme.bluePrimary} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="completed" name="Completed" fill={chartTheme.emerald} radius={[4, 4, 0, 0]} />
                  <Line
                    type="monotone"
                    dataKey="outstanding"
                    name="Outstanding"
                    stroke={chartTheme.amber}
                    strokeWidth={2}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Deadline Adherence Breakdown"
              subtitle="Completed on time vs late, overdue, and upcoming"
              heightClass="h-64"
              isEmpty={filtered.tasks.length === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deadlineChartData} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridColor} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="count" name="Tasks" radius={[4, 4, 0, 0]}>
                    {deadlineChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <ChartCard
              title="Task Status Distribution"
              subtitle="Click a bar to open Tasks filtered by status"
              className="lg:col-span-5"
              heightClass="h-64"
              isEmpty={filtered.tasks.length === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={taskStatusData} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridColor} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar
                    dataKey="count"
                    name="Tasks"
                    radius={[4, 4, 0, 0]}
                    onClick={(_data, index) => {
                      const entry = taskStatusData[index];
                      if (entry?.key) navigate(`${basePath}/tasks?status=${entry.key}`);
                    }}
                    className="cursor-pointer"
                  >
                    {taskStatusData.map((entry) => (
                      <Cell key={entry.key} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Team Workload Distribution"
              subtitle="Assigned tasks by member across stages"
              className="lg:col-span-7"
              heightClass="h-64"
              isEmpty={teamWorkload.length === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={teamWorkload}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridColor} horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={116}
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    tickFormatter={(v: string) => (v.length > 16 ? `${v.slice(0, 15)}…` : v)}
                    stroke={chartTheme.gridColor}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="todo" name="To Do" stackId="w" fill={chartTheme.slate} />
                  <Bar dataKey="inProgress" name="In Progress" stackId="w" fill={chartTheme.bluePrimary} />
                  <Bar dataKey="inReview" name="In Review" stackId="w" fill={chartTheme.amber} />
                  <Bar
                    dataKey="completed"
                    name="Completed"
                    stackId="w"
                    fill={chartTheme.emerald}
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
        </div>
      )}

      {/* TAB 4: COMMUNITY & MEMBERS */}
      {activeTab === 'community' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <ChartCard
              title="Membership Growth"
              subtitle="Active workspace members and new joins over time"
              className="lg:col-span-7"
              heightClass="h-64"
              isEmpty={membershipGrowth.length === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={membershipGrowth} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridColor} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="joined" name="New Joins" fill={chartTheme.bluePrimary} radius={[4, 4, 0, 0]} />
                  <Line
                    type="monotone"
                    dataKey="activeTotal"
                    name="Active Total"
                    stroke={chartTheme.emerald}
                    strokeWidth={2}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Active Role Distribution"
              subtitle="Permission breakdown across active members"
              className="lg:col-span-5"
              heightClass="h-64"
              isEmpty={members.length === 0}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={roleDistribution} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridColor} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                    stroke={chartTheme.gridColor}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="count" name="Members" fill={chartTheme.blueDeep} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <Card padding="md">
            <div className="mb-4">
              <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                18-Week Community Engagement Heatmap
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                Daily combined activity across issues, tasks, comments, published notices, and initiative sign-ups.
              </p>
            </div>
            <CommunityHeatmap days={heatmapDays} />
          </Card>
        </div>
      )}

      {/* TAB 5: INITIATIVES */}
      {activeTab === 'initiatives' && (
        <div className="space-y-5">
          <ChartCard
            title="Initiative Completion Comparison"
            subtitle="Task-derived completion percentage per initiative"
            heightClass="h-64"
            isEmpty={initiativeRows.length === 0}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={initiativeRows.map((r) => ({
                  name: r.title,
                  completionPct: r.completionPct ?? 0,
                }))}
                margin={{ top: 8, right: 12, left: -16, bottom: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.gridColor} vertical={false} />
                <XAxis
                  dataKey="name"
                  interval={0}
                  tick={{ fontSize: 10, fill: chartTheme.axisColor }}
                  tickFormatter={(v: string) => (v.length > 18 ? `${v.slice(0, 17)}…` : v)}
                  stroke={chartTheme.gridColor}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                  stroke={chartTheme.gridColor}
                />
                <Tooltip content={<ChartTooltip valueSuffix="%" />} />
                <Bar
                  dataKey="completionPct"
                  name="Completion"
                  fill={chartTheme.emerald}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <Card padding="none" className="overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#263449]">
              <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Initiatives Breakdown
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] dark:border-[#263449] bg-[#F8FAFC] dark:bg-[#172337] text-[#64748B] dark:text-[#94A3B8]">
                    <th className="py-3 px-4 font-semibold">Initiative</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Participants</th>
                    <th className="py-3 px-4 font-semibold">Linked Tasks</th>
                    <th className="py-3 px-4 font-semibold">Completion</th>
                    <th className="py-3 px-4 font-semibold">Target Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#263449]">
                  {initiativeRows.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-[#F8FAFC] dark:hover:bg-[#172337] transition-colors"
                    >
                      <td className="py-3 px-4">
                        <Link
                          to={`${basePath}/initiatives/${row.id}`}
                          className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#2563EB] dark:hover:text-[#60A5FA]"
                        >
                          {row.title}
                        </Link>
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {row.category}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <InitiativeStatusLabel status={row.status} />
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                        {row.participantCount}
                        {row.maxParticipants ? ` / ${row.maxParticipants}` : ''}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                        {row.completedTasks}/{row.eligibleTasks}
                      </td>
                      <td className="py-3 px-4">
                        {row.completionPct === null ? (
                          <span className="text-[#64748B] dark:text-[#94A3B8]">No eligible tasks</span>
                        ) : (
                          <div className="flex items-center gap-2 min-w-[120px]">
                            <div className="flex-1 h-1.5 rounded-full bg-[#E2E8F0] dark:bg-[#263449] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#16A34A] dark:bg-emerald-500"
                                style={{ width: `${row.completionPct}%` }}
                              />
                            </div>
                            <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                              {row.completionPct}%
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                        {row.targetDate ?? '—'}
                      </td>
                    </tr>
                  ))}
                  {initiativeRows.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-[#64748B] dark:text-[#94A3B8]"
                      >
                        No initiatives match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 6: REPORTS */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: 'Urgent Open Issues', value: operationalSummary.unresolvedUrgentIssues },
              { label: 'Overdue Tasks', value: operationalSummary.overdueTasks },
              { label: 'Pending Reviews', value: operationalSummary.pendingTaskReviews },
              {
                label: 'Issue Resolution Rate',
                value:
                  operationalSummary.issueResolutionRatePct !== null
                    ? `${operationalSummary.issueResolutionRatePct}%`
                    : 'N/A',
              },
              {
                label: 'On-Time Completion',
                value:
                  operationalSummary.onTimeCompletionRatePct !== null
                    ? `${operationalSummary.onTimeCompletionRatePct}%`
                    : 'N/A',
              },
            ].map((item) => (
              <Card key={item.label} padding="md">
                <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                  {item.label}
                </p>
                <p className="mt-1 font-display text-xl font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {item.value}
                </p>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reportCards.map((card) => (
              <Card key={card.kind} padding="md" className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      <FileSpreadsheet className="w-4 h-4 text-[#2563EB] dark:text-[#3B82F6]" />
                      <span>{card.title}</span>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                      {card.rowCount} rows
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                    {card.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0] dark:border-[#263449]">
                  <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {card.restricted ? 'Admin & Owner access only' : `Window: ${filtered.range.label}`}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleExportCsv(card.kind)}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download CSV</span>
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
