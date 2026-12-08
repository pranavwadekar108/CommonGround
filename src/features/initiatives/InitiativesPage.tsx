import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Calendar, Plus, Users } from 'lucide-react';
import { useWorkspace } from '../organizations/WorkspaceContext';
import { canManageInitiatives } from '../../lib/permissions';
import { calculateInitiativeProgress } from '../../lib/domain';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorBanner, LoadingSkeleton } from '../../components/ui/States';
import { InitiativeStatusLabel } from '../../components/ui/StatusIndicator';

const initSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters'),
    description: z.string().trim().min(5, 'Description must be at least 5 characters'),
    category: z.string().trim().min(2, 'Category must be at least 2 characters'),
    coordinatorId: z.string().optional(),
    startDate: z.string().optional(),
    targetDate: z.string().optional(),
    allowSelfJoin: z.boolean(),
    maxParticipants: z.string().optional(),
  })
  .refine((v) => !v.startDate || !v.targetDate || v.targetDate >= v.startDate, {
    message: 'Target date must be on or after start date',
    path: ['targetDate'],
  });

export const InitiativesPage: React.FC = () => {
  const {
    organization,
    role,
    currentUser,
    initiatives,
    initiativeMembers,
    tasks,
    members,
    basePath,
    isLoading,
    error,
    refetchAll,
    createInitiative,
    toggleInitiativeJoin,
  } = useWorkspace();

  const [modalOpen, setModalOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const activeMembers = useMemo(
    () => members.filter((m) => m.status === 'active'),
    [members]
  );
  const canManage = canManageInitiatives(role) && organization.status === 'active';

  const form = useForm<z.infer<typeof initSchema>>({
    resolver: zodResolver(initSchema),
    defaultValues: { category: 'Community', allowSelfJoin: true, coordinatorId: '' },
  });

  const onSubmit = async (values: z.infer<typeof initSchema>) => {
    setActionError(null);
    try {
      const parsedMax = values.maxParticipants ? Number(values.maxParticipants) : null;
      await createInitiative({
        title: values.title,
        description: values.description,
        category: values.category,
        coordinatorId: values.coordinatorId || null,
        startDate: values.startDate || null,
        targetDate: values.targetDate || null,
        allowSelfJoin: values.allowSelfJoin,
        maxParticipants: parsedMax && parsedMax > 0 ? parsedMax : null,
      });
      form.reset({ category: 'Community', allowSelfJoin: true, coordinatorId: '' });
      setModalOpen(false);
    } catch (err) {
      setActionError((err as Error).message);
    }
  };

  const handleToggleJoin = async (initiativeId: string, join: boolean) => {
    setActionError(null);
    try {
      await toggleInitiativeJoin(initiativeId, join);
    } catch (err) {
      setActionError((err as Error).message);
    }
  };

  if (isLoading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorBanner message={error} onRetry={refetchAll} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">Initiatives</h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Coordinate community drives, renovations, workshops, and volunteer campaigns.
          </p>
        </div>
        {canManage && (
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" />
            <span>New Initiative</span>
          </Button>
        )}
      </div>

      {actionError && <ErrorBanner message={actionError} />}

      {initiatives.length === 0 ? (
        <EmptyState
          title="No initiatives yet"
          description="Create an initiative to rally volunteers and track task-based progress."
          actionLabel={canManage ? 'Create Initiative' : undefined}
          onAction={canManage ? () => setModalOpen(true) : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {initiatives.map((init) => {
            const linkedTasks = tasks.filter((t) => t.initiative_id === init.id);
            const progress = calculateInitiativeProgress(linkedTasks);
            const participants = initiativeMembers.filter((im) => im.initiative_id === init.id);
            const isJoined = participants.some((p) => p.user_id === currentUser.id);
            const isClosed = init.status === 'completed' || init.status === 'cancelled';

            return (
              <Card key={init.id} padding="lg" className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <span>{init.category}</span>
                    <InitiativeStatusLabel status={init.status} />
                  </div>
                  <Link
                    to={`${basePath}/initiatives/${init.id}`}
                    className="mt-2 block font-display text-lg font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#2563EB] dark:hover:text-[#60A5FA]"
                  >
                    {init.title}
                  </Link>
                  <p className="mt-1.5 text-sm text-[#64748B] dark:text-[#94A3B8] line-clamp-2">{init.description}</p>

                  {/* Progress calculated strictly from eligible tasks */}
                  <div className="mt-4 pt-4 border-t border-[#E2E8F0] dark:border-[#263449]">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-[#64748B] dark:text-[#94A3B8]">Task Completion Progress</span>
                      <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                        {progress.percentage === null
                          ? 'No tasks yet'
                          : `${progress.percentage}% (${progress.completedCount}/${progress.eligibleCount})`}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 dark:bg-[#172337] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#2563EB] dark:bg-[#3B82F6] transition-all"
                        style={{ width: `${progress.percentage ?? 0}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Users className="w-3.5 h-3.5" />
                      {participants.length}
                      {init.max_participants ? `/${init.max_participants}` : ''} participants
                    </span>
                    {init.target_date && (
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Calendar className="w-3.5 h-3.5" />
                        {init.target_date}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Link to={`${basePath}/initiatives/${init.id}`}>
                      <Button variant="secondary" size="sm">
                        Details
                      </Button>
                    </Link>
                    {!isClosed &&
                      organization.status === 'active' &&
                      (isJoined ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleJoin(init.id, false)}
                        >
                          Withdraw
                        </Button>
                      ) : (
                        init.allow_self_join && (
                          <Button
                            size="sm"
                            onClick={() => handleToggleJoin(init.id, true)}
                          >
                            Join
                          </Button>
                        )
                      ))}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Launch Community Initiative"
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="init-title" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
              Initiative Title
            </label>
            <input
              id="init-title"
              type="text"
              {...form.register('title')}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            {form.formState.errors.title && (
              <p className="mt-1 text-xs text-[#DC2626] dark:text-red-400">{form.formState.errors.title.message}</p>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="init-cat" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
                Category
              </label>
              <input
                id="init-cat"
                type="text"
                {...form.register('category')}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label htmlFor="init-coord" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
                Coordinator
              </label>
              <select
                id="init-coord"
                {...form.register('coordinatorId')}
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                <option value="">Unassigned</option>
                {activeMembers.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.profile?.full_name ?? m.user_id}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="init-start" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
                Start Date
              </label>
              <input
                id="init-start"
                type="date"
                {...form.register('startDate')}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label htmlFor="init-target" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
                Target Date
              </label>
              <input
                id="init-target"
                type="date"
                {...form.register('targetDate')}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
              {form.formState.errors.targetDate && (
                <p className="mt-1 text-xs text-[#DC2626] dark:text-red-400">
                  {form.formState.errors.targetDate.message}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="init-max" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
                Max Volunteers
              </label>
              <input
                id="init-max"
                type="number"
                min={1}
                placeholder="Optional"
                {...form.register('maxParticipants')}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="init-desc" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
              Description
            </label>
            <textarea
              id="init-desc"
              rows={3}
              {...form.register('description')}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            {form.formState.errors.description && (
              <p className="mt-1 text-xs text-[#DC2626] dark:text-red-400">
                {form.formState.errors.description.message}
              </p>
            )}
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer">
            <input type="checkbox" {...form.register('allowSelfJoin')} />
            <span>Allow members to join directly</span>
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={form.formState.isSubmitting}>
              Launch Initiative
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
