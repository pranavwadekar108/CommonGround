import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, KeyRound } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { SupabaseConfigNotice } from '../auth/SupabaseConfigNotice';
import { acceptInvitationByToken, createOrganizationRpc } from '../../lib/api';
import { slugifyOrganizationName } from '../../lib/domain';
import { CommonGroundLogo } from '../../components/ui/Logo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

const createOrgSchema = z.object({
  name: z.string().trim().min(2, 'Organization name must be at least 2 characters'),
  slug: z
    .string()
    .trim()
    .min(2)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only'),
  community_type: z.enum([
    'residential_society',
    'college_club',
    'neighborhood',
    'ngo',
    'community_org',
  ]),
  location: z.string().trim().optional(),
  description: z.string().trim().optional(),
});

const joinSchema = z.object({
  token: z.string().trim().min(16, 'Enter a valid invitation token'),
});

export const OnboardingPage: React.FC = () => {
  const { isConfigured, loading, isHydratingUser, user, memberships, refreshMemberships, signOut } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [serverError, setServerError] = useState<string | null>(null);

  const createForm = useForm<z.infer<typeof createOrgSchema>>({
    resolver: zodResolver(createOrgSchema),
    defaultValues: { community_type: 'residential_society' },
  });

  const joinForm = useForm<z.infer<typeof joinSchema>>({
    resolver: zodResolver(joinSchema),
  });

  if (!isConfigured) {
    return <SupabaseConfigNotice contextLabel="Organization Onboarding" />;
  }

  if (loading || isHydratingUser) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1220] flex items-center justify-center text-sm text-[#64748B] dark:text-[#94A3B8]">
        Loading account...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1220] flex items-center justify-center p-4">
        <Card padding="lg" className="max-w-md w-full text-center">
          <h1 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">Sign in required</h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
            Sign in to create or join an organization.
          </p>
          <div className="mt-4">
            <Link to="/login">
              <Button>Go to Sign In</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const handleCreateOrg = async (values: z.infer<typeof createOrgSchema>) => {
    setServerError(null);
    try {
      const org = await createOrganizationRpc(values);
      await refreshMemberships();
      navigate(`/app/o/${org.slug}/dashboard`, { replace: true });
    } catch (err) {
      setServerError((err as Error).message || 'Could not create organization.');
    }
  };

  const handleJoinOrg = async (values: z.infer<typeof joinSchema>) => {
    setServerError(null);
    try {
      const org = await acceptInvitationByToken(values.token);
      await refreshMemberships();
      navigate(`/app/o/${org.slug}/dashboard`, { replace: true });
    } catch (err) {
      setServerError((err as Error).message || 'Could not accept invitation.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1220] py-10 px-4 sm:px-6 transition-colors">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <CommonGroundLogo size={32} />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            {memberships.length > 0 && (
              <Link to={`/app/o/${memberships[0].organization.slug}/dashboard`}>
                <Button variant="secondary" size="sm">
                  Back to Workspace
                </Button>
              </Link>
            )}
            <Button variant="ghost" size="sm" onClick={() => signOut()}>
              Sign Out
            </Button>
          </div>
        </div>

        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Set up your CommonGround workspace
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            Create a new organization as Owner or accept an invitation from an existing community.
          </p>
        </div>

        <div className="inline-flex p-1 bg-slate-100 dark:bg-[#172337] border border-transparent dark:border-[#263449] rounded-lg mb-5">
          <button
            type="button"
            onClick={() => {
              setTab('create');
              setServerError(null);
            }}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              tab === 'create'
                ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
            }`}
          >
            Create Organization
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('join');
              setServerError(null);
            }}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              tab === 'join'
                ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
            }`}
          >
            Join via Invitation
          </button>
        </div>

        <Card padding="lg">
          {serverError && (
            <div role="alert" className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-[#DC2626] dark:text-red-400">
              {serverError}
            </div>
          )}

          {tab === 'create' ? (
            <form onSubmit={createForm.handleSubmit(handleCreateOrg)} className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                <Building2 className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" />
                <span>New Organization Details</span>
              </div>

              <div>
                <label htmlFor="org-name" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
                  Organization Name
                </label>
                <input
                  id="org-name"
                  type="text"
                  placeholder="e.g. GreenView Residency"
                  {...createForm.register('name', {
                    onChange: (e) => {
                      createForm.setValue('slug', slugifyOrganizationName(e.target.value), {
                        shouldValidate: true,
                      });
                    },
                  })}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
                {createForm.formState.errors.name && (
                  <p className="mt-1 text-xs text-[#DC2626] dark:text-red-400">
                    {createForm.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="org-slug" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
                    Workspace URL Slug
                  </label>
                  <input
                    id="org-slug"
                    type="text"
                    placeholder="greenview-residency"
                    {...createForm.register('slug')}
                    className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                  {createForm.formState.errors.slug && (
                    <p className="mt-1 text-xs text-[#DC2626] dark:text-red-400">
                      {createForm.formState.errors.slug.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="org-type" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
                    Community Type
                  </label>
                  <select
                    id="org-type"
                    {...createForm.register('community_type')}
                    className="w-full px-3 py-2 text-sm border border-[#E2E8F0] dark:border-[#263449] rounded-lg bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    <option value="residential_society">Residential Society</option>
                    <option value="college_club">College Club</option>
                    <option value="neighborhood">Neighborhood Association</option>
                    <option value="ngo">NGO / Nonprofit</option>
                    <option value="community_org">Community Organization</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="org-loc" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
                  Location (optional)
                </label>
                <input
                  id="org-loc"
                  type="text"
                  placeholder="Pune, India"
                  {...createForm.register('location')}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <div>
                <label htmlFor="org-desc" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
                  Description (optional)
                </label>
                <textarea
                  id="org-desc"
                  rows={3}
                  {...createForm.register('description')}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>

              <Button type="submit" loading={createForm.formState.isSubmitting}>
                Create Organization
              </Button>
            </form>
          ) : (
            <form onSubmit={joinForm.handleSubmit(handleJoinOrg)} className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                <KeyRound className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" />
                <span>Accept an Invitation</span>
              </div>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Invitations expire after 7 days, are single-use, and must match your verified email
                address ({user.email}).
              </p>
              <div>
                <label htmlFor="invite-token" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
                  Invitation Token
                </label>
                <input
                  id="invite-token"
                  type="text"
                  placeholder="Paste your invitation token"
                  {...joinForm.register('token')}
                  className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
                {joinForm.formState.errors.token && (
                  <p className="mt-1 text-xs text-[#DC2626] dark:text-red-400">
                    {joinForm.formState.errors.token.message}
                  </p>
                )}
              </div>
              <Button type="submit" loading={joinForm.formState.isSubmitting}>
                Accept & Join Organization
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};
