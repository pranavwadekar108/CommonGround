import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useWorkspace } from '../organizations/WorkspaceContext';
import { calculateInitiativeProgress, formatRelativeDate } from '../../lib/domain';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorBanner } from '../../components/ui/States';
import { InitiativeStatusLabel, TaskStatusLabel } from '../../components/ui/StatusIndicator';
import { CommentThread } from '../comments/CommentThread';

export const InitiativeDetailPage: React.FC = () => {
  const { initiativeId = '' } = useParams<{ initiativeId: string }>();
  const {
    organization,
    currentUser,
    initiatives,
    initiativeMembers,
    tasks,
    basePath,
    toggleInitiativeJoin,
  } = useWorkspace();
  const [actionError, setActionError] = useState<string | null>(null);

  const init = initiatives.find((i) => i.id === initiativeId);
  if (!init) {
    return (
      <div className="space-y-4">
        <Link
          to={`${basePath}/initiatives`}
          className="inline-flex items-center gap-1.5 text-sm text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Initiatives</span>
        </Link>
        <ErrorBanner message="Initiative not found." />
      </div>
    );
  }

  const linkedTasks = tasks.filter((t) => t.initiative_id === init.id);
  const progress = calculateInitiativeProgress(linkedTasks);
  const participants = initiativeMembers.filter((im) => im.initiative_id === init.id);
  const isJoined = participants.some((p) => p.user_id === currentUser.id);
  const isClosed = init.status === 'completed' || init.status === 'cancelled';

  const handleToggleJoin = async (join: boolean) => {
    setActionError(null);
    try {
      await toggleInitiativeJoin(init.id, join);
    } catch (err) {
      setActionError((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            to={`${basePath}/initiatives`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Initiatives</span>
          </Link>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">{init.title}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <InitiativeStatusLabel status={init.status} />
            <span aria-hidden="true">·</span>
            <span>{init.category}</span>
            {init.coordinator && (
              <>
                <span aria-hidden="true">·</span>
                <span>Coordinator: {init.coordinator.full_name}</span>
              </>
            )}
          </div>
        </div>

        {!isClosed &&
          organization.status === 'active' &&
          (isJoined ? (
            <Button variant="secondary" onClick={() => handleToggleJoin(false)}>
              Withdraw Participation
            </Button>
          ) : (
            init.allow_self_join && (
              <Button onClick={() => handleToggleJoin(true)}>Join Initiative</Button>
            )
          ))}
      </div>

      {actionError && <ErrorBanner message={actionError} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Card padding="lg">
            <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Overview</h2>
            <p className="mt-2 text-sm text-[#0F172A] dark:text-[#E2E8F0] leading-relaxed whitespace-pre-wrap">
              {init.description}
            </p>
            <div className="mt-5 pt-4 border-t border-[#E2E8F0] dark:border-[#263449]">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-[#64748B] dark:text-[#94A3B8]">Completion Progress</span>
                <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                  {progress.percentage === null
                    ? 'No eligible tasks yet'
                    : `${progress.percentage}% (${progress.completedCount}/${progress.eligibleCount} tasks completed)`}
                </span>
              </div>
              <div className="h-2 bg-slate-100 dark:bg-[#172337] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2563EB] dark:bg-[#3B82F6]"
                  style={{ width: `${progress.percentage ?? 0}%` }}
                />
              </div>
            </div>
          </Card>

          <Card padding="none" className="overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#263449]">
              <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Related Tasks ({linkedTasks.length})
              </h2>
            </div>
            {linkedTasks.length === 0 ? (
              <p className="p-5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                No tasks have been created for this initiative yet.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#263449]">
                {linkedTasks.map((t) => (
                  <Link
                    key={t.id}
                    to={`${basePath}/tasks/${t.id}`}
                    className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-[#F8FAFC] dark:hover:bg-[#172337] transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8] mr-2">
                        {t.reference_code}
                      </span>
                      <span className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">{t.title}</span>
                    </div>
                    <TaskStatusLabel status={t.status} />
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <CommentThread entityType="initiative" entityId={init.id} />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Card padding="md" className="space-y-2.5 text-xs">
            <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">Schedule</h2>
            <div className="flex justify-between">
              <span className="text-[#64748B] dark:text-[#94A3B8]">Start Date</span>
              <span className="font-mono text-[#0F172A] dark:text-[#F8FAFC]">{init.start_date ?? 'TBD'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B] dark:text-[#94A3B8]">Target Date</span>
              <span className="font-mono text-[#0F172A] dark:text-[#F8FAFC]">{init.target_date ?? 'TBD'}</span>
            </div>
          </Card>

          <Card padding="md">
            <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] mb-3">
              Participants ({participants.length})
            </h2>
            {participants.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">No participants yet.</p>
            ) : (
              <div className="space-y-3">
                {participants.map((p) => {
                  const name = p.profile?.full_name ?? 'Member';
                  return (
                    <div key={p.id} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={name} avatarPath={p.profile?.avatar_path} size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">{name}</p>
                          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] capitalize">
                            {p.role} · Joined {formatRelativeDate(p.joined_at)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
