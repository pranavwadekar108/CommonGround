import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Compass,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  User,
  Users,
  X,
} from 'lucide-react';
import { useWorkspace } from '../../features/organizations/WorkspaceContext';
import { useAuth } from '../../features/auth/AuthContext';
import { CommonGroundLogo } from '../ui/Logo';
import { Avatar } from '../ui/Avatar';
import { RoleLabel } from '../ui/StatusIndicator';
import { ThemeToggle } from '../ui/ThemeToggle';
import { formatRelativeDate } from '../../lib/domain';

const SIDEBAR_COLLAPSED_KEY = 'commonground_sidebar_collapsed';

export const WorkspaceLayout: React.FC = () => {
  const {
    mode,
    organization,
    role,
    currentUser,
    memberships,
    issues,
    tasks,
    initiatives,
    notifications,
    basePath,
    previewPersonas,
    switchPreviewPersona,
    markNotificationRead,
    markAllNotificationsRead,
  } = useWorkspace();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, sidebarCollapsed ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }, [sidebarCollapsed]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const navItems = useMemo(
    () => [
      { to: `${basePath}/dashboard`, label: 'Dashboard', Icon: LayoutDashboard },
      { to: `${basePath}/analytics`, label: 'Analytics', Icon: BarChart3 },
      { to: `${basePath}/issues`, label: 'Issues', Icon: ClipboardList },
      { to: `${basePath}/tasks`, label: 'Tasks', Icon: FolderKanban },
      { to: `${basePath}/my-tasks`, label: 'My Tasks', Icon: CheckSquare },
      { to: `${basePath}/announcements`, label: 'Announcements', Icon: Megaphone },
      { to: `${basePath}/initiatives`, label: 'Initiatives', Icon: Compass },
      { to: `${basePath}/members`, label: 'Members', Icon: Users },
      { to: `${basePath}/notifications`, label: 'Notifications', Icon: Bell, badge: unreadCount },
      { to: `${basePath}/activity`, label: 'Activity', Icon: Activity },
      { to: `${basePath}/settings`, label: 'Settings', Icon: Settings },
    ],
    [basePath, unreadCount]
  );

  const breadcrumbLabel = useMemo(() => {
    const sub = location.pathname.replace(basePath, '').split('/').filter(Boolean);
    if (sub.length === 0) return 'Dashboard';
    const map: Record<string, string> = {
      dashboard: 'Dashboard',
      analytics: 'Analytics',
      issues: 'Issues',
      tasks: 'Tasks',
      'my-tasks': 'My Tasks',
      announcements: 'Announcements',
      initiatives: 'Initiatives',
      members: 'Members',
      notifications: 'Notifications',
      activity: 'Activity',
      settings: 'Settings',
      profile: 'Profile',
    };
    return map[sub[0]] ?? sub[0];
  }, [location.pathname, basePath]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ label: string; meta: string; to: string }> = [];

    for (const nav of navItems) {
      if (nav.label.toLowerCase().includes(q)) {
        results.push({ label: nav.label, meta: 'Workspace Page', to: nav.to });
      }
    }
    for (const iss of issues) {
      if (
        iss.title.toLowerCase().includes(q) ||
        iss.reference_code.toLowerCase().includes(q)
      ) {
        results.push({
          label: `${iss.reference_code} — ${iss.title}`,
          meta: 'Issue',
          to: `${basePath}/issues/${iss.id}`,
        });
      }
    }
    for (const task of tasks) {
      if (
        task.title.toLowerCase().includes(q) ||
        task.reference_code.toLowerCase().includes(q)
      ) {
        results.push({
          label: `${task.reference_code} — ${task.title}`,
          meta: 'Task',
          to: `${basePath}/tasks/${task.id}`,
        });
      }
    }
    for (const init of initiatives) {
      if (init.title.toLowerCase().includes(q)) {
        results.push({
          label: init.title,
          meta: 'Initiative',
          to: `${basePath}/initiatives/${init.id}`,
        });
      }
    }
    return results.slice(0, 8);
  }, [searchQuery, navItems, issues, tasks, initiatives, basePath]);

  const handleSwitchOrg = (targetSlug: string) => {
    setOrgMenuOpen(false);
    setMobileSidebarOpen(false);
    const prefix = mode === 'preview' ? '/preview/o' : '/app/o';
    navigate(`${prefix}/${targetSlug}/dashboard`);
  };

  const renderSidebar = (isMobileDrawer: boolean) => {
    const collapsed = !isMobileDrawer && sidebarCollapsed;

    return (
      <div className="flex flex-col h-full bg-[#101D36] dark:bg-[#0D1729] text-slate-100 border-r border-[#1E2E4A]">
        {/* Brand Header */}
        <div
          className={`h-16 flex items-center border-b border-[#1E2E4A] shrink-0 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <Link
            to="/"
            title="CommonGround Home"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-lg"
          >
            <CommonGroundLogo size={28} inverted compact={collapsed} />
          </Link>

          {!isMobileDrawer && !collapsed && (
            <button
              type="button"
              onClick={() => {
                setOrgMenuOpen(false);
                setSidebarCollapsed(true);
              }}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1A2B4C] transition-colors cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}

          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label="Close sidebar"
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1A2B4C]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Expand button when collapsed */}
        {collapsed && (
          <div className="px-2 pt-3 flex justify-center">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-[#1A2B4C] transition-colors cursor-pointer"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Organization Switcher */}
        <div className={`border-b border-[#1E2E4A] relative ${collapsed ? 'p-2' : 'p-3'}`}>
          <button
            type="button"
            onClick={() => setOrgMenuOpen((v) => !v)}
            aria-expanded={orgMenuOpen}
            aria-label="Switch organization"
            title={collapsed ? organization.name : undefined}
            className={`w-full rounded-lg border border-[#243B64] bg-[#162744] hover:bg-[#1C3154] transition-colors flex items-center cursor-pointer ${
              collapsed ? 'justify-center p-2' : 'justify-between gap-2 px-3 py-2.5 text-left'
            }`}
          >
            {collapsed ? (
              <span className="font-display text-xs font-bold text-white uppercase">
                {organization.name.slice(0, 2)}
              </span>
            ) : (
              <>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {organization.name}
                  </p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <RoleLabel role={role} onDark />
                  </div>
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              </>
            )}
          </button>

          {orgMenuOpen && (
            <div
              className={`absolute top-full mt-1 z-40 bg-[#111C2E] border border-[#263449] rounded-lg shadow-xl py-1.5 ${
                collapsed ? 'left-2 w-60' : 'left-3 right-3'
              }`}
            >
              <p className="px-3 py-1 text-[11px] font-medium text-slate-400">
                Your Organizations
              </p>
              {memberships.map((m) => (
                <button
                  key={m.organization.id}
                  type="button"
                  onClick={() => handleSwitchOrg(m.organization.slug)}
                  className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 hover:bg-[#172337] cursor-pointer ${
                    m.organization.id === organization.id
                      ? 'bg-[#2563EB]/20 text-[#93C5FD] font-semibold'
                      : 'text-slate-200'
                  }`}
                >
                  <span className="truncate">{m.organization.name}</span>
                  <span className="text-[11px] text-slate-400 capitalize shrink-0">
                    {m.role}
                  </span>
                </button>
              ))}
              {mode === 'supabase' && (
                <Link
                  to="/onboarding"
                  onClick={() => setOrgMenuOpen(false)}
                  className="mt-1 pt-1.5 border-t border-[#263449] px-3 py-2 text-xs font-medium text-[#60A5FA] flex items-center gap-1.5 hover:bg-[#172337]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create or Join Organization</span>
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <nav
          className={`flex-1 overflow-y-auto py-3 space-y-0.5 ${collapsed ? 'px-2' : 'px-3'}`}
          aria-label="Workspace"
        >
          {navItems.map(({ to, label, Icon, badge }) => (
            <NavLink
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              onClick={() => setMobileSidebarOpen(false)}
              className={({ isActive }) =>
                `relative flex items-center rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  collapsed ? 'justify-center p-2.5' : 'justify-between gap-2.5 px-3 py-2'
                } ${
                  isActive
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-[#1A2B4C]'
                }`
              }
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="truncate">{label}</span>}
              </span>
              {!collapsed && typeof badge === 'number' && badge > 0 && (
                <span className="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-white/15 text-white tabular-nums">
                  {badge}
                </span>
              )}
              {collapsed && typeof badge === 'number' && badge > 0 && (
                <span
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#60A5FA]"
                  aria-hidden="true"
                />
              )}
            </NavLink>
          ))}
        </nav>

        {/* Bottom User Summary */}
        <div className={`border-t border-[#1E2E4A] shrink-0 ${collapsed ? 'p-2' : 'p-3'}`}>
          <Link
            to={`${basePath}/profile`}
            title={collapsed ? `${currentUser.full_name} — Profile` : undefined}
            onClick={() => setMobileSidebarOpen(false)}
            className={`flex items-center rounded-lg hover:bg-[#1A2B4C] transition-colors ${
              collapsed ? 'justify-center p-1.5' : 'gap-2.5 px-2 py-1.5'
            }`}
          >
            <Avatar name={currentUser.full_name} avatarPath={currentUser.avatar_path} size="sm" />
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {currentUser.full_name}
                </p>
                <p className="text-[11px] text-slate-400 truncate">{currentUser.email}</p>
              </div>
            )}
          </Link>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderSidebar(false)}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0B1220]/70 backdrop-blur-xs"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{renderSidebar(true)}</div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Separately Labelled Illustrative Preview Notice */}
        {mode === 'preview' && (
          <div className="bg-[#0B1220] border-b border-[#1E2E4A] text-white px-4 sm:px-6 py-1.5 text-[11px] sm:text-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[#93C5FD]">Illustrative Preview</span>
              <span className="text-slate-300 hidden sm:inline">
                Sample local workspace (not connected to live Supabase production).
              </span>
              <Link to="/login" className="underline text-white hover:text-[#93C5FD]">
                Connect Supabase
              </Link>
            </div>
            {previewPersonas && switchPreviewPersona && (
              <div className="flex items-center gap-2">
                <label htmlFor="preview-persona" className="text-slate-300 whitespace-nowrap">
                  Preview Member:
                </label>
                <select
                  id="preview-persona"
                  value={currentUser.id}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    switchPreviewPersona(nextId);
                    const targetOrgs =
                      nextId === '11111111-1111-4111-8111-111111111106' ||
                      nextId === '11111111-1111-4111-8111-111111111107'
                        ? 'innovate-college-club'
                        : nextId === '11111111-1111-4111-8111-111111111101' ||
                          nextId === '11111111-1111-4111-8111-111111111102' ||
                          nextId === '11111111-1111-4111-8111-111111111103'
                        ? 'greenview-residency'
                        : organization.slug;
                    if (targetOrgs !== organization.slug) {
                      navigate(`/preview/o/${targetOrgs}/dashboard`);
                    }
                  }}
                  className="bg-[#172337] text-white border border-[#263449] rounded px-2 py-1 text-xs"
                >
                  {previewPersonas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#111C2E]/95 backdrop-blur-xs border-b border-[#E2E8F0] dark:border-[#263449] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#172337]"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
              <span className="hidden sm:inline text-[#64748B] dark:text-[#94A3B8] truncate max-w-[180px]">
                {organization.name}
              </span>
              <ChevronRight
                className="hidden sm:inline w-4 h-4 text-[#CBD5E1] dark:text-[#475569] shrink-0"
                aria-hidden="true"
              />
              <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                {breadcrumbLabel}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Quick-Navigation Search */}
            <div className="relative hidden md:block w-60 lg:w-72">
              <Search
                className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Quick search issues, tasks..."
                aria-label="Quick navigation search"
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#F8FAFC] dark:bg-[#172337] border border-[#E2E8F0] dark:border-[#263449] text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] rounded-lg focus:outline-none focus:bg-white dark:focus:bg-[#1E293B] focus:ring-2 focus:ring-[#2563EB]"
              />
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-lg shadow-lg py-1.5 z-40">
                  {searchResults.map((item) => (
                    <button
                      key={`${item.to}-${item.label}`}
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        navigate(item.to);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-[#F8FAFC] dark:hover:bg-[#172337] flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        {item.label}
                      </span>
                      <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] shrink-0">
                        {item.meta}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <ThemeToggle />

            {/* Notification Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileMenuOpen(false);
                }}
                aria-label={`Notifications (${unreadCount} unread)`}
                aria-expanded={notifOpen}
                className="relative p-2 rounded-lg border border-[#E2E8F0] dark:border-[#263449] bg-white dark:bg-[#172337] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-md bg-[#2563EB] text-white text-[10px] font-mono font-semibold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl shadow-lg z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#263449] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllNotificationsRead()}
                        className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-[#263449]">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-[#64748B] dark:text-[#94A3B8] text-center">
                        No notifications in this workspace.
                      </p>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={async () => {
                            if (!n.is_read) await markNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.entity_type === 'issue' && n.entity_id) {
                              navigate(`${basePath}/issues/${n.entity_id}`);
                            } else if (n.entity_type === 'task' && n.entity_id) {
                              navigate(`${basePath}/tasks/${n.entity_id}`);
                            } else if (n.entity_type === 'announcement') {
                              navigate(`${basePath}/announcements`);
                            } else if (n.entity_type === 'initiative' && n.entity_id) {
                              navigate(`${basePath}/initiatives/${n.entity_id}`);
                            }
                          }}
                          className={`w-full px-4 py-3 text-left hover:bg-[#F8FAFC] dark:hover:bg-[#172337] transition-colors cursor-pointer ${
                            !n.is_read ? 'bg-[#2563EB]/[0.04] dark:bg-[#3B82F6]/[0.08]' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                              {n.title}
                            </span>
                            <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8] shrink-0">
                              {formatRelativeDate(n.created_at)}
                            </span>
                          </div>
                          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 line-clamp-2">
                            {n.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                  <Link
                    to={`${basePath}/notifications`}
                    onClick={() => setNotifOpen(false)}
                    className="block px-4 py-2.5 text-center text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] bg-[#F8FAFC] dark:bg-[#172337] border-t border-[#E2E8F0] dark:border-[#263449] hover:underline"
                  >
                    View all notifications
                  </Link>
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                aria-label="Open profile menu"
                aria-expanded={profileMenuOpen}
                className="flex items-center gap-2 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-[#172337] transition-colors cursor-pointer"
              >
                <Avatar name={currentUser.full_name} avatarPath={currentUser.avatar_path} size="sm" />
                <ChevronDown
                  className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8]"
                  aria-hidden="true"
                />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl shadow-lg py-1.5 z-40">
                  <div className="px-3 py-2 border-b border-[#E2E8F0] dark:border-[#263449]">
                    <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                      {currentUser.full_name}
                    </p>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                      {currentUser.email}
                    </p>
                  </div>
                  <Link
                    to={`${basePath}/profile`}
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-[#172337]"
                  >
                    <User className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8]" />
                    <span>Profile Settings</span>
                  </Link>
                  {mode === 'supabase' ? (
                    <button
                      type="button"
                      onClick={async () => {
                        setProfileMenuOpen(false);
                        await signOut();
                        navigate('/login');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#DC2626] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  ) : (
                    <Link
                      to="/"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-[#172337]"
                    >
                      <LogOut className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8]" />
                      <span>Exit Preview</span>
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Archived Organization Banner */}
        {organization.status === 'archived' && (
          <div className="bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-900/50 px-6 py-2.5 text-xs text-[#D97706] dark:text-amber-300 font-medium">
            This organization is archived and read-only.
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
