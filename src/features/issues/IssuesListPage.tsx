import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search } from 'lucide-react';
import { useWorkspace } from '../organizations/WorkspaceContext';
import { formatRelativeDate } from '../../lib/domain';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorBanner, LoadingSkeleton } from '../../components/ui/States';
import { IssueStatusLabel, PriorityLabel } from '../../components/ui/StatusIndicator';
import type { IssueStatus, Priority } from '../../types/database';

const createIssueSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters'),
  description: z.string().trim().min(5, 'Describe the issue in at least 5 characters'),
  categoryId: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  locationDetail: z.string().trim().optional(),
});

const PAGE_SIZE = 8;

export const IssuesListPage: React.FC = () => {
  const {
    organization,
    role,
    issues,
    categories,
    settings,
    basePath,
    isLoading,
    error,
    refetchAll,
    createIssue,
  } = useWorkspace();

  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(() => searchParams.get('status') ?? 'all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>(() => searchParams.get('category') ?? 'all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'priority'>('newest');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const st = searchParams.get('status');
    const cat = searchParams.get('category');
    if (st) setStatusFilter(st);
    if (cat) setCategoryFilter(cat);
  }, [searchParams]);

  const form = useForm<z.infer<typeof createIssueSchema>>({
    resolver: zodResolver(createIssueSchema),
    defaultValues: {
      priority: settings?.default_issue_priority ?? 'medium',
      categoryId: '',
    },
  });

  const canReport =
    organization.status === 'active' &&
    (role !== 'member' || (settings?.allow_member_issue_reporting ?? true));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const priWeight: Record<Priority, number> = { urgent: 4, high: 3, medium: 2, low: 1 };

    return issues
      .filter((i) => {
        if (statusFilter !== 'all' && i.status !== statusFilter) return false;
        if (priorityFilter !== 'all' && i.priority !== priorityFilter) return false;
        if (categoryFilter !== 'all' && i.category_id !== categoryFilter) return false;
        if (
          q &&
          !i.title.toLowerCase().includes(q) &&
          !i.reference_code.toLowerCase().includes(q) &&
          !(i.location_detail ?? '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'oldest') return a.created_at.localeCompare(b.created_at);
        if (sortBy === 'priority') return priWeight[b.priority] - priWeight[a.priority];
        return b.created_at.localeCompare(a.created_at);
      });
  }, [issues, search, statusFilter, priorityFilter, categoryFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const onSubmit = async (values: z.infer<typeof createIssueSchema>) => {
    setSubmitError(null);
    try {
      await createIssue({
        title: values.title,
        description: values.description,
        categoryId: values.categoryId || null,
        priority: values.priority,
        locationDetail: values.locationDetail,
      });
      form.reset({
        title: '',
        description: '',
        categoryId: '',
        priority: settings?.default_issue_priority ?? 'medium',
        locationDetail: '',
      });
      setModalOpen(false);
      setPage(1);
    } catch (err) {
      setSubmitError((err as Error).message);
    }
  };

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorBanner message={error} onRetry={refetchAll} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Issues
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Track reported community problems from intake through manager verification.
          </p>
        </div>
        {canReport && (
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Report Issue</span>
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card padding="sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search
              className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by ISS code, title, or location..."
              aria-label="Search issues"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC]"
          >
            <option value="all">All Statuses</option>
            {(['open', 'under_review', 'in_progress', 'resolved', 'rejected'] as IssueStatus[]).map(
              (st) => (
                <option key={st} value={st}>
                  {st.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                </option>
              )
            )}
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC]"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <div className="flex gap-2">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC]"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort issues"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'priority')}
              className="px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC]"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="priority">Priority</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Issues Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No matching issues"
          description="Try adjusting your search or filters, or report a new community issue."
          actionLabel={canReport ? 'Report Issue' : undefined}
          onAction={canReport ? () => setModalOpen(true) : undefined}
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#263449] bg-[#F8FAFC] dark:bg-[#172337] text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4">Issue</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Assignee</th>
                  <th className="py-3 px-4 text-right">Reported</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#263449] text-sm">
                {pageItems.map((iss) => (
                  <tr
                    key={iss.id}
                    className="hover:bg-[#F8FAFC] dark:hover:bg-[#172337] transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                      <Link
                        to={`${basePath}/issues/${iss.id}`}
                        className="hover:text-[#2563EB] dark:hover:text-[#60A5FA] font-medium"
                      >
                        {iss.reference_code}
                      </Link>
                    </td>
                    <td className="py-3 px-4 min-w-[220px]">
                      <Link
                        to={`${basePath}/issues/${iss.id}`}
                        className="font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#2563EB] dark:hover:text-[#60A5FA] block"
                      >
                        {iss.title}
                      </Link>
                      {iss.location_detail && (
                        <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                          {iss.location_detail}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                      {iss.category?.name ?? 'General'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <PriorityLabel priority={iss.priority} />
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <IssueStatusLabel status={iss.status} />
                      {iss.reopen_requested && (
                        <span className="block text-[11px] text-[#D97706] dark:text-amber-400 font-medium">
                          Reopen requested
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap">
                      {iss.assignee?.full_name ?? (
                        <span className="text-[#64748B] dark:text-[#94A3B8]">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#64748B] dark:text-[#94A3B8] text-right whitespace-nowrap tabular-nums">
                      {formatRelativeDate(iss.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-[#E2E8F0] dark:border-[#263449] flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8]">
              <span>
                Page {safePage} of {totalPages} ({filtered.length} issues)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Report Issue Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Report Community Issue"
        description="A sequential reference code (e.g. ISS-007) will be assigned automatically."
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {submitError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-xs text-[#DC2626] dark:text-red-400"
            >
              {submitError}
            </div>
          )}
          <div>
            <label
              htmlFor="issue-title"
              className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
            >
              Issue Title
            </label>
            <input
              id="issue-title"
              type="text"
              placeholder="e.g. Gate 2 intercom offline"
              {...form.register('title')}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            {form.formState.errors.title && (
              <p className="mt-1 text-xs text-[#DC2626] dark:text-red-400">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="issue-cat"
                className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
              >
                Category
              </label>
              <select
                id="issue-cat"
                {...form.register('categoryId')}
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC]"
              >
                <option value="">General Operations</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="issue-pri"
                className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
              >
                Priority
              </label>
              <select
                id="issue-pri"
                {...form.register('priority')}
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
              htmlFor="issue-loc"
              className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
            >
              Location / Area (optional)
            </label>
            <input
              id="issue-loc"
              type="text"
              placeholder="e.g. Block B, Basement Level 1"
              {...form.register('locationDetail')}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div>
            <label
              htmlFor="issue-desc"
              className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
            >
              Description
            </label>
            <textarea
              id="issue-desc"
              rows={4}
              placeholder="Provide clear details so a manager can review and assign responsibility..."
              {...form.register('description')}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            {form.formState.errors.description && (
              <p className="mt-1 text-xs text-[#DC2626] dark:text-red-400">
                {form.formState.errors.description.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={form.formState.isSubmitting}>
              Submit Issue
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
