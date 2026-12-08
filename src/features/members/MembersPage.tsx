import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Copy, MailPlus, ShieldAlert, UserMinus } from 'lucide-react';
import { useWorkspace } from '../organizations/WorkspaceContext';
import {
  canChangeMemberRole,
  canInviteRole,
  canManageSettings,
  canRemoveMember,
  canTransferOwnership,
} from '../../lib/permissions';
import { formatRelativeDate } from '../../lib/domain';
import { getAppOrigin } from '../../lib/supabase';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { ErrorBanner, LoadingSkeleton } from '../../components/ui/States';
import { RoleLabel } from '../../components/ui/StatusIndicator';
import type { OrgRole } from '../../types/database';

export const MembersPage: React.FC = () => {
  const {
    organization,
    role,
    currentUser,
    members,
    invitations,
    isLoading,
    error,
    refetchAll,
    createInvitation,
    revokeInvitation,
    changeMemberRole,
    removeMember,
    leaveOrganization,
    transferOwnership,
  } = useWorkspace();
  const navigate = useNavigate();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Exclude<OrgRole, 'owner'>>('member');
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [transferOpen, setTransferOpen] = useState(false);
  const [newOwnerId, setNewOwnerId] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const activeMembers = useMemo(
    () => members.filter((m) => m.status === 'active'),
    [members]
  );
  const canManage = canManageSettings(role) && organization.status === 'active';

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setGeneratedLink(null);
    try {
      const res = await createInvitation({ email: inviteEmail, role: inviteRole });
      setGeneratedLink(`${getAppOrigin()}/invite/${res.rawToken}`);
      setInviteEmail('');
    } catch (err) {
      setActionError((err as Error).message);
    }
  };

  const handleCopy = async () => {
    if (!generatedLink) return;
    await navigator.clipboard.writeText(generatedLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorBanner message={error} onRetry={refetchAll} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">Members</h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Organization directory, role permissions, and cryptographic 7-day invitations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {role === 'owner' && activeMembers.length > 1 && organization.status === 'active' && (
            <Button variant="secondary" size="sm" onClick={() => setTransferOpen(true)}>
              Transfer Ownership
            </Button>
          )}
          {role !== 'owner' && organization.status === 'active' && (
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                try {
                  await leaveOrganization();
                  navigate('/onboarding');
                } catch (err) {
                  setActionError((err as Error).message);
                }
              }}
            >
              Leave Organization
            </Button>
          )}
          {canManage && (
            <Button onClick={() => setInviteOpen(true)}>
              <MailPlus className="w-4 h-4" />
              <span>Invite Member</span>
            </Button>
          )}
        </div>
      </div>

      {actionError && <ErrorBanner message={actionError} />}

      {/* Member Directory */}
      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] dark:border-[#263449] bg-[#F8FAFC] dark:bg-[#172337] text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Joined</th>
                {canManage && <th className="py-3 px-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#263449] text-sm">
              {members.map((m) => {
                const name = m.profile?.full_name ?? 'Member';
                const canChange =
                  m.status === 'active' &&
                  canChangeMemberRole(role, currentUser.id, m.role, m.user_id, 'member').allowed;
                const canRemove =
                  m.status === 'active' &&
                  canRemoveMember(role, currentUser.id, m.role, m.user_id).allowed;

                return (
                  <tr key={m.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#172337]/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={name} avatarPath={m.profile?.avatar_path} size="md" />
                        <div className="min-w-0">
                          <p className="font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">
                            {name}
                            {m.user_id === currentUser.id ? ' (You)' : ''}
                          </p>
                          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                            {m.profile?.email}
                            {m.title ? ` · ${m.title}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {canChange ? (
                        <select
                          aria-label={`Change role for ${name}`}
                          value={m.role}
                          onChange={async (e) => {
                            try {
                              await changeMemberRole(
                                m.user_id,
                                e.target.value as Exclude<OrgRole, 'owner'>
                              );
                            } catch (err) {
                              setActionError((err as Error).message);
                            }
                          }}
                          className="px-2.5 py-1 text-xs border border-[#E2E8F0] dark:border-[#263449] rounded-md bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC]"
                        >
                          {role === 'owner' && <option value="admin">Admin</option>}
                          <option value="manager">Manager</option>
                          <option value="member">Member</option>
                        </select>
                      ) : (
                        <RoleLabel role={m.role} />
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <span
                        className={
                          m.status === 'active'
                            ? 'text-[#16A34A] dark:text-emerald-400 font-medium'
                            : 'text-[#64748B] dark:text-[#94A3B8]'
                        }
                      >
                        {m.status === 'active' ? 'Active' : 'Removed'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums whitespace-nowrap">
                      {formatRelativeDate(m.joined_at)}
                    </td>
                    {canManage && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {canRemove && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await removeMember(m.user_id);
                              } catch (err) {
                                setActionError((err as Error).message);
                              }
                            }}
                            aria-label={`Remove ${name}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#DC2626] dark:text-red-400 hover:underline cursor-pointer"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Pending Invitations (Owners & Admins) */}
      {canManage && (
        <Card padding="none" className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#263449]">
            <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Invitations ({invitations.length})
            </h2>
          </div>
          {invitations.length === 0 ? (
            <p className="p-5 text-xs text-[#64748B] dark:text-[#94A3B8]">No invitations created yet.</p>
          ) : (
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#263449]">
              {invitations.map((inv) => (
                <div
                  key={inv.id}
                  className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{inv.email}</span>
                    <span className="text-[#64748B] dark:text-[#94A3B8] ml-2 capitalize">
                      · {inv.role} · {inv.status} · Expires {formatRelativeDate(inv.expires_at)}
                    </span>
                  </div>
                  {inv.status === 'pending' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        setActionError(null);
                        try {
                          await revokeInvitation(inv.id);
                        } catch (err) {
                          setActionError((err as Error).message);
                        }
                      }}
                    >
                      Revoke
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Invite Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => {
          setInviteOpen(false);
          setGeneratedLink(null);
        }}
        title="Invite Organization Member"
        description="Generates a single-use cryptographic link hashed with SHA-256 and valid for 7 days."
      >
        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <label htmlFor="inv-email" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
              Recipient Email
            </label>
            <input
              id="inv-email"
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="member@community.org"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div>
            <label htmlFor="inv-role" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
              Assigned Role
            </label>
            <select
              id="inv-role"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as Exclude<OrgRole, 'owner'>)}
              className="w-full px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              {canInviteRole(role, 'admin').allowed && <option value="admin">Admin</option>}
              <option value="manager">Manager</option>
              <option value="member">Member</option>
            </select>
          </div>

          {generatedLink && (
            <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#172337] border border-[#E2E8F0] dark:border-[#263449] space-y-2">
              <p className="text-xs font-semibold text-[#16A34A] dark:text-emerald-400">
                Invitation Link Ready (single-use, copy now)
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={generatedLink}
                  aria-label="Invitation URL"
                  className="flex-1 px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-[#111C2E] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded"
                />
                <Button type="button" size="sm" variant="secondary" onClick={handleCopy}>
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </Button>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setInviteOpen(false)}>
              Close
            </Button>
            <Button type="submit">Generate Invitation Link</Button>
          </div>
        </form>
      </Modal>

      {/* Transfer Ownership Modal */}
      <Modal
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        title="Transfer Organization Ownership"
        description="Ownership transfers atomically. You will become an Admin immediately."
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setActionError(null);
            const targetActive = activeMembers.some((m) => m.user_id === newOwnerId);
            const check = canTransferOwnership(role, currentUser.id, newOwnerId, targetActive);
            if (!check.allowed) {
              setActionError(check.reason ?? 'Invalid target');
              return;
            }
            try {
              await transferOwnership(newOwnerId);
              setTransferOpen(false);
            } catch (err) {
              setActionError((err as Error).message);
            }
          }}
          className="space-y-4"
        >
          <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs text-[#D97706] dark:text-amber-300 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Every active organization retains exactly one active Owner.</span>
          </div>
          <div>
            <label htmlFor="new-owner" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
              Select New Owner
            </label>
            <select
              id="new-owner"
              required
              value={newOwnerId}
              onChange={(e) => setNewOwnerId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC]"
            >
              <option value="">Choose an active member...</option>
              {activeMembers
                .filter((m) => m.user_id !== currentUser.id)
                .map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.profile?.full_name} ({m.role})
                  </option>
                ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setTransferOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger">
              Confirm Transfer
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
