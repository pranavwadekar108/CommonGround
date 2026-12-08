import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useWorkspace } from '../organizations/WorkspaceContext';
import { canDeleteComment } from '../../lib/permissions';
import { formatRelativeDate } from '../../lib/domain';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import type { CommentItem } from '../../types/database';

interface CommentThreadProps {
  entityType: 'issue' | 'task' | 'initiative';
  entityId: string;
}

export const CommentThread: React.FC<CommentThreadProps> = ({ entityType, entityId }) => {
  const { currentUser, role, organization, getComments, addComment, deleteComment } =
    useWorkspace();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const list = await getComments(entityType, entityId);
      setComments(list);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await addComment({ entityType, entityId, body });
      setBody('');
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (comment: CommentItem) => {
    try {
      await deleteComment(comment.id, comment.author_id);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-5">
      <h3 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
        Discussion ({comments.length})
      </h3>

      {error && (
        <p role="alert" className="mt-2 text-xs text-[#DC2626] dark:text-red-400">
          {error}
        </p>
      )}

      <div className="mt-4 space-y-4">
        {loading ? (
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Loading comments...</p>
        ) : comments.length === 0 ? (
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            No comments yet. Share an update or ask a question below.
          </p>
        ) : (
          comments.map((comment) => {
            const authorName = comment.author?.full_name ?? 'Former Member';
            const deletable = canDeleteComment(role, currentUser.id, comment.author_id);
            return (
              <div
                key={comment.id}
                className="flex items-start gap-3 pb-4 border-b border-[#E2E8F0] dark:border-[#263449] last:border-b-0 last:pb-0"
              >
                <Avatar name={authorName} avatarPath={comment.author?.avatar_path} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{authorName}</span>
                      <span className="text-[#64748B] dark:text-[#94A3B8]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#64748B] dark:text-[#94A3B8]">
                        {formatRelativeDate(comment.created_at)}
                      </span>
                    </div>
                    {deletable && (
                      <button
                        type="button"
                        onClick={() => handleDelete(comment)}
                        aria-label={`Delete comment by ${authorName}`}
                        className="p-1 text-[#64748B] dark:text-[#94A3B8] hover:text-[#DC2626] dark:hover:text-red-400 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-[#0F172A] dark:text-[#E2E8F0] whitespace-pre-wrap">{comment.body}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {organization.status === 'active' && (
        <form onSubmit={handleSubmit} className="mt-4 pt-4 border-t border-[#E2E8F0] dark:border-[#263449] space-y-2.5">
          <label htmlFor={`comment-input-${entityId}`} className="sr-only">
            Add a comment
          </label>
          <textarea
            id={`comment-input-${entityId}`}
            rows={2}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write a comment or operational update..."
            className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          <div className="flex justify-end">
            <Button type="submit" size="sm" loading={submitting} disabled={!body.trim()}>
              Post Comment
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};
