import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from '../features/auth/AuthContext';
import { SupabaseConfigNotice } from '../features/auth/SupabaseConfigNotice';
import {
  AuthCallbackPage,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
} from '../features/auth/AuthPages';
import { LandingPage } from '../features/landing/LandingPage';
import { AboutPage } from '../features/landing/AboutPage';
import { OnboardingPage } from '../features/organizations/OnboardingPage';
import { AcceptInvitePage } from '../features/organizations/AcceptInvitePage';
import {
  PreviewWorkspaceProvider,
  SupabaseWorkspaceProvider,
} from '../features/organizations/WorkspaceContext';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { IssuesListPage } from '../features/issues/IssuesListPage';
import { IssueDetailPage } from '../features/issues/IssueDetailPage';
import { TasksPage } from '../features/tasks/TasksPage';
import { TaskDetailPage } from '../features/tasks/TaskDetailPage';
import { AnnouncementsPage } from '../features/announcements/AnnouncementsPage';
import { InitiativesPage } from '../features/initiatives/InitiativesPage';
import { InitiativeDetailPage } from '../features/initiatives/InitiativeDetailPage';
import { MembersPage } from '../features/members/MembersPage';
import { NotificationsPage } from '../features/notifications/NotificationsPage';
import { ActivityPage } from '../features/activity/ActivityPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { ProfilePage } from '../features/auth/ProfilePage';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { LoadingSkeleton } from '../components/ui/States';

const AnalyticsPage = lazy(() =>
  import('../features/analytics/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);

const ProtectedOrgShell: React.FC = () => {
  const { slug = '' } = useParams<{ slug: string }>();
  const { isConfigured, loading, isHydratingUser, user, memberships } = useAuth();

  if (!isConfigured) {
    return <SupabaseConfigNotice contextLabel="Live Organization Workspace" />;
  }

  if (loading || isHydratingUser) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1220] flex items-center justify-center text-sm text-[#64748B] dark:text-[#94A3B8]">
        Loading workspace...
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/login?redirect=/app/o/${encodeURIComponent(slug)}/dashboard`} replace />;
  }

  if (memberships.length === 0) {
    return <Navigate to="/onboarding" replace />;
  }

  const hasAccess = memberships.some((m) => m.organization.slug === slug);
  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1220] flex items-center justify-center p-4">
        <Card padding="lg" className="max-w-md w-full text-center space-y-3">
          <h1 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Access Denied
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            You are not an active member of <span className="font-mono">{slug}</span>.
          </p>
          <Link to={`/app/o/${memberships[0].organization.slug}/dashboard`} className="inline-block">
            <Button>Go to Your Workspace</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <SupabaseWorkspaceProvider slug={slug}>
      <WorkspaceLayout />
    </SupabaseWorkspaceProvider>
  );
};

const PreviewOrgShell: React.FC = () => {
  const { slug = 'greenview-residency' } = useParams<{ slug: string }>();
  return (
    <PreviewWorkspaceProvider slug={slug}>
      <WorkspaceLayout />
    </PreviewWorkspaceProvider>
  );
};

const WorkspaceModuleRoutes: React.FC = () => (
  <Routes>
    <Route path="dashboard" element={<DashboardPage />} />
    <Route
      path="analytics"
      element={
        <Suspense fallback={<LoadingSkeleton rows={6} />}>
          <AnalyticsPage />
        </Suspense>
      }
    />
    <Route path="issues" element={<IssuesListPage />} />
    <Route path="issues/:issueId" element={<IssueDetailPage />} />
    <Route path="tasks" element={<TasksPage />} />
    <Route path="tasks/:taskId" element={<TaskDetailPage />} />
    <Route path="my-tasks" element={<TasksPage myTasksOnly />} />
    <Route path="announcements" element={<AnnouncementsPage />} />
    <Route path="initiatives" element={<InitiativesPage />} />
    <Route path="initiatives/:initiativeId" element={<InitiativeDetailPage />} />
    <Route path="members" element={<MembersPage />} />
    <Route path="notifications" element={<NotificationsPage />} />
    <Route path="activity" element={<ActivityPage />} />
    <Route path="settings" element={<SettingsPage />} />
    <Route path="profile" element={<ProfilePage />} />
    <Route path="*" element={<Navigate to="dashboard" replace />} />
  </Routes>
);

export const AppRouter: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/invite/:token" element={<AcceptInvitePage />} />

          {/* Live Authenticated Multi-Tenant Routes */}
          <Route path="/app/o/:slug/*" element={<ProtectedOrgShell />}>
            <Route path="*" element={<WorkspaceModuleRoutes />} />
          </Route>

          {/* Separately Labelled Illustrative Preview Routes */}
          <Route path="/preview/o/:slug/*" element={<PreviewOrgShell />}>
            <Route path="*" element={<WorkspaceModuleRoutes />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};
