import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from './AuthContext';
import { SupabaseConfigNotice } from './SupabaseConfigNotice';
import { CommonGroundLogo } from '../../components/ui/Logo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { supabase } from '../../lib/supabase';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const forgotSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

const resetSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const AuthShell: React.FC<{
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => (
  <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1220] flex flex-col justify-center py-12 px-4 sm:px-6 transition-colors">
    <div className="max-w-md mx-auto w-full">
      <div className="mb-6 flex items-center justify-between gap-3">
        <Link to="/">
          <CommonGroundLogo size={32} />
        </Link>
        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <Link
            to="/preview/o/greenview-residency/dashboard"
            className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline"
          >
            Illustrative Preview
          </Link>
        </div>
      </div>
      <Card padding="lg">
        <h1 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">{title}</h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </Card>
    </div>
  </div>
);

function isSafeInternalRedirect(next: string | null): next is string {
  return Boolean(next && next.startsWith('/') && !next.startsWith('//'));
}

export const LoginPage: React.FC = () => {
  const { isConfigured, loading, isHydratingUser, signIn, user, memberships } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);
  const resetSuccess = searchParams.get('reset') === '1';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });

  useEffect(() => {
    if (!loading && !isHydratingUser && user) {
      const next = searchParams.get('redirect');
      if (isSafeInternalRedirect(next)) {
        navigate(next, { replace: true });
      } else if (memberships.length > 0) {
        navigate(`/app/o/${memberships[0].organization.slug}/dashboard`, { replace: true });
      } else {
        navigate('/onboarding', { replace: true });
      }
    }
  }, [loading, isHydratingUser, user, memberships, navigate, searchParams]);

  if (!isConfigured) {
    return <SupabaseConfigNotice contextLabel="Sign In" />;
  }

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    setServerError(null);
    try {
      await signIn(values.email, values.password);
    } catch (err) {
      setServerError((err as Error).message || 'Unable to sign in.');
    }
  };

  return (
    <AuthShell
      title="Sign in to CommonGround"
      subtitle="Access your community organizations, issues, and operational tasks."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {resetSuccess && (
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-xs text-[#16A34A] dark:text-emerald-400">
            Your password has been updated. Sign in with your new password.
          </div>
        )}
        {serverError && (
          <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-[#DC2626] dark:text-red-400">
            {serverError}
          </div>
        )}
        <div>
          <label htmlFor="login-email" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            {...register('email')}
            className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          {errors.email && <p className="mt-1 text-xs text-[#DC2626] dark:text-red-400">{errors.email.message}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="login-password" className="text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC]">
              Password
            </label>
            <Link to="/forgot-password" className="text-xs text-[#2563EB] dark:text-[#60A5FA] hover:underline">
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            {...register('password')}
            className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          {errors.password && <p className="mt-1 text-xs text-[#DC2626] dark:text-red-400">{errors.password.message}</p>}
        </div>

        <Button type="submit" loading={isSubmitting} className="w-full">
          Sign In
        </Button>

        <p className="text-center text-xs text-[#64748B] dark:text-[#94A3B8] pt-2">
          New to CommonGround?{' '}
          <Link to="/register" className="font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthShell>
  );
};

export const RegisterPage: React.FC = () => {
  const { isConfigured, signUp } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema) });

  if (!isConfigured) {
    return <SupabaseConfigNotice contextLabel="Registration" />;
  }

  const onSubmit = async (values: z.infer<typeof registerSchema>) => {
    setServerError(null);
    try {
      const res = await signUp(values);
      if (res.needsVerification) {
        setVerificationSent(true);
      } else {
        navigate('/onboarding', { replace: true });
      }
    } catch (err) {
      setServerError((err as Error).message || 'Registration failed.');
    }
  };

  if (verificationSent) {
    return (
      <AuthShell
        title="Verify your email address"
        subtitle="Check your inbox to complete registration."
      >
        <div className="space-y-4 text-sm text-[#64748B] dark:text-[#94A3B8]">
          <div className="flex items-start gap-2.5 text-[#16A34A] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-lg p-3">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              We sent a verification link to your email. Confirm your address, then sign in to create
              or join an organization.
            </span>
          </div>
          <Link to="/login" className="block">
            <Button variant="secondary" className="w-full">
              Return to Sign In
            </Button>
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your CommonGround account"
      subtitle="Start managing your residential society, club, neighborhood, or NGO."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-[#DC2626] dark:text-red-400">
            {serverError}
          </div>
        )}
        <div>
          <label htmlFor="reg-name" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
            Full name
          </label>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            {...register('fullName')}
            className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          {errors.fullName && <p className="mt-1 text-xs text-[#DC2626] dark:text-red-400">{errors.fullName.message}</p>}
        </div>

        <div>
          <label htmlFor="reg-email" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
            Email address
          </label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            {...register('email')}
            className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          {errors.email && <p className="mt-1 text-xs text-[#DC2626] dark:text-red-400">{errors.email.message}</p>}
        </div>

        <div>
          <label htmlFor="reg-password" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
            Password
          </label>
          <input
            id="reg-password"
            type="password"
            autoComplete="new-password"
            {...register('password')}
            className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          {errors.password && <p className="mt-1 text-xs text-[#DC2626] dark:text-red-400">{errors.password.message}</p>}
        </div>

        <Button type="submit" loading={isSubmitting} className="w-full">
          Create Account
        </Button>

        <p className="text-center text-xs text-[#64748B] dark:text-[#94A3B8] pt-2">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline">
            Sign In
          </Link>
        </p>
      </form>
    </AuthShell>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const { isConfigured, requestPasswordReset } = useAuth();
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof forgotSchema>>({ resolver: zodResolver(forgotSchema) });

  if (!isConfigured) {
    return <SupabaseConfigNotice contextLabel="Password Recovery" />;
  }

  const onSubmit = async (values: z.infer<typeof forgotSchema>) => {
    setServerError(null);
    try {
      await requestPasswordReset(values.email);
      setSent(true);
    } catch (err) {
      setServerError((err as Error).message || 'Could not send reset email.');
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your account email and we will send a recovery link."
    >
      {sent ? (
        <div className="space-y-4 text-sm text-[#64748B] dark:text-[#94A3B8]">
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-xs text-[#16A34A] dark:text-emerald-400">
            Password reset link sent. Check your inbox and follow the instructions.
          </div>
          <Link to="/login" className="block">
            <Button variant="secondary" className="w-full">
              Back to Sign In
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {serverError && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-[#DC2626] dark:text-red-400">
              {serverError}
            </div>
          )}
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
              Email address
            </label>
            <input
              id="forgot-email"
              type="email"
              {...register('email')}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            {errors.email && <p className="mt-1 text-xs text-[#DC2626] dark:text-red-400">{errors.email.message}</p>}
          </div>
          <Button type="submit" loading={isSubmitting} className="w-full">
            Send Reset Link
          </Button>
          <Link to="/login" className="block text-center text-xs text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]">
            Return to Sign In
          </Link>
        </form>
      )}
    </AuthShell>
  );
};

function readUrlAuthParams(): {
  errorDescription: string | null;
  type: string | null;
  redirect: string | null;
} {
  if (typeof window === 'undefined') {
    return { errorDescription: null, type: null, redirect: null };
  }
  const search = new URLSearchParams(window.location.search);
  const rawHash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : '';
  const hash = new URLSearchParams(rawHash);
  return {
    errorDescription:
      search.get('error_description') ||
      hash.get('error_description') ||
      search.get('error') ||
      hash.get('error'),
    type: search.get('type') || hash.get('type'),
    redirect: search.get('redirect'),
  };
}

export const ResetPasswordPage: React.FC = () => {
  const { isConfigured, loading, user, updatePassword, signOut } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const { errorDescription } = readUrlAuthParams();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema) });

  if (!isConfigured) {
    return <SupabaseConfigNotice contextLabel="Set New Password" />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1220] flex items-center justify-center text-sm text-[#64748B] dark:text-[#94A3B8]">
        Verifying recovery link...
      </div>
    );
  }

  if (errorDescription || !user) {
    return (
      <AuthShell
        title="Recovery link invalid or expired"
        subtitle="Request a fresh password reset email to continue."
      >
        <div className="space-y-4">
          <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-[#DC2626] dark:text-red-400">
            {errorDescription || 'No active password recovery session was found for this link.'}
          </div>
          <Link to="/forgot-password" className="block">
            <Button className="w-full">Request New Reset Link</Button>
          </Link>
          <Link to="/login" className="block text-center text-xs text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]">
            Return to Sign In
          </Link>
        </div>
      </AuthShell>
    );
  }

  const onSubmit = async (values: z.infer<typeof resetSchema>) => {
    setServerError(null);
    try {
      await updatePassword(values.password);
      await signOut();
      navigate('/login?reset=1', { replace: true });
    } catch (err) {
      setServerError((err as Error).message || 'Could not update password.');
    }
  };

  return (
    <AuthShell title="Choose a new password" subtitle="Enter a strong password for your account.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-[#DC2626] dark:text-red-400">
            {serverError}
          </div>
        )}
        <div>
          <label htmlFor="reset-pw" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
            New password
          </label>
          <input
            id="reset-pw"
            type="password"
            {...register('password')}
            className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          {errors.password && <p className="mt-1 text-xs text-[#DC2626] dark:text-red-400">{errors.password.message}</p>}
        </div>
        <div>
          <label htmlFor="reset-cpw" className="block text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] mb-1">
            Confirm password
          </label>
          <input
            id="reset-cpw"
            type="password"
            {...register('confirmPassword')}
            className="w-full px-3 py-2 text-sm bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#263449] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          {errors.confirmPassword && (
            <p className="mt-1 text-xs text-[#DC2626] dark:text-red-400">{errors.confirmPassword.message}</p>
          )}
        </div>
        <Button type="submit" loading={isSubmitting} className="w-full">
          Update Password
        </Button>
      </form>
    </AuthShell>
  );
};

