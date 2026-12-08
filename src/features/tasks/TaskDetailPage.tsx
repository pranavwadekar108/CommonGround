import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useWorkspace } from '../organizations/WorkspaceContext';
import { canUpdateTaskStatus } from '../../lib/permissions';
import { formatRelativeDate, isTaskOverdue } from '../../lib/domain';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorBanner } from '../../components/ui/States';
import { PriorityLabel, TaskStatusLabel } from '../../components/ui/StatusIndicator';
import { CommentThread } from '../comments/CommentThread';
import { AttachmentPanel } from '../attachments/AttachmentPanel';
import type { TaskStatus } from '../../types/database';

export const TaskDetailPage: React.FC = () => {
  const { taskId = '' } = useParams<{ taskId: string }>();
  const { organization, role, currentUser, tasks, basePath, analyticsReferenceDate, updateTaskStatus } =
    useWorkspace();
  const task = tasks.find((t) => t.id === taskId);

  const [reviewNotes, setReviewNotes] = useState(task?.review_notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setReviewNotes(task?.review_notes ?? '');
  }, [task?.id, task?.review_notes]);

  if (!task) {
    return (
      <div className="space-y-4">
        <Link
          to={`${basePath}/tasks`}
          className="inline-flex items-center gap-1.5 text-sm text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Tasks</span>
        </Link>
        <ErrorBanner message="Task not found in this organization." />
      </div>
    );
  }

  const overdue = isTaskOverdue(task, analyticsReferenceDate);

  const handleStatusChange = async (nextStatus: TaskStatus) => {
    setError(null);
    setSaving(true);
    try {
      await updateTaskStatus({
        taskId: task.id,
        newStatus: nextStatus,
        reviewNotes,
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const canStart = canUpdateTaskStatus(role, currentUser.id, task, 'in_progress').allowed;
  const canSubmit = canUpdateTaskStatus(role, currentUser.id, task, 'in_review').allowed;
  const canApprove = canUpdateTaskStatus(role, currentUser.id, task, 'completed').allowed;
  const canCancel = canUpdateTaskStatus(role, currentUser.id, task, 'cancelled').allowed;

  return (
    <div className="space-y-6">
      <div>
        <Link
          to={`${basePath}/tasks`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Tasks</span>
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA]">
            {task.reference_code}
          </span>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {task.title}
          </h1>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
          <TaskStatusLabel status={task.status} />
          <span aria-hidden="true">·</span>
          <PriorityLabel priority={task.priority} />
          {overdue && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#DC2626] dark:text-red-400 font-semibold">
                Overdue ({task.due_date})
              </span>
            </>
          )}
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Card padding="lg">
            <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Task Details
            </h2>
            <p className="mt-2 text-sm text-[#0F172A] dark:text-[#E2E8F0] leading-relaxed whitespace-pre-wrap">
              {task.description || 'No additional instructions provided.'}
            </p>

            {(task.issue || task.initiative) && (
              <div className="mt-4 pt-4 border-t border-[#E2E8F0] dark:border-[#263449] text-xs">
                <span className="text-[#64748B] dark:text-[#94A3B8]">Linked Record: </span>
                {task.issue ? (
                  <Link
                    to={`${basePath}/issues/${task.issue.id}`}
                    className="font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline"
                  >
                    {task.issue.reference_code} — {task.issue.title}
                  </Link>
                ) : (
                  <Link
                    to={`${basePath}/initiatives/${task.initiative!.id}`}
                    className="font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline"
                  >
                    {task.initiative!.title}
                  </Link>
                )}
              </div>
            )}

            {task.review_notes && (
              <div className="mt-4 pt-4 border-t border-[#E2E8F0] dark:border-[#263449]">
                <h3 className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Verification Notes
                </h3>
                <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
                  {task.review_notes}
                </p>
              </div>
            )}
          </Card>

          <AttachmentPanel entityType="task" entityId={task.id} />
          <CommentThread entityType="task" entityId={task.id} />
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Card padding="md" className="space-y-3 text-xs">
            <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Assignment Info
            </h2>
            <div className="flex justify-between gap-2">
              <span className="text-[#64748B] dark:text-[#94A3B8]">Assigned To</span>
              <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                {task.assignee?.full_name ?? 'Unassigned'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#64748B] dark:text-[#94A3B8]">Created By</span>
              <span className="text-[#0F172A] dark:text-[#F8FAFC]">
                {task.creator?.full_name ?? 'Manager'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#64748B] dark:text-[#94A3B8]">Due Date</span>
              <span
                className={`font-mono tabular-nums ${
                  overdue
                    ? 'text-[#DC2626] dark:text-red-400 font-semibold'
                    : 'text-[#0F172A] dark:text-[#F8FAFC]'
                }`}
              >
                {task.due_date ?? 'No deadline'}
              </span>
            </div>
            {task.completed_at && (
              <div className="flex justify-between gap-2">
                <span className="text-[#64748B] dark:text-[#94A3B8]">Completed</span>
                <span className="text-[#16A34A] dark:text-emerald-400 tabular-nums">
                  {formatRelativeDate(task.completed_at)}
                </span>
              </div>
            )}
          </Card>

          {organization.status === 'active' && (
            <Card padding="md" className="space-y-3">
              <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Workflow Actions
              </h2>
              {canApprove && (
                <div>
                  <label
                    htmlFor="task-review-notes"
                    className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
                  >
                    Review / Approval Notes
                  </label>
                  <textarea
                    id="task-review-notes"
                    rows={2}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Optional notes when approving or returning..."
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg"
                  />
                </div>
              )}

              <div className="flex flex-col gap-2">
                {task.status === 'todo' && canStart && (
                  <Button
                    size="sm"
                    loading={saving}
                    onClick={() => handleStatusChange('in_progress')}
                  >
                    Start Task
                  </Button>
                )}
                {task.status === 'in_progress' && canSubmit && (
                  <Button
                    size="sm"
                    loading={saving}
                    onClick={() => handleStatusChange('in_review')}
                  >
                    Submit for Manager Review
                  </Button>
                )}
                {task.status === 'in_review' && canApprove && (
                  <>
                    <Button
                      size="sm"
                      loading={saving}
                      onClick={() => handleStatusChange('completed')}
                    >
                      Approve & Mark Completed
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={saving}
                      onClick={() => handleStatusChange('in_progress')}
                    >
                      Return to In Progress
                    </Button>
                  </>
                )}
                {task.status !== 'completed' && task.status !== 'cancelled' && canCancel && (
                  <Button
                    size="sm"
                    variant="ghost"
                    loading={saving}
                    onClick={() => handleStatusChange('cancelled')}
                  >
                    Cancel Task
                  </Button>
                )}
                {role === 'member' && task.status === 'in_review' && (
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Submitted for verification. A manager must approve completion.
                  </p>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
