import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getAppOrigin, isSupabaseConfigured, supabase } from '../../lib/supabase';
import { fetchUserMemberships, fetchUserProfile } from '../../lib/api';
import type { OrganizationMembershipSummary, Profile } from '../../types/database';

interface AuthContextValue {
  isConfigured: boolean;
  loading: boolean;
  isHydratingUser: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  memberships: OrganizationMembershipSummary[];
  refreshMemberships: () => Promise<OrganizationMembershipSummary[]>;
  refreshProfile: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (params: { email: string; password: string; fullName: string }) => Promise<{ needsVerification: boolean }>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [hydratedUserId, setHydratedUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [memberships, setMemberships] = useState<OrganizationMembershipSummary[]>([]);

  const loadUserContext = useCallback(async (userId: string) => {
    try {
      const [prof, mems] = await Promise.all([
        fetchUserProfile(userId),
        fetchUserMemberships(userId),
      ]);
      setProfile(prof);
      setMemberships(mems);
      setHydratedUserId(userId);
      return mems;
    } catch (err) {
      setHydratedUserId(userId);
      throw err;
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return;
        setSession(data.session);
        if (data.session?.user) {
          try {
            await loadUserContext(data.session.user.id);
          } catch (err) {
            console.error('Failed loading user context:', err);
          }
        } else {
          setProfile(null);
          setMemberships([]);
          setHydratedUserId(null);
        }
        if (mounted) setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (nextSession?.user) {
        try {
          await loadUserContext(nextSession.user.id);
        } catch (err) {
          console.error('Failed refreshing user context:', err);
        }
      } else {
        setProfile(null);
        setMemberships([]);
        setHydratedUserId(null);
      }
      if (mounted) setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadUserContext]);

  const refreshMemberships = useCallback(async () => {
    if (!session?.user) return [];
    const mems = await fetchUserMemberships(session.user.id);
    setMemberships(mems);
    return mems;
  }, [session?.user]);

  const refreshProfile = useCallback(async () => {
    if (!session?.user) return;
    const prof = await fetchUserProfile(session.user.id);
    setProfile(prof);
  }, [session?.user]);

  const signIn = async (email: string, password: string) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (data.session?.user) {
      setSession(data.session);
      try {
        await loadUserContext(data.session.user.id);
      } catch (err) {
        console.error('Failed loading user context after sign in:', err);
      }
    }
  };

  const signUp = async ({
    email,
    password,
    fullName,
  }: {
    email: string;
    password: string;
    fullName: string;
  }) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: `${getAppOrigin()}/auth/callback`,
      },
    });
    if (error) throw error;
    return { needsVerification: !data.session };
  };

  const requestPasswordReset = async (email: string) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${getAppOrigin()}/reset-password`,
    });
    if (error) throw error;
  };

  const updatePassword = async (newPassword: string) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setMemberships([]);
    setHydratedUserId(null);
  };

  const isHydratingUser = Boolean(session?.user && hydratedUserId !== session.user.id);

  return (
    <AuthContext.Provider
      value={{
        isConfigured: isSupabaseConfigured,
        loading,
        isHydratingUser,
        session,
        user: session?.user ?? null,
        profile,
        memberships,
        refreshMemberships,
        refreshProfile,
        signIn,
        signUp,
        requestPasswordReset,
        updatePassword,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
