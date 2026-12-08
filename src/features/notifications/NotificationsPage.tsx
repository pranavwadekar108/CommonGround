import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import { useWorkspace } from '../organizations/WorkspaceContext';
import { formatRelativeDate } from '../../lib/domain';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, ErrorBanner, LoadingSkeleton } from '../../components/ui/States';

export const NotificationsPage: React.FC = () => {
  const {
    notifications,
    basePath,
    analyticsReferenceDate,
    isLoading,
    error,
    refetchAll,
    markNotificationRead,
    markAllNotificationsRead,
  } = useWorkspace();
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const grouped = useMemo(() => {
    const todayPrefix = analyticsReferenceDate.slice(0, 10);
    const today = notifications.filter((n) => n.created_at.slice(0, 10) === todayPrefix);
    const earlier = notifications.filter((n) => n.created_at.slice(0, 10) !== todayPrefix);
    return [
      { label: 'Today', items: today },
      { label: 'Earlier', items: earlier },
    ].filter((g) => g.items.length > 0);
  }, [notifications, analyticsReferenceDate]);

  if (isLoading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorBanner message={error} onRetry={refetchAll} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Notifications
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            {unreadCount} unread updates in this organization.
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="secondary" size="sm" onClick={() => markAllNotificationsRead()}>
            <CheckCheck className="w-4 h-4" />
            <span>Mark all as read</span>
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          title="All caught up"
          description="Assignment alerts, workflow updates, and newly published announcements will appear here."
        />
      ) : (
        <div className="space-y-5">
          {grouped.map((group) => (
            <div key={group.label} className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                {group.label}
              </h2>
              <Card
                padding="none"
                className="overflow-hidden divide-y divide-[#E2E8F0] dark:divide-[#263449]"
              >
                {group.items.map((n) => (
                  <div
                    key={n.id}
                    className={`px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      !n.is_read
                        ? 'bg-[#2563EB]/[0.04] dark:bg-[#3B82F6]/[0.08]'
                        : 'bg-white dark:bg-[#111C2E]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {n.title}
                        </span>
                        {!n.is_read && (
                          <span className="text-[11px] font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                            Unread
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                        {n.message}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                        {formatRelativeDate(n.created_at)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!n.is_read && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => markNotificationRead(n.id)}
                        >
                          Mark read
                        </Button>
                      )}
                      {n.entity_type && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={async () => {
                            if (!n.is_read) await markNotificationRead(n.id);
                            if (n.entity_type === 'issue' && n.entity_id) {
                              navigate(`${basePath}/issues/${n.entity_id}`);
                            } else if (n.entity_type === 'task' && n.entity_id) {
                              navigate(`${basePath}/tasks/${n.entity_id}`);
                            } else if (n.entity_type === 'announcement') {
                              navigate(`${basePath}/announcements`);
                            } else if (n.entity_type === 'initiative' && n.entity_id) {
                              navigate(`${basePath}/initiatives/${n.entity_id}`);
                            }
                          }}
                        >
                          Open Record
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </Card>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
