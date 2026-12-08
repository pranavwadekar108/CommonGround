import React, { useEffect, useState } from 'react';
import { CheckCircle2, Upload } from 'lucide-react';
import { useWorkspace } from '../organizations/WorkspaceContext';
import { useAuth } from '../auth/AuthContext';
import { updateUserProfile, uploadPrivateProfileOrOrgAsset } from '../../lib/api';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export const ProfilePage: React.FC = () => {
  const { mode, currentUser } = useWorkspace();
  const { refreshProfile } = useAuth();

  const [fullName, setFullName] = useState(currentUser.full_name);
  const [phone, setPhone] = useState(currentUser.phone ?? '');
  const [bio, setBio] = useState(currentUser.bio ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFullName(currentUser.full_name);
    setPhone(currentUser.phone ?? '');
    setBio(currentUser.bio ?? '');
  }, [currentUser.id, currentUser.full_name, currentUser.phone, currentUser.bio]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (mode === 'preview') {
      setSaved(true);
      return;
    }
    setSaving(true);
    try {
      await updateUserProfile(currentUser.id, {
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        bio: bio.trim() || null,
      });
      await refreshProfile();
      setSaved(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    if (mode === 'preview') {
      setError('Avatar upload writes to private Supabase Storage and requires live Supabase configuration.');
      return;
    }
    try {
      const path = await uploadPrivateProfileOrOrgAsset('avatar', currentUser.id, file);
      await updateUserProfile(currentUser.id, { avatar_path: path });
      await refreshProfile();
      setSaved(true);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">Your Profile</h1>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-0.5">
          Manage your personal contact information and private avatar.
        </p>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-[#DC2626] dark:text-red-400">
          {error}
        </div>
      )}
      {saved && (
        <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-xs text-[#16A34A] dark:text-emerald-400 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>Profile updated.</span>
        </div>
      )}

      <Card padding="lg">
        <div className="flex items-center gap-4 pb-5 mb-5 border-b border-[#E2E8F0] dark:border-[#263449]">
          <Avatar name={currentUser.full_name} avatarPath={currentUser.avatar_path} size="lg" />
          <div>
            <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{currentUser.full_name}</p>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-2">{currentUser.email}</p>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#263449] bg-[#F8FAFC] dark:bg-[#172337] hover:bg-slate-100 dark:hover:bg-[#1E293B] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" />
              <span>Upload Avatar (max 2 MB)</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
              Phone Number
            </label>
            <input
              id="prof-phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div>
            <label htmlFor="prof-bio" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
              Bio / Community Role Note
            </label>
            <textarea
              id="prof-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <Button type="submit" loading={saving}>
            Save Profile
          </Button>
        </form>
      </Card>
    </div>
  );
};
