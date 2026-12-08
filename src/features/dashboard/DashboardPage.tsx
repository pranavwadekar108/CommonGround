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
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  Minus,
  Pin,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useWorkspace } from '../organizations/WorkspaceContext';
import { calculateInitiativeProgress, formatRelativeDate, isTaskOverdue } from '../../lib/domain';
import {
  DEFAULT_ANALYTICS_FILTERS,
  buildCsvReport,
  computeIssueCategoryBreakdown,
  computeIssueTrends,
  computeKpiMetrics,
  computeOperationalSummary,
  computeTaskTrends,
  computeTeamWorkload,
  filterAnalyticsDataset,
  type AnalyticsDataset,
  type AnalyticsFilterState,
  type CsvReportKind,
} from '../../lib/analytics';
import { downloadCsvFile } from '../../lib/exportCsv';
import { Card } from '../../components/ui/Card';
import { ErrorBanner, LoadingSkeleton } from '../../components/ui/States';
import { IssueStatusLabel, PriorityLabel, TaskStatusLabel } from '../../components/ui/StatusIndicator';
import { AnalyticsToolbar } from '../../components/charts/AnalyticsToolbar';
import { ChartCard } from '../../components/charts/ChartCard';
import { ChartTooltip } from '../../components/charts/CustomTooltip';
import { Sparkline } from '../../components/charts/Sparkline';
import { useChartTheme } from '../../components/charts/chartTheme';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const chartTheme = useChartTheme();
  const {
    organization,
    role,
    currentUser,
    issues,
    tasks,
    initiatives,
    initiativeMembers,
    members,
    categories,
    announcements,
    comments,
    activityLogs,
    invitations,
    analyticsReferenceDate,
    basePath,
    isLoading,
    error,
    refetchAll,
  } = useWorkspace();

  const [filters, setFilters] = useState<AnalyticsFilterState>({
    ...DEFAULT_ANALYTICS_FILTERS,
    preset: '90d',
  });
  const [exportError, setExportError] = useState<string | null>(null);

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

  const taskTrends = useMemo(
    () => computeTaskTrends(filtered.tasks, filtered.range),
    [filtered.tasks, filtered.range]
  );

  const categoryBreakdown = useMemo(
    () => computeIssueCategoryBreakdown(filtered.issues, categories),
    [filtered.issues, categories]
  );

  const teamWorkload = useMemo(
    () => computeTeamWorkload(filtered.tasks, members).slice(0, 6),
    [filtered.tasks, members]
  );

  const issueStatusDonut = useMemo(() => {
    const items = [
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
    return items.filter((item) => item.value > 0);
  }, [filtered.issues, chartTheme]);

  const priorityDistribution = useMemo(
    () => [
      {
        name: 'Urgent',
        issues: filtered.issues.filter((i) => i.priority === 'urgent').length,
        tasks: filtered.tasks.filter((t) => t.priority === 'urgent').length,
      },
      {
        name: 'High',
        issues: filtered.issues.filter((i) => i.priority === 'high').length,
        tasks: filtered.tasks.filter((t) => t.priority === 'high').length,
      },
      {
        name: 'Medium',
        issues: filtered.issues.filter((i) => i.priority === 'medium').length,
        tasks: filtered.tasks.filter((t) => t.priority === 'medium').length,
      },
      {
        name: 'Low',
        issues: filtered.issues.filter((i) => i.priority === 'low').length,
        tasks: filtered.tasks.filter((t) => t.priority === 'low').length,
      },
    ],
    [filtered.issues, filtered.tasks]
  );

  const summary = useMemo(
    () => computeOperationalSummary(dataset, filters, analyticsReferenceDate),
    [dataset, filters, analyticsReferenceDate]
  );

  const myTasks = useMemo(
    () =>
      tasks
        .filter(
          (t) =>
            t.assigned_to === currentUser.id &&
            t.status !== 'completed' &&
            t.status !== 'cancelled'
        )
        .slice(0, 5),
    [tasks, currentUser.id]
  );

  const upcomingDeadlines = useMemo(
    () =>
      tasks
        .filter(
          (t) => t.due_date && t.status !== 'completed' && t.status !== 'cancelled'
        )
        .sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? ''))
        .slice(0, 5),
    [tasks]
  );

  const activeInitiativesList = useMemo(
    () =>
      initiatives
        .filter((init) => init.status === 'active' || init.status === 'planned')
        .slice(0, 4)
        .map((init) => ({
          init,
          progress: calculateInitiativeProgress(
            tasks.filter((t) => t.initiative_id === init.id)
          ),
        })),
    [initiatives, tasks]
  );

  const latestAnnouncements = useMemo(
    () => announcements.filter((a) => a.status === 'published').slice(0, 3),
    [announcements]
  );

  const handleExportCsv = (kind: CsvReportKind) => {
    setExportError(null);
    try {
      const { filename, content } = buildCsvReport(
        kind,
        dataset,
        filters,
        role,
        analyticsReferenceDate
      );
      downloadCsvFile(filename, content);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Unable to export CSV.');
    }
  };

  if (isLoading) {
    return <LoadingSkeleton rows={6} />;
  }

  if (error) {
    return <ErrorBanner message={error} onRetry={refetchAll} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            {organization.name} Command Center
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            {organization.location ? `${organization.location} · ` : ''}
            Operational trends across issues, tasks, team workload, and initiatives ({filtered.range.label}).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to={`${basePath}/analytics`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#101D36] hover:bg-[#172848] dark:bg-[#1E293B] dark:hover:bg-[#263449] text-white text-xs font-medium transition-colors whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Deep Analytics</span>
          </Link>
          <Link
            to={`${basePath}/issues`}
            className="px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium transition-colors whitespace-nowrap"
          >
            Report Issue
          </Link>
          <Link
            to={`${basePath}/my-tasks`}
            className="px-3.5 py-2 rounded-lg bg-white dark:bg-[#172337] border border-[#E2E8F0] dark:border-[#263449] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] text-xs font-medium transition-colors whitespace-nowrap"
          >
            My Tasks
          </Link>
        </div>
      </div>

      {/* Compact Toolbar */}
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
        compact
      />

      {exportError && <ErrorBanner message={exportError} />}

      {/* 8 Clickable KPI Cards with Sparklines & Period Comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const sparkColor =
            kpi.key === 'overdue_tasks' && kpi.value > 0
              ? chartTheme.red
              : kpi.key === 'resolved_issues' || kpi.key === 'task_completion_rate'
              ? chartTheme.emerald
              : chartTheme.bluePrimary;

          const valueTone =
            kpi.key === 'overdue_tasks' && kpi.value > 0
              ? 'text-[#DC2626] dark:text-red-400'
              : kpi.key === 'resolved_issues' || kpi.key === 'task_completion_rate'
              ? 'text-[#16A34A] dark:text-emerald-400'
              : 'text-[#0F172A] dark:text-[#F8FAFC]';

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
                    <p
                      className={`mt-1.5 font-display text-2xl font-bold tabular-nums ${valueTone}`}
                    >
                      {kpi.value}
                      {kpi.unit ?? ''}
                    </p>
                  </div>
                  <Sparkline
                    data={kpi.sparkline}
                    color={sparkColor}
                    gradientId={`dash-spark-${kpi.key}`}
                  />
                </div>
                <div className="mt-3 pt-2.5 border-t border-[#E2E8F0] dark:border-[#263449] flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 text-[#64748B] dark:text-[#94A3B8] truncate">
                    {kpi.comparison.direction === 'up' && (
                      <TrendingUp className="w-3 h-3 text-[#16A34A] dark:text-emerald-400 shrink-0" />
                    )}
                    {kpi.comparison.direction === 'down' && (
                      <TrendingDown className="w-3 h-3 text-[#DC2626] dark:text-red-400 shrink-0" />
                    )}
                    {(kpi.comparison.direction === 'flat' ||
                      kpi.comparison.direction === 'unavailable') && (
                      <Minus className="w-3 h-3 text-[#64748B] dark:text-[#94A3B8] shrink-0" />
                    )}
                    <span className="truncate">{kpi.comparison.label}</span>
                  </span>
                  <ArrowRight className="w-3 h-3 text-[#64748B] dark:text-[#94A3B8] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Deterministic Operational Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl px-4 py-3">
          <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
            Unresolved Urgent Issues
          </p>
          <p
            className={`mt-1 font-display text-lg font-bold tabular-nums ${
              summary.unresolvedUrgentIssues > 0
                ? 'text-[#DC2626] dark:text-red-400'
                : 'text-[#0F172A] dark:text-[#F8FAFC]'
            }`}
          >
            {summary.unresolvedUrgentIssues}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl px-4 py-3">
          <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
            Tasks Pending Review
          </p>
          <p className="mt-1 font-display text-lg font-bold tabular-nums text-[#D97706] dark:text-amber-400">
            {summary.pendingTaskReviews}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl px-4 py-3">
          <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
            Issue Resolution Rate
          </p>
          <p className="mt-1 font-display text-lg font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {summary.issueResolutionRatePct !== null ? `${summary.issueResolutionRatePct}%` : 'N/A'}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl px-4 py-3">
          <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
            On-Time Task Completion
          </p>
          <p className="mt-1 font-display text-lg font-bold tabular-nums text-[#16A34A] dark:text-emerald-400">
            {summary.onTimeCompletionRatePct !== null
              ? `${summary.onTimeCompletionRatePct}%`
              : 'N/A'}
          </p>
        </div>
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <ChartCard
          title="Issue Volume & Backlog Trend"
          subtitle="Reported vs resolved issues and cumulative open backlog"
          className="lg:col-span-7"
          heightClass="h-64"
          isEmpty={issueTrends.length === 0}
          emptyMessage="No issues recorded in this time window."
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
              <Bar
                dataKey="created"
                name="Reported"
                fill={chartTheme.bluePrimary}
                radius={[4, 4, 0, 0]}
                isAnimationActive={chartTheme.animate}
              />
              <Bar
                dataKey="resolved"
                name="Resolved"
                fill={chartTheme.emerald}
                radius={[4, 4, 0, 0]}
                isAnimationActive={chartTheme.animate}
              />
              <Line
                type="monotone"
                dataKey="openBacklog"
                name="Open Backlog"
                stroke={chartTheme.amber}
                strokeWidth={2}
                dot={{ r: 2.5 }}
                isAnimationActive={chartTheme.animate}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Issue Status Distribution"
          subtitle="Click a status slice to filter the Issues queue"
          className="lg:col-span-5"
          heightClass="h-64"
          isEmpty={issueStatusDonut.length === 0}
          emptyMessage="No issue status records in this window."
        >
          <div className="h-full grid grid-cols-1 sm:grid-cols-12 items-center gap-2">
            <div className="sm:col-span-7 h-52 sm:h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={issueStatusDonut}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={2}
                    isAnimationActive={chartTheme.animate}
                    onClick={(_data, index) => {
                      const entry = issueStatusDonut[index];
                      if (entry?.key) navigate(`${basePath}/issues?status=${entry.key}`);
                    }}
                    className="cursor-pointer"
                  >
                    {issueStatusDonut.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="sm:col-span-5 space-y-2 pr-1">
              {issueStatusDonut.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate(`${basePath}/issues?status=${item.key}`)}
                  className="w-full flex items-center justify-between text-xs hover:bg-[#F8FAFC] dark:hover:bg-[#172337] px-2 py-1 rounded transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 text-[#475569] dark:text-[#94A3B8] truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                    {item.value}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </ChartCard>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard
          title="Task Execution Trends"
          subtitle="Tasks created vs verified completed over the selected period"
          heightClass="h-60"
          isEmpty={taskTrends.length === 0}
          emptyMessage="No task activity recorded in this window."
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={taskTrends} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
              <defs>
                <linearGradient id="dash-task-created" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={chartTheme.bluePrimary} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={chartTheme.bluePrimary} stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="dash-task-done" x1="0" y1="0" x2="0" y2="1">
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
                strokeWidth={2}
                fill="url(#dash-task-created)"
                isAnimationActive={chartTheme.animate}
              />
              <Area
                type="monotone"
                dataKey="completed"
                name="Completed"
                stroke={chartTheme.emerald}
                strokeWidth={2}
                fill="url(#dash-task-done)"
                isAnimationActive={chartTheme.animate}
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Team Workload Distribution"
          subtitle="Assigned tasks by member across workflow stages"
          heightClass="h-60"
          isEmpty={teamWorkload.length === 0}
          emptyMessage="No assigned tasks in the selected period."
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
                width={108}
                tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                tickFormatter={(v: string) => (v.length > 15 ? `${v.slice(0, 14)}…` : v)}
                stroke={chartTheme.gridColor}
              />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar
                dataKey="todo"
                name="To Do"
                stackId="a"
                fill={chartTheme.slate}
                isAnimationActive={chartTheme.animate}
              />
              <Bar
                dataKey="inProgress"
                name="In Progress"
                stackId="a"
                fill={chartTheme.bluePrimary}
                isAnimationActive={chartTheme.animate}
              />
              <Bar
                dataKey="inReview"
                name="In Review"
                stackId="a"
                fill={chartTheme.amber}
                isAnimationActive={chartTheme.animate}
              />
              <Bar
                dataKey="completed"
                name="Completed"
                stackId="a"
                fill={chartTheme.emerald}
                radius={[0, 4, 4, 0]}
                isAnimationActive={chartTheme.animate}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Category & Priority Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard
          title="Issues by Category"
          subtitle="Sorted by volume · Click to open filtered issues"
          heightClass="h-56"
          isEmpty={categoryBreakdown.length === 0}
          emptyMessage="No issue categories recorded in this window."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={categoryBreakdown}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 12, bottom: 4 }}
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
                width={126}
                tick={{ fontSize: 11, fill: chartTheme.axisColor }}
                tickFormatter={(v: string) => (v.length > 18 ? `${v.slice(0, 17)}…` : v)}
                stroke={chartTheme.gridColor}
              />
              <Tooltip content={<ChartTooltip />} />
              <Bar
                dataKey="count"
                name="Issues"
                fill={chartTheme.bluePrimary}
                radius={[0, 4, 4, 0]}
                isAnimationActive={chartTheme.animate}
                onClick={(_data, index) => {
                  const row = categoryBreakdown[index];
                  if (row?.categoryId && row.categoryId !== 'uncategorized') {
                    navigate(`${basePath}/issues?category=${row.categoryId}`);
                  }
                }}
                className="cursor-pointer"
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Priority Breakdown"
          subtitle="Issues and tasks grouped by urgency"
          heightClass="h-56"
          isEmpty={filtered.issues.length === 0 && filtered.tasks.length === 0}
          emptyMessage="No issues or tasks in the selected period."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={priorityDistribution} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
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
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar
                dataKey="issues"
                name="Issues"
                fill={chartTheme.bluePrimary}
                radius={[4, 4, 0, 0]}
                isAnimationActive={chartTheme.animate}
              />
              <Bar
                dataKey="tasks"
                name="Tasks"
                fill={chartTheme.blueDeep}
                radius={[4, 4, 0, 0]}
                isAnimationActive={chartTheme.animate}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Operational Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card padding="none" className="lg:col-span-7 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#263449] flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Recent Issues
            </h2>
            <Link
              to={`${basePath}/issues`}
              className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline inline-flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-[#E2E8F0] dark:divide-[#263449]">
            {issues.slice(0, 5).map((iss) => (
              <Link
                key={iss.id}
                to={`${basePath}/issues/${iss.id}`}
                className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-[#F8FAFC] dark:hover:bg-[#172337] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8] shrink-0">
                      {iss.reference_code}
                    </span>
                    <span className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">
                      {iss.title}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 truncate">
                    {iss.category?.name ?? 'General'} · Reported by{' '}
                    {iss.reporter?.full_name ?? 'Member'}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <PriorityLabel priority={iss.priority} />
                  <IssueStatusLabel status={iss.status} />
                </div>
              </Link>
            ))}
            {issues.length === 0 && (
              <p className="p-6 text-xs text-[#64748B] dark:text-[#94A3B8] text-center">
                No issues reported yet.
              </p>
            )}
          </div>
        </Card>

        <div className="lg:col-span-5 space-y-5">
          <Card padding="none" className="overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#263449] flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                My Assigned Tasks
              </h2>
              <Link
                to={`${basePath}/my-tasks`}
                className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline"
              >
                Open My Tasks
              </Link>
            </div>
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#263449]">
              {myTasks.length === 0 ? (
                <p className="p-5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  You have no pending assigned tasks.
                </p>
              ) : (
                myTasks.map((t) => (
                  <Link
                    key={t.id}
                    to={`${basePath}/tasks/${t.id}`}
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#F8FAFC] dark:hover:bg-[#172337]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        {t.title}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 font-mono">
                        {t.reference_code}
                      </p>
                    </div>
                    <TaskStatusLabel status={t.status} />
                  </Link>
                ))
              )}
            </div>
          </Card>

          <Card padding="none" className="overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#263449] flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Upcoming Deadlines
              </h2>
              <Calendar className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true" />
            </div>
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#263449]">
              {upcomingDeadlines.length === 0 ? (
                <p className="p-5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  No upcoming task deadlines.
                </p>
              ) : (
                upcomingDeadlines.map((t) => {
                  const overdue = isTaskOverdue(t, analyticsReferenceDate);
                  return (
                    <Link
                      key={t.id}
                      to={`${basePath}/tasks/${t.id}`}
                      className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#F8FAFC] dark:hover:bg-[#172337]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">
                          {t.title}
                        </p>
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                          {t.assignee?.full_name ?? 'Unassigned'}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-mono tabular-nums shrink-0 ${
                          overdue
                            ? 'text-[#DC2626] dark:text-red-400 font-semibold'
                            : 'text-[#64748B] dark:text-[#94A3B8]'
                        }`}
                      >
                        {t.due_date}
                        {overdue ? ' (Overdue)' : ''}
                      </span>
                    </Link>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Active Initiatives Progress + Announcements + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card padding="none" className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#263449] flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Initiatives Progress
            </h2>
            <Link
              to={`${basePath}/initiatives`}
              className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="divide-y divide-[#E2E8F0] dark:divide-[#263449]">
            {activeInitiativesList.length === 0 ? (
              <p className="p-5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                No active initiatives yet.
              </p>
            ) : (
              activeInitiativesList.map(({ init, progress }) => (
                <Link
                  key={init.id}
                  to={`${basePath}/initiatives/${init.id}`}
                  className="block px-5 py-3.5 hover:bg-[#F8FAFC] dark:hover:bg-[#172337] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                      {init.title}
                    </span>
                    <span className="font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums shrink-0">
                      {progress.percentage !== null ? `${progress.percentage}%` : 'No tasks'}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-[#E2E8F0] dark:bg-[#263449] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2563EB] dark:bg-[#3B82F6]"
                      style={{ width: `${progress.percentage ?? 0}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    {progress.completedCount}/{progress.eligibleCount} linked tasks completed
                  </p>
                </Link>
              ))
            )}
          </div>
        </Card>

        <Card padding="none" className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#263449] flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Latest Announcements
            </h2>
            <Link
              to={`${basePath}/announcements`}
              className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="divide-y divide-[#E2E8F0] dark:divide-[#263449]">
            {latestAnnouncements.length === 0 ? (
              <p className="p-5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                No published announcements yet.
              </p>
            ) : (
              latestAnnouncements.map((ann) => (
                <div key={ann.id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {ann.is_pinned && (
                        <Pin className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
                      )}
                      <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        {ann.title}
                      </h3>
                    </div>
                    <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] shrink-0">
                      {formatRelativeDate(ann.published_at ?? ann.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8] line-clamp-2">
                    {ann.content}
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card padding="none" className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#263449] flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Recent Activity
            </h2>
            <Link
              to={`${basePath}/activity`}
              className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline"
            >
              Full audit log
            </Link>
          </div>
          <div className="divide-y divide-[#E2E8F0] dark:divide-[#263449]">
            {activityLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-[#0F172A] dark:text-[#F8FAFC] truncate">
                    {log.summary}
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                    {log.actor?.full_name ?? 'System'}
                  </p>
                </div>
                <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] shrink-0">
                  {formatRelativeDate(log.created_at)}
                </span>
              </div>
            ))}
            {activityLogs.length === 0 && (
              <p className="p-5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                No recent activity.
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
