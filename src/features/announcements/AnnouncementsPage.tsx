import React, { useMemo, useState } from 'react';
import { Eye, Megaphone, Pin, Plus } from 'lucide-react';
import { useWorkspace } from '../organizations/WorkspaceContext';
import { canPublishAnnouncements } from '../../lib/permissions';
import { formatRelativeDate } from '../../lib/domain';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorBanner, LoadingSkeleton } from '../../components/ui/States';
import { AnnouncementStatusLabel } from '../../components/ui/StatusIndicator';
import { AttachmentPanel } from '../attachments/AttachmentPanel';
import type { Announcement } from '../../types/database';

export const AnnouncementsPage: React.FC = () => {
  const {
    organization,
    role,
    announcements,
    isLoading,
    error,
    refetchAll,
    saveAnnouncement,
  } = useWorkspace();

  const canManage = canPublishAnnouncements(role) && organization.status === 'active';
  const [filter, setFilter] = useState<'all' | 'published' | 'draft' | 'archived'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const visibleList = useMemo(() => {
    return announcements.filter((a) => {
      if (!canPublishAnnouncements(role) && a.status !== 'published') return false;
      if (filter !== 'all' && a.status !== filter) return false;
      return true;
    });
  }, [announcements, role, filter]);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setContent('');
    setIsPinned(false);
    setPreviewMode(false);
    setModalOpen(true);
  };

  const openEdit = (ann: Announcement) => {
    setEditing(ann);
    setTitle(ann.title);
    setContent(ann.content);
    setIsPinned(ann.is_pinned);
    setPreviewMode(false);
    setModalOpen(true);
  };

  const handleSave = async (opts: { publish?: boolean; archive?: boolean }) => {
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    setActionError(null);
    try {
      await saveAnnouncement({
        announcementId: editing?.id,
        title,
        content,
        isPinned,
        publish: opts.publish,
        archive: opts.archive,
      });
      setModalOpen(false);
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (ann: Announcement, opts: { publish?: boolean; archive?: boolean }) => {
    setActionError(null);
    try {
      await saveAnnouncement({
        announcementId: ann.id,
        isPinned: ann.is_pinned,
        publish: opts.publish,
        archive: opts.archive,
      });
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
          <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">Announcements</h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Official community notices, maintenance schedules, and circulars.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {canPublishAnnouncements(role) && (
            <div className="inline-flex p-1 bg-slate-100 dark:bg-[#172337] border border-transparent dark:border-[#263449] rounded-lg">
              {(['all', 'published', 'draft', 'archived'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer transition-colors ${
                    filter === tab
                      ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          )}

          {canManage && (
            <Button onClick={openNew}>
              <Plus className="w-4 h-4" />
              <span>New Announcement</span>
            </Button>
          )}
        </div>
      </div>

      {actionError && <ErrorBanner message={actionError} />}

      {visibleList.length === 0 ? (
        <EmptyState
          title="No announcements yet"
          description="Published notices and community updates will appear here."
          actionLabel={canManage ? 'Create Announcement' : undefined}
          onAction={canManage ? openNew : undefined}
        />
      ) : (
        <div className="space-y-4">
          {visibleList.map((ann) => (
            <Card key={ann.id} padding="lg">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <AnnouncementStatusLabel status={ann.status} />
                    {ann.is_pinned && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#2563EB] dark:text-[#60A5FA] font-medium">
                          <Pin className="w-3 h-3" />
                          Pinned
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{ann.author?.full_name ?? 'Manager'}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {ann.published_at
                        ? `Published ${formatRelativeDate(ann.published_at)}`
                        : `Created ${formatRelativeDate(ann.created_at)}`}
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {ann.title}
                  </h2>
                </div>

                {canManage && (
                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="secondary" size="sm" onClick={() => openEdit(ann)}>
                      Edit
                    </Button>
                    {ann.status === 'draft' && (
                      <Button
                        size="sm"
                        onClick={() => handleQuickStatus(ann, { publish: true })}
                      >
                        Publish
                      </Button>
                    )}
                    {ann.status === 'published' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleQuickStatus(ann, { archive: true })}
                      >
                        Archive
                      </Button>
                    )}
                  </div>
                )}
              </div>

              <p className="mt-3 text-sm text-[#0F172A] dark:text-[#E2E8F0] leading-relaxed whitespace-pre-wrap">
                {ann.content}
              </p>

              <div className="mt-4">
                <AttachmentPanel
                  entityType="announcement"
                  entityId={ann.id}
                  canUpload={canManage}
                />
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Composer / Preview Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Announcement' : 'Compose Announcement'}
        description="Publishing sends a notification to every active organization member."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="inline-flex p-1 bg-slate-100 dark:bg-[#172337] border border-transparent dark:border-[#263449] rounded-lg">
              <button
                type="button"
                onClick={() => setPreviewMode(false)}
                className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                  !previewMode
                    ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode(true)}
                className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                  previewMode
                    ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
            </div>
          </div>

          {previewMode ? (
            <div className="p-5 rounded-xl border border-[#E2E8F0] dark:border-[#263449] bg-[#F8FAFC] dark:bg-[#172337] space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#2563EB] dark:text-[#60A5FA] font-medium">
                <Megaphone className="w-3.5 h-3.5" />
                <span>{isPinned ? 'Pinned Notice Preview' : 'Announcement Preview'}</span>
              </div>
              <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {title || 'Untitled Announcement'}
              </h3>
              <p className="text-sm text-[#0F172A] dark:text-[#E2E8F0] whitespace-pre-wrap">
                {content || 'No content entered yet.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label htmlFor="ann-title" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
                  Title
                </label>
                <input
                  id="ann-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
              <div>
                <label htmlFor="ann-body" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
                  Content
                </label>
                <textarea
                  id="ann-body"
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                />
                <span>Pin this announcement at the top</span>
              </label>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#263449]">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            {(!editing || editing.status === 'draft') && (
              <Button
                variant="secondary"
                loading={saving}
                disabled={!title.trim() || !content.trim()}
                onClick={() => handleSave({ publish: false })}
              >
                Save Draft
              </Button>
            )}
            <Button
              loading={saving}
              disabled={!title.trim() || !content.trim()}
              onClick={() => handleSave({ publish: true })}
            >
              Publish & Notify Members
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