export const AuthCallbackPage: React.FC = () => {
  const { isConfigured, loading, isHydratingUser, user, memberships } = useAuth();
  const navigate = useNavigate();
  const [callbackError, setCallbackError] = useState<string | null>(() => readUrlAuthParams().errorDescription);

  useEffect(() => {
    if (!isConfigured || !supabase || callbackError) return;
    if (loading || isHydratingUser) return;

    const { type, redirect } = readUrlAuthParams();

    if (type === 'recovery') {
      navigate('/reset-password', { replace: true });
      return;
    }

    if (user) {
      if (isSafeInternalRedirect(redirect)) {
        navigate(redirect, { replace: true });
      } else if (memberships.length > 0) {
        navigate(`/app/o/${memberships[0].organization.slug}/dashboard`, { replace: true });
      } else {
        navigate('/onboarding', { replace: true });
      }
      return;
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        setCallbackError(error.message);
        return;
      }
      if (!data.session) {
        navigate('/login', { replace: true });
      }
    });
  }, [isConfigured, loading, isHydratingUser, user, memberships, callbackError, navigate]);

  if (!isConfigured) {
    return <SupabaseConfigNotice contextLabel="Auth Callback" />;
  }

  if (callbackError) {
    return (
      <AuthShell
        title="Authentication could not be completed"
        subtitle="The verification or sign-in link returned an error."
      >
        <div className="space-y-4">
          <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-[#DC2626] dark:text-red-400">
            {callbackError}
          </div>
          <Link to="/login" className="block">
            <Button className="w-full">Back to Sign In</Button>
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1220] flex items-center justify-center text-sm text-[#64748B] dark:text-[#94A3B8]">
      Completing sign-in...
    </div>
  );
};
