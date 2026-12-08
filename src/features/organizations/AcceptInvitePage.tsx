import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { SupabaseConfigNotice } from '../auth/SupabaseConfigNotice';
import { acceptInvitationByToken } from '../../lib/api';
import { CommonGroundLogo } from '../../components/ui/Logo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export const AcceptInvitePage: React.FC = () => {
  const { token = '' } = useParams<{ token: string }>();
  const { isConfigured, loading, isHydratingUser, user, refreshMemberships } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isConfigured) {
    return <SupabaseConfigNotice contextLabel="Organization Invitation" />;
  }

  if (loading || isHydratingUser) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1220] flex items-center justify-center text-sm text-[#64748B] dark:text-[#94A3B8]">
        Loading invitation...
      </div>
    );
  }

  const handleAccept = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const org = await acceptInvitationByToken(token);
      await refreshMemberships();
      navigate(`/app/o/${org.slug}/dashboard`, { replace: true });
    } catch (err) {
      setError((err as Error).message || 'Could not accept invitation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1220] flex items-center justify-center p-4 transition-colors">
      <div className="max-w-md w-full">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link to="/">
            <CommonGroundLogo size={32} />
          </Link>
          <ThemeToggle />
        </div>
        <Card padding="lg">
          <h1 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Organization Invitation
          </h1>
          <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8]">
            Accept this invitation to join the community workspace. Invitations are single-use and
            require your verified account email to match the invited address.
          </p>

          {error && (
            <div role="alert" className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-[#DC2626] dark:text-red-400">
              {error}
            </div>
          )}

          <div className="mt-6">
            {user ? (
              <div className="space-y-3">
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Signed in as <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{user.email}</span>
                </p>
                <Button onClick={handleAccept} loading={submitting} className="w-full">
                  Accept Invitation
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Please sign in or register with your invited email address first.
                </p>
                <Link to={`/login?redirect=/invite/${encodeURIComponent(token)}`} className="block">
                  <Button className="w-full">Sign In to Accept</Button>
                </Link>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
