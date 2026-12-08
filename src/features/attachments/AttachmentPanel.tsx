import React, { useEffect, useState } from 'react';
import { ExternalLink, FileText, Paperclip, Upload } from 'lucide-react';
import { useWorkspace } from '../organizations/WorkspaceContext';
import { formatBytes, formatRelativeDate } from '../../lib/domain';
import type { AttachmentItem } from '../../types/database';

interface AttachmentPanelProps {
  entityType: 'issue' | 'task' | 'announcement';
  entityId: string;
  canUpload?: boolean;
}

export const AttachmentPanel: React.FC<AttachmentPanelProps> = ({
  entityType,
  entityId,
  canUpload = true,
}) => {
  const { organization, getAttachments, uploadAttachment } = useWorkspace();
  const [items, setItems] = useState<AttachmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const list = await getAttachments(entityType, entityId);
      setItems(list);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entityType, entityId, organization.id]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      await uploadAttachment({ entityType, entityId, file });
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Paperclip className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true" />
          <h3 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            Attachments ({items.length})
          </h3>
        </div>
        {canUpload && organization.status === 'active' && (
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#263449] bg-[#F8FAFC] dark:bg-[#172337] hover:bg-slate-100 dark:hover:bg-[#1E293B] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
            <span>{uploading ? 'Uploading...' : 'Attach File'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={handleFileChange}
              disabled={uploading}
              className="sr-only"
            />
          </label>
        )}
      </div>

      <p className="mt-1 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
        Private organization storage · Images up to 5 MB (JPEG, PNG, WebP) · PDF up to 10 MB
      </p>

      {error && (
        <p role="alert" className="mt-2 text-xs text-[#DC2626] dark:text-red-400">
          {error}
        </p>
      )}

      <div className="mt-3 space-y-2">
        {loading ? (
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Loading attachments...</p>
        ) : items.length === 0 ? (
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">No files attached.</p>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#263449] bg-[#F8FAFC] dark:bg-[#172337]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">{item.file_name}</p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {formatBytes(item.size_bytes)} · {formatRelativeDate(item.created_at)}
                  </p>
                </div>
              </div>
              {item.signed_url ? (
                <a
                  href={item.signed_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  <span>Open</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] shrink-0">Stored</span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
