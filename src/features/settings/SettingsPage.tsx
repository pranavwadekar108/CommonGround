import React, { useEffect, useState } from 'react';
import { Archive, CheckCircle2 } from 'lucide-react';
import { useWorkspace } from '../organizations/WorkspaceContext';
import { canArchiveOrganization, canManageSettings } from '../../lib/permissions';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorBanner } from '../../components/ui/States';
import { ThemeSelector } from '../../components/ui/ThemeToggle';
import type { Priority } from '../../types/database';

export const SettingsPage: React.FC = () => {
  const { organization, role, settings, updateOrgSettings, archiveOrganization } = useWorkspace();
  const canEdit = canManageSettings(role) && organization.status === 'active';
  const canArchive = canArchiveOrganization(role) && organization.status === 'active';

  const [name, setName] = useState(organization.name);
  const [location, setLocation] = useState(organization.location ?? '');
  const [description, setDescription] = useState(organization.description ?? '');
  const [allowReporting, setAllowReporting] = useState(
    settings?.allow_member_issue_reporting ?? true
  );
  const [allowJoin, setAllowJoin] = useState(settings?.allow_member_initiative_join ?? true);
  const [defaultPriority, setDefaultPriority] = useState<Priority>(
    settings?.default_issue_priority ?? 'medium'
  );
  const [timezone, setTimezone] = useState(settings?.timezone ?? 'Asia/Kolkata');

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmArchive, setConfirmArchive] = useState(false);

  useEffect(() => {
    setName(organization.name);
    setLocation(organization.location ?? '');
    setDescription(organization.description ?? '');
    if (settings) {
      setAllowReporting(settings.allow_member_issue_reporting);
      setAllowJoin(settings.allow_member_initiative_join);
      setDefaultPriority(settings.default_issue_priority);
      setTimezone(settings.timezone);
    }
  }, [organization, settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      await updateOrgSettings({
        name: name.trim(),
        location: location.trim() || null,
        description: description.trim() || null,
        settings: {
          allow_member_issue_reporting: allowReporting,
          allow_member_initiative_join: allowJoin,
          default_issue_priority: defaultPriority,
          timezone,
        },
      });
      setSavedNotice(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Organization Settings
        </h1>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
          Manage appearance, organization profile, operational rules, and workspace lifecycle.
        </p>
      </div>

      {/* Appearance */}
      <Card padding="lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Appearance & Theme
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              Choose Light, Dark, or follow your operating system preference across CommonGround.
            </p>
          </div>
          <ThemeSelector />
        </div>
      </Card>

      {error && <ErrorBanner message={error} />}
      {savedNotice && (
        <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-xs text-[#16A34A] dark:text-emerald-400 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>Organization settings saved.</span>
        </div>
      )}

      <Card padding="lg">
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="set-name"
                className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
              >
                Organization Name
              </label>
              <input
                id="set-name"
                type="text"
                disabled={!canEdit}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg disabled:bg-slate-50 dark:disabled:bg-[#0D1729] disabled:opacity-70"
              />
            </div>
            <div>
              <label
                htmlFor="set-loc"
                className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
              >
                Location
              </label>
              <input
                id="set-loc"
                type="text"
                disabled={!canEdit}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg disabled:bg-slate-50 dark:disabled:bg-[#0D1729] disabled:opacity-70"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="set-desc"
              className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
            >
              Description
            </label>
            <textarea
              id="set-desc"
              rows={3}
              disabled={!canEdit}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg disabled:bg-slate-50 dark:disabled:bg-[#0D1729] disabled:opacity-70"
            />
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#263449] space-y-3">
            <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              Operational Policies
            </h2>
            <label className="flex items-center gap-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC]">
              <input
                type="checkbox"
                disabled={!canEdit}
                checked={allowReporting}
                onChange={(e) => setAllowReporting(e.target.checked)}
              />
              <span>Allow ordinary members to report new issues</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC]">
              <input
                type="checkbox"
                disabled={!canEdit}
                checked={allowJoin}
                onChange={(e) => setAllowJoin(e.target.checked)}
              />
              <span>Allow members to join open initiatives directly</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label
                  htmlFor="set-pri"
                  className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
                >
                  Default Issue Priority
                </label>
                <select
                  id="set-pri"
                  disabled={!canEdit}
                  value={defaultPriority}
                  onChange={(e) => setDefaultPriority(e.target.value as Priority)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] disabled:bg-slate-50 dark:disabled:bg-[#0D1729] disabled:opacity-70"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="set-tz"
                  className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1"
                >
                  Timezone
                </label>
                <input
                  id="set-tz"
                  type="text"
                  disabled={!canEdit}
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg disabled:bg-slate-50 dark:disabled:bg-[#0D1729] disabled:opacity-70"
                />
              </div>
            </div>
          </div>

          {canEdit && (
            <div className="pt-2">
              <Button type="submit" loading={saving}>
                Save Settings
              </Button>
            </div>
          )}
        </form>
      </Card>

      {canArchive && (
        <Card padding="lg" className="border-red-200 dark:border-red-900/50">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#DC2626] dark:text-red-400">
                Archive Organization
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                Archiving freezes all mutations while preserving historical issues, tasks, and
                audit logs. Only the Owner can perform this action.
              </p>
            </div>
            {confirmArchive ? (
              <div className="flex items-center gap-2 shrink-0">
                <Button variant="secondary" size="sm" onClick={() => setConfirmArchive(false)}>
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  loading={saving}
                  onClick={async () => {
                    setError(null);
                    setSaving(true);
                    try {
                      await archiveOrganization();
                      setConfirmArchive(false);
                    } catch (err) {
                      setError((err as Error).message);
                    } finally {
                      setSaving(false);
                    }
                  }}
                >
                  Confirm Archive
                </Button>
              </div>
            ) : (
              <Button variant="danger" size="sm" onClick={() => setConfirmArchive(true)}>
                <Archive className="w-3.5 h-3.5" />
                <span>Archive Workspace</span>
              </Button>
            )}
          </div>
        </Card>
      )}
    </div>
  );
};
