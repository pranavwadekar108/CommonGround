import React, { useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  ClipboardList,
  Compass,
  FolderKanban,
  Megaphone,
  Users,
} from 'lucide-react';
import { useWorkspace } from '../organizations/WorkspaceContext';
import { formatRelativeDate } from '../../lib/domain';
import { Card } from '../../components/ui/Card';
import { EmptyState, ErrorBanner, LoadingSkeleton } from '../../components/ui/States';

const ENTITY_ICONS: Record<string, React.FC<{ className?: string }>> = {
  issue: ClipboardList,
  task: FolderKanban,
  announcement: Megaphone,
  initiative: Compass,
  member: Users,
  organization: Building2,
};

export const ActivityPage: React.FC = () => {
  const { activityLogs, isLoading, error, refetchAll } = useWorkspace();
  const [entityFilter, setEntityFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    if (entityFilter === 'all') return activityLogs;
    return activityLogs.filter((l) => l.entity_type === entityFilter);
  }, [activityLogs, entityFilter]);

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorBanner message={error} onRetry={refetchAll} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Activity Log
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Trusted audit trail generated automatically by workflow transactions.
          </p>
        </div>

        <select
          aria-label="Filter activity by module"
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC]"
        >
          <option value="all">All Modules</option>
          <option value="issue">Issues</option>
          <option value="task">Tasks</option>
          <option value="announcement">Announcements</option>
          <option value="initiative">Initiatives</option>
          <option value="member">Members</option>
          <option value="organization">Organization</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No activity recorded"
          description="Operational events will appear here as members collaborate."
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="divide-y divide-[#E2E8F0] dark:divide-[#263449]">
            {filtered.map((log) => {
              const Icon = ENTITY_ICONS[log.entity_type] ?? Activity;
              return (
                <div
                  key={log.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-0.5 w-7 h-7 rounded-lg bg-[#F1F5F9] dark:bg-[#172337] border border-[#E2E8F0] dark:border-[#263449] text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm text-[#0F172A] dark:text-[#F8FAFC]">{log.summary}</p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                        {log.actor?.full_name ?? 'System'} ·{' '}
                        <span className="capitalize">{log.entity_type}</span>
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums shrink-0 pl-10 sm:pl-0">
                    {formatRelativeDate(log.created_at)}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
};
