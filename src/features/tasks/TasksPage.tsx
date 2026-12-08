import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Columns3, List, Plus, Search } from 'lucide-react';
import { useWorkspace } from '../organizations/WorkspaceContext';
import { canCreateTasks, canUpdateTaskStatus } from '../../lib/permissions';
import { isTaskOverdue } from '../../lib/domain';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorBanner, LoadingSkeleton } from '../../components/ui/States';
import { PriorityLabel, TaskStatusLabel } from '../../components/ui/StatusIndicator';
import type { Task, TaskStatus } from '../../types/database';

const taskSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters'),
  description: z.string().trim().optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  assignedTo: z.string().optional(),
  dueDate: z.string().optional(),
  linkType: z.enum(['none', 'issue', 'initiative']),
  linkId: z.string().optional(),
});

const KANBAN_COLUMNS: Array<{ status: TaskStatus; label: string }> = [
  { status: 'todo', label: 'To Do' },
  { status: 'in_progress', label: 'In Progress' },
  { status: 'in_review', label: 'In Review' },
  { status: 'completed', label: 'Completed' },
  { status: 'cancelled', label: 'Cancelled' },
];

export const TasksPage: React.FC<{ myTasksOnly?: boolean }> = ({ myTasksOnly = false }) => {
  const {
    organization,
    role,
    currentUser,
    tasks,
    members,
    issues,
    initiatives,
    basePath,
    analyticsReferenceDate,
    isLoading,
    error,
    refetchAll,
    createTask,
    updateTaskStatus,
  } = useWorkspace();

  const [searchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(() => searchParams.get('status') ?? 'all');
  const [overdueOnly, setOverdueOnly] = useState(() => searchParams.get('overdue') === '1');
  const [modalOpen, setModalOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const st = searchParams.get('status');
    const ov = searchParams.get('overdue');
    if (st) setStatusFilter(st);
    if (ov === '1') setOverdueOnly(true);
  }, [searchParams]);

  const form = useForm<z.infer<typeof taskSchema>>({
    resolver: zodResolver(taskSchema),
    defaultValues: { priority: 'medium', linkType: 'none', assignedTo: '' },
  });

  const linkType = form.watch('linkType');
  const activeMembers = useMemo(
    () => members.filter((m) => m.status === 'active'),
    [members]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (myTasksOnly && t.assigned_to !== currentUser.id) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (overdueOnly && !isTaskOverdue(t, analyticsReferenceDate)) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.reference_code.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, myTasksOnly, currentUser.id, statusFilter, overdueOnly, search, analyticsReferenceDate]);

  const handleTransition = async (task: Task, nextStatus: TaskStatus) => {
    setActionError(null);
    try {
      await updateTaskStatus({ taskId: task.id, newStatus: nextStatus });
    } catch (err) {
      setActionError((err as Error).message);
    }
  };

  const renderQuickAction = (task: Task) => {
    if (organization.status !== 'active') return null;

    if (task.status === 'todo') {
      const canStart = canUpdateTaskStatus(role, currentUser.id, task, 'in_progress').allowed;
      if (!canStart) return null;
      return (
        <Button size="sm" variant="secondary" onClick={() => handleTransition(task, 'in_progress')}>
          Start Work
        </Button>
      );
    }
    if (task.status === 'in_progress') {
      const canSubmit = canUpdateTaskStatus(role, currentUser.id, task, 'in_review').allowed;
      if (!canSubmit) return null;
      return (
        <Button size="sm" variant="secondary" onClick={() => handleTransition(task, 'in_review')}>
          Submit for Review
        </Button>
      );
    }
    if (task.status === 'in_review') {
      const canApprove = canUpdateTaskStatus(role, currentUser.id, task, 'completed').allowed;
      if (!canApprove) return null;
      return (
        <div className="flex items-center gap-1.5">
          <Button size="sm" onClick={() => handleTransition(task, 'completed')}>
            Approve
          </Button>
          <Button size="sm" variant="ghost" onClick={() => handleTransition(task, 'in_progress')}>
            Return
          </Button>
        </div>
      );
    }
    return null;
  };

  const onSubmit = async (values: z.infer<typeof taskSchema>) => {
    setActionError(null);
    try {
      await createTask({
        title: values.title,
        description: values.description,
        priority: values.priority,
        assignedTo: values.assignedTo || null,
        dueDate: values.dueDate || null,
        issueId: values.linkType === 'issue' ? values.linkId || null : null,
        initiativeId: values.linkType === 'initiative' ? values.linkId || null : null,
      });
      form.reset({ priority: 'medium', linkType: 'none', assignedTo: '' });
      setModalOpen(false);
    } catch (err) {
      setActionError((err as Error).message);
    }
  };

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorBanner message={error} onRetry={refetchAll} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {myTasksOnly ? 'My Tasks' : 'Tasks'}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            {myTasksOnly
              ? 'Work assigned to you across issues and community initiatives.'
              : 'Assign, execute, and verify operational work with manager approval.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="inline-flex p-1 bg-slate-100 dark:bg-[#0D1729] border border-[#E2E8F0] dark:border-[#263449] rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span>Kanban</span>
            </button>
          </div>

          {canCreateTasks(role) && organization.status === 'active' && (
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="w-4 h-4" />
              <span>New Task</span>
            </Button>
          )}
        </div>
      </div>

      {actionError && <ErrorBanner message={actionError} />}

      {/* Filters */}
      <Card padding="sm">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks by TASK code or title..."
              aria-label="Search tasks"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <select
            aria-label="Filter tasks by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC]"
          >
            <option value="all">All Statuses</option>
            {KANBAN_COLUMNS.map((c) => (
              <option key={c.status} value={c.status}>
                {c.label}
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] bg-white dark:bg-[#172337] rounded-lg cursor-pointer select-none">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => setOverdueOnly(e.target.checked)}
              className="rounded border-[#E2E8F0] dark:border-[#263449]"
            />
            <span>Overdue only</span>
          </label>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No tasks found"
          description={
            myTasksOnly
              ? 'You currently have no matching tasks assigned.'
              : 'Create a task linked to an issue or initiative to begin tracking work.'
          }
        />
      ) : viewMode === 'list' ? (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#263449] bg-[#F8FAFC] dark:bg-[#172337] text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4">Task</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Assignee</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Workflow</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#263449] text-sm">
                {filtered.map((task) => {
                  const overdue = isTaskOverdue(task, analyticsReferenceDate);
                  return (
                    <tr key={task.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#172337]">
                      <td className="py-3 px-4 font-mono text-xs text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                        <Link
                          to={`${basePath}/tasks/${task.id}`}
                          className="hover:text-[#2563EB] dark:hover:text-[#60A5FA] font-medium"
                        >
                          {task.reference_code}
                        </Link>
                      </td>
                      <td className="py-3 px-4 min-w-[220px]">
                        <Link
                          to={`${basePath}/tasks/${task.id}`}
                          className="font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#2563EB] dark:hover:text-[#60A5FA] block"
                        >
                          {task.title}
                        </Link>
                        {(task.issue || task.initiative) && (
                          <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                            {task.issue
                              ? `Issue ${task.issue.reference_code}`
                              : `Initiative: ${task.initiative?.title}`}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <PriorityLabel priority={task.priority} />
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <TaskStatusLabel status={task.status} />
                      </td>
                      <td className="py-3 px-4 text-xs text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap">
                        {task.assignee?.full_name ?? (
                          <span className="text-[#64748B] dark:text-[#94A3B8]">Unassigned</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono tabular-nums whitespace-nowrap">
                        {task.due_date ? (
                          <span
                            className={
                              overdue
                                ? 'text-[#DC2626] dark:text-red-400 font-semibold'
                                : 'text-[#64748B] dark:text-[#94A3B8]'
                            }
                          >
                            {task.due_date}
                            {overdue ? ' · Overdue' : ''}
                          </span>
                        ) : (
                          <span className="text-[#64748B] dark:text-[#94A3B8]">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {renderQuickAction(task)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 items-start">
          {KANBAN_COLUMNS.map((col) => {
            const colTasks = filtered.filter((t) => t.status === col.status);
            return (
              <div
                key={col.status}
                className="bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-3 space-y-3"
              >
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {col.label}
                  </span>
                  <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] py-4 text-center">
                      Empty
                    </p>
                  ) : (
                    colTasks.map((task) => {
                      const overdue = isTaskOverdue(task, analyticsReferenceDate);
                      return (
                        <div
                          key={task.id}
                          className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#172337] border border-[#E2E8F0] dark:border-[#263449] space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-mono text-[#64748B] dark:text-[#94A3B8]">
                              {task.reference_code}
                            </span>
                            <PriorityLabel priority={task.priority} />
                          </div>
                          <Link
                            to={`${basePath}/tasks/${task.id}`}
                            className="block text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#2563EB] dark:hover:text-[#60A5FA]"
                          >
                            {task.title}
                          </Link>
                          <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] flex items-center justify-between gap-2">
                            <span className="truncate">
                              {task.assignee?.full_name ?? 'Unassigned'}
                            </span>
                            {task.due_date && (
                              <span
                                className={`font-mono shrink-0 ${
                                  overdue ? 'text-[#DC2626] dark:text-red-400 font-semibold' : ''
                                }`}
                              >
                                {task.due_date}
                              </span>
                            )}
                          </div>
                          {renderQuickAction(task)}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New Task Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Operational Task"
        description="Only managers, admins, and owners can create and approve tasks."
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label
              htmlFor="task-title"
              className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
            >
              Task Title
            </label>
            <input
              id="task-title"
              type="text"
              {...form.register('title')}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg"
            />
            {form.formState.errors.title && (
              <p className="mt-1 text-xs text-[#DC2626] dark:text-red-400">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="task-assignee"
                className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
              >
                Assign To
              </label>
              <select
                id="task-assignee"
                {...form.register('assignedTo')}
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
                htmlFor="task-priority"
                className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
              >
                Priority
              </label>
              <select
                id="task-priority"
                {...form.register('priority')}
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC]"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="task-due"
                className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
              >
                Due Date
              </label>
              <input
                id="task-due"
                type="date"
                {...form.register('dueDate')}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="task-link-type"
                className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
              >
                Link To Record
              </label>
              <select
                id="task-link-type"
                {...form.register('linkType')}
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC]"
              >
                <option value="none">Standalone Task</option>
                <option value="issue">Reported Issue</option>
                <option value="initiative">Community Initiative</option>
              </select>
            </div>
            {linkType !== 'none' && (
              <div>
                <label
                  htmlFor="task-link-id"
                  className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
                >
                  Select {linkType === 'issue' ? 'Issue' : 'Initiative'}
                </label>
                <select
                  id="task-link-id"
                  {...form.register('linkId')}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  <option value="">Choose...</option>
                  {linkType === 'issue'
                    ? issues.map((iss) => (
                        <option key={iss.id} value={iss.id}>
                          {iss.reference_code} — {iss.title}
                        </option>
                      ))
                    : initiatives.map((init) => (
                        <option key={init.id} value={init.id}>
                          {init.title}
                        </option>
                      ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="task-desc"
              className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
            >
              Instructions / Description
            </label>
            <textarea
              id="task-desc"
              rows={3}
              {...form.register('description')}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={form.formState.isSubmitting}>
              Create Task
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
