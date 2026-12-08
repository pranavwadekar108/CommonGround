import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, RotateCcw } from 'lucide-react';
import { useWorkspace } from '../organizations/WorkspaceContext';
import {
  canCreateTasks,
  canDecideIssueReopen,
  canManageIssues,
  canRequestIssueReopen,
} from '../../lib/permissions';
import { formatRelativeDate } from '../../lib/domain';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { ErrorBanner } from '../../components/ui/States';
import {
  IssueStatusLabel,
  PriorityLabel,
  TaskStatusLabel,
} from '../../components/ui/StatusIndicator';
import { CommentThread } from '../comments/CommentThread';
import { AttachmentPanel } from '../attachments/AttachmentPanel';
import type { IssueStatus, Priority } from '../../types/database';

export const IssueDetailPage: React.FC = () => {
  const { issueId = '' } = useParams<{ issueId: string }>();
  const {
    organization,
    role,
    currentUser,
    issues,
    tasks,
    members,
    activityLogs,
    basePath,
    transitionIssue,
    requestReopen,
    decideReopen,
    createTask,
  } = useWorkspace();

  const issue = issues.find((i) => i.id === issueId);
  const activeMembers = useMemo(
    () => members.filter((m) => m.status === 'active'),
    [members]
  );
  const relatedTasks = useMemo(
    () => tasks.filter((t) => t.issue_id === issueId),
    [tasks, issueId]
  );
  const issueHistory = useMemo(
    () => activityLogs.filter((a) => a.entity_type === 'issue' && a.entity_id === issueId),
    [activityLogs, issueId]
  );

  const [statusInput, setStatusInput] = useState<IssueStatus>(issue?.status ?? 'open');
  const [assigneeInput, setAssigneeInput] = useState<string>(issue?.assigned_to ?? '');
  const [notesInput, setNotesInput] = useState<string>(issue?.resolution_notes ?? '');
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [reopenModal, setReopenModal] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  const [taskModal, setTaskModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskPriority, setTaskPriority] = useState<Priority>('medium');
  const [taskDue, setTaskDue] = useState('');

  useEffect(() => {
    setStatusInput(issue?.status ?? 'open');
    setAssigneeInput(issue?.assigned_to ?? '');
    setNotesInput(issue?.resolution_notes ?? '');
  }, [issue?.id, issue?.status, issue?.assigned_to, issue?.resolution_notes]);

  if (!issue) {
    return (
      <div className="space-y-4">
        <Link
          to={`${basePath}/issues`}
          className="inline-flex items-center gap-1.5 text-sm text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Issues</span>
        </Link>
        <ErrorBanner message="Issue not found in this organization." />
      </div>
    );
  }

  const isManager = canManageIssues(role) && organization.status === 'active';
  const showReopenRequest =
    organization.status === 'active' && canRequestIssueReopen(currentUser.id, issue);

  const handleSaveTransition = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setActionError(null);
    try {
      await transitionIssue({
        issueId: issue.id,
        newStatus: statusInput,
        assignedTo: assigneeInput || null,
        clearAssignee: !assigneeInput,
        resolutionNotes: notesInput,
      });
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateLinkedTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setSaving(true);
    setActionError(null);
    try {
      await createTask({
        title: taskTitle,
        priority: taskPriority,
        assignedTo: taskAssignee || null,
        dueDate: taskDue || null,
        issueId: issue.id,
      });
      setTaskTitle('');
      setTaskAssignee('');
      setTaskDue('');
      setTaskModal(false);
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            to={`${basePath}/issues`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Issues</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA]">
              {issue.reference_code}
            </span>
            <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {issue.title}
            </h1>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <IssueStatusLabel status={issue.status} />
            <span aria-hidden="true">·</span>
            <PriorityLabel priority={issue.priority} />
            <span aria-hidden="true">·</span>
            <span>{issue.category?.name ?? 'General'}</span>
            {issue.location_detail && (
              <>
                <span aria-hidden="true">·</span>
                <span>{issue.location_detail}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {showReopenRequest && (
            <Button variant="secondary" size="sm" onClick={() => setReopenModal(true)}>
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Request Reopen</span>
            </Button>
          )}
          {canCreateTasks(role) && organization.status === 'active' && (
            <Button size="sm" onClick={() => setTaskModal(true)}>
              <Plus className="w-3.5 h-3.5" />
              <span>Create Linked Task</span>
            </Button>
          )}
        </div>
      </div>

      {actionError && <ErrorBanner message={actionError} />}

      {/* Reopen Request Review Banner */}
      {issue.reopen_requested && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#D97706] dark:text-amber-400">
              Reopening Requested by Reporter
            </p>
            <p className="text-sm text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
              {issue.reopen_reason}
            </p>
          </div>
          {canDecideIssueReopen(role) && organization.status === 'active' && (
            <div className="flex items-center gap-2 shrink-0">
              <Button
                size="sm"
                variant="secondary"
                loading={saving}
                onClick={async () => {
                  setActionError(null);
                  setSaving(true);
                  try {
                    await decideReopen(issue.id, false);
                  } catch (err) {
                    setActionError((err as Error).message);
                  } finally {
                    setSaving(false);
                  }
                }}
              >
                Decline
              </Button>
              <Button
                size="sm"
                loading={saving}
                onClick={async () => {
                  setActionError(null);
                  setSaving(true);
                  try {
                    await decideReopen(issue.id, true);
                  } catch (err) {
                    setActionError((err as Error).message);
                  } finally {
                    setSaving(false);
                  }
                }}
              >
                Approve Reopen
              </Button>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Card padding="lg">
            <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Description
            </h2>
            <p className="mt-2 text-sm text-[#0F172A] dark:text-[#E2E8F0] leading-relaxed whitespace-pre-wrap">
              {issue.description}
            </p>

            {issue.resolution_notes && (
              <div className="mt-5 pt-4 border-t border-[#E2E8F0] dark:border-[#263449]">
                <h3 className="text-xs font-semibold text-[#16A34A] dark:text-emerald-400">
                  Resolution Notes
                </h3>
                <p className="mt-1 text-sm text-[#0F172A] dark:text-[#E2E8F0] whitespace-pre-wrap">
                  {issue.resolution_notes}
                </p>
              </div>
            )}
          </Card>

          {/* Related Tasks */}
          <Card padding="none" className="overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#263449] flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                Related Tasks ({relatedTasks.length})
              </h2>
            </div>
            {relatedTasks.length === 0 ? (
              <p className="p-5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                No tasks linked to this issue yet.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-[#263449]">
                {relatedTasks.map((t) => (
                  <Link
                    key={t.id}
                    to={`${basePath}/tasks/${t.id}`}
                    className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-[#F8FAFC] dark:hover:bg-[#172337]"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8] mr-2">
                        {t.reference_code}
                      </span>
                      <span className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                        {t.title}
                      </span>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                        Assigned to {t.assignee?.full_name ?? 'Unassigned'}
                      </p>
                    </div>
                    <TaskStatusLabel status={t.status} />
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <AttachmentPanel entityType="issue" entityId={issue.id} />
          <CommentThread entityType="issue" entityId={issue.id} />
        </div>

        {/* Right Metadata & Workflow Controls */}
        <div className="lg:col-span-4 space-y-6">
          <Card padding="md" className="space-y-3 text-xs">
            <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Record Details
            </h2>
            <div className="flex justify-between gap-2">
              <span className="text-[#64748B] dark:text-[#94A3B8]">Reporter</span>
              <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                {issue.reporter?.full_name ?? 'Member'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#64748B] dark:text-[#94A3B8]">Assigned To</span>
              <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                {issue.assignee?.full_name ?? 'Unassigned'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#64748B] dark:text-[#94A3B8]">Reported Date</span>
              <span className="text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                {formatRelativeDate(issue.created_at)}
              </span>
            </div>
            {issue.resolved_at && (
              <div className="flex justify-between gap-2">
                <span className="text-[#64748B] dark:text-[#94A3B8]">Resolved Date</span>
                <span className="text-[#16A34A] dark:text-emerald-400 tabular-nums">
                  {formatRelativeDate(issue.resolved_at)}
                </span>
              </div>
            )}
          </Card>

          {isManager && (
            <Card padding="md">
              <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] mb-3">
                Manager Review & Assignment
              </h2>
              <form onSubmit={handleSaveTransition} className="space-y-3">
                <div>
                  <label
                    htmlFor="iss-status"
                    className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
                  >
                    Workflow Status
                  </label>
                  <select
                    id="iss-status"
                    value={statusInput}
                    onChange={(e) => setStatusInput(e.target.value as IssueStatus)}
                    className="w-full px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC]"
                  >
                    <option value="open">Open</option>
                    <option value="under_review">Under Review</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="iss-assign"
                    className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
                  >
                    Assign Responsibility
                  </label>
                  <select
                    id="iss-assign"
                    value={assigneeInput}
                    onChange={(e) => setAssigneeInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC]"
                  >
                    <option value="">Unassigned</option>
                    {activeMembers.map((m) => (
                      <option key={m.user_id} value={m.user_id}>
                        {m.profile?.full_name ?? m.user_id} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="iss-notes"
                    className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
                  >
                    Resolution / Verification Notes
                  </label>
                  <textarea
                    id="iss-notes"
                    rows={3}
                    value={notesInput}
                    onChange={(e) => setNotesInput(e.target.value)}
                    placeholder="Document verification or closure notes..."
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg"
                  />
                </div>

                <Button type="submit" loading={saving} className="w-full" size="sm">
                  Save Workflow Update
                </Button>
              </form>
            </Card>
          )}

          <Card padding="md">
            <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] mb-3">
              Activity Timeline
            </h2>
            {issueHistory.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                No recent timeline entries.
              </p>
            ) : (
              <div className="space-y-3">
                {issueHistory.map((h) => (
                  <div
                    key={h.id}
                    className="text-xs border-b border-[#E2E8F0] dark:border-[#263449] pb-2 last:border-b-0"
                  >
                    <p className="text-[#0F172A] dark:text-[#F8FAFC]">{h.summary}</p>
                    <p className="text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                      {h.actor?.full_name ?? 'System'} · {formatRelativeDate(h.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Reopen Request Modal */}
      <Modal
        open={reopenModal}
        onClose={() => setReopenModal(false)}
        title="Request Issue Reopening"
        description="Explain why this resolved or rejected issue needs further review."
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!reopenReason.trim()) return;
            setActionError(null);
            setSaving(true);
            try {
              await requestReopen(issue.id, reopenReason);
              setReopenReason('');
              setReopenModal(false);
            } catch (err) {
              setActionError((err as Error).message);
            } finally {
              setSaving(false);
            }
          }}
          className="space-y-4"
        >
          <textarea
            rows={3}
            required
            value={reopenReason}
            onChange={(e) => setReopenReason(e.target.value)}
            placeholder="Describe what recurred or remains unresolved..."
            className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReopenModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Submit Request
            </Button>
          </div>
        </form>
      </Modal>

      {/* Create Linked Task Modal */}
      <Modal
        open={taskModal}
        onClose={() => setTaskModal(false)}
        title={`Create Task for ${issue.reference_code}`}
      >
        <form onSubmit={handleCreateLinkedTask} className="space-y-4">
          <div>
            <label
              htmlFor="linked-task-title"
              className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
            >
              Task Title
            </label>
            <input
              id="linked-task-title"
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g. Dispatch technician to inspect Block B valve"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="linked-task-assignee"
                className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
              >
                Assign To
              </label>
              <select
                id="linked-task-assignee"
                value={taskAssignee}
                onChange={(e) => setTaskAssignee(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC]"
              >
                <option value="">Unassigned</option>
                {activeMembers.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.profile?.full_name ?? m.user_id}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="linked-task-priority"
                className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
              >
                Priority
              </label>
              <select
                id="linked-task-priority"
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as Priority)}
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC]"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div>
            <label
              htmlFor="linked-task-due"
              className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
            >
              Due Date
            </label>
            <input
              id="linked-task-due"
              type="date"
              value={taskDue}
              onChange={(e) => setTaskDue(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setTaskModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create Task
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
