import React from 'react';
import { Calendar, Download, RefreshCw, RotateCcw } from 'lucide-react';
import type { AnalyticsFilterState, CsvReportKind, DateRangePreset } from '../../lib/analytics';
import type { Initiative, IssueCategory, OrganizationMember, OrgRole } from '../../types/database';
import { hasAtLeastRole } from '../../lib/permissions';
import { Button } from '../ui/Button';

interface AnalyticsToolbarProps {
  filters: AnalyticsFilterState;
  onChange: (next: AnalyticsFilterState) => void;
  onReset: () => void;
  onRefresh?: () => void;
  onExportCsv: (kind: CsvReportKind) => void;
  categories: IssueCategory[];
  members: OrganizationMember[];
  initiatives: Initiative[];
  role: OrgRole;
  compact?: boolean;
}

const DATE_PRESETS: Array<{ value: DateRangePreset; label: string }> = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'this_month', label: 'This month' },
  { value: 'last_month', label: 'Last month' },
  { value: 'this_year', label: 'This year' },
  { value: 'all', label: 'All time' },
  { value: 'custom', label: 'Custom range' },
];

export const AnalyticsToolbar: React.FC<AnalyticsToolbarProps> = ({
  filters,
  onChange,
  onReset,
  onRefresh,
  onExportCsv,
  categories,
  members,
  initiatives,
  role,
  compact = false,
}) => {
  const activeMembers = members.filter((m) => m.status === 'active');
  const isAdminOrOwner = hasAtLeastRole(role, 'admin');

  const selectClass =
    'max-w-full min-w-0 px-2.5 py-1.5 text-xs border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB] dark:focus:ring-[#3B82F6]';

  return (
    <div className="bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-3.5 space-y-3 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            <Calendar className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#3B82F6]" aria-hidden="true" />
            <span>Range</span>
          </div>
          <select
            aria-label="Date range preset"
            value={filters.preset}
            onChange={(e) =>
              onChange({ ...filters, preset: e.target.value as DateRangePreset })
            }
            className={selectClass}
          >
            {DATE_PRESETS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>

          {filters.preset === 'custom' && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                aria-label="Custom start date"
                value={filters.customStart}
                onChange={(e) => onChange({ ...filters, customStart: e.target.value })}
                className={selectClass}
              />
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">to</span>
              <input
                type="date"
                aria-label="Custom end date"
                value={filters.customEnd}
                onChange={(e) => onChange({ ...filters, customEnd: e.target.value })}
                className={selectClass}
              />
            </div>
          )}

          {!compact && (
            <>
              <select
                aria-label="Filter by issue category"
                value={filters.categoryId}
                onChange={(e) => onChange({ ...filters, categoryId: e.target.value })}
                className={selectClass}
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by priority"
                value={filters.priority}
                onChange={(e) =>
                  onChange({
                    ...filters,
                    priority: e.target.value as AnalyticsFilterState['priority'],
                  })
                }
                className={selectClass}
              >
                <option value="all">All Priorities</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>

              <select
                aria-label="Filter by assignee"
                value={filters.assigneeId}
                onChange={(e) => onChange({ ...filters, assigneeId: e.target.value })}
                className={selectClass}
              >
                <option value="all">All Assignees</option>
                <option value="unassigned">Unassigned</option>
                {activeMembers.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.profile?.full_name ?? m.user_id}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by initiative"
                value={filters.initiativeId}
                onChange={(e) => onChange({ ...filters, initiativeId: e.target.value })}
                className={selectClass}
              >
                <option value="all">All Initiatives</option>
                {initiatives.map((init) => (
                  <option key={init.id} value={init.id}>
                    {init.title}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
          {!compact && (
            <>
              <select
                aria-label="Filter by issue status"
                value={filters.issueStatus}
                onChange={(e) =>
                  onChange({
                    ...filters,
                    issueStatus: e.target.value as AnalyticsFilterState['issueStatus'],
                  })
                }
                className={selectClass}
              >
                <option value="all">Issue: All</option>
                <option value="open">Issue: Open</option>
                <option value="under_review">Issue: Under Review</option>
                <option value="in_progress">Issue: In Progress</option>
                <option value="resolved">Issue: Resolved</option>
                <option value="rejected">Issue: Rejected</option>
              </select>

              <select
                aria-label="Filter by task status"
                value={filters.taskStatus}
                onChange={(e) =>
                  onChange({
                    ...filters,
                    taskStatus: e.target.value as AnalyticsFilterState['taskStatus'],
                  })
                }
                className={selectClass}
              >
                <option value="all">Task: All</option>
                <option value="todo">Task: To Do</option>
                <option value="in_progress">Task: In Progress</option>
                <option value="in_review">Task: In Review</option>
                <option value="completed">Task: Completed</option>
                <option value="cancelled">Task: Cancelled</option>
              </select>
            </>
          )}

          <Button variant="ghost" size="sm" onClick={onReset} aria-label="Reset filters">
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </Button>

          {onRefresh && (
            <Button variant="secondary" size="sm" onClick={onRefresh} aria-label="Refresh analytics">
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Refresh</span>
            </Button>
          )}

          <div className="inline-flex items-center gap-1.5 max-w-full min-w-0">
            <select
              aria-label="Export CSV report"
              defaultValue=""
              onChange={(e) => {
                const kind = e.target.value as CsvReportKind | '';
                if (!kind) return;
                onExportCsv(kind);
                e.target.value = '';
              }}
              className="max-w-full min-w-0 px-2.5 py-1.5 text-xs font-medium border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-[#F8FAFC] dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
            >
              <option value="" disabled>
                Export CSV...
              </option>
              <option value="issues">Issues Report (CSV)</option>
              <option value="tasks">Tasks Report (CSV)</option>
              <option value="initiatives">Initiatives Report (CSV)</option>
              <option value="members">Members Directory (CSV)</option>
              {isAdminOrOwner && (
                <option value="invitations">Invitations Audit (CSV)</option>
              )}
            </select>
            <Download className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8] hidden sm:inline shrink-0" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
};
