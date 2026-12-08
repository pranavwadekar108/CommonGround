import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FolderKanban,
  GraduationCap,
  HeartHandshake,
  Home,
  Lock,
  Megaphone,
  Menu,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { CommonGroundLogo } from '../../components/ui/Logo';
import { Button } from '../../components/ui/Button';
import { ThemeToggle } from '../../components/ui/ThemeToggle';

export const LandingPage: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] flex flex-col">
      {/* Top Navigation Bar (3-zone contract) */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0D1729]/95 backdrop-blur-xs border-b border-[#E2E8F0] dark:border-[#263449]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <Link
            to="/"
            className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg"
          >
            <CommonGroundLogo size={32} />
          </Link>

          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#64748B] dark:text-[#94A3B8]"
            aria-label="Primary"
          >
            <Link
              to="/about"
              className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              About Us
            </Link>
            <a
              href="#features"
              className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#workflow"
              className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Workflow
            </a>
            <a
              href="#communities"
              className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Communities
            </a>
            <Link
              to="/preview/o/greenview-residency/dashboard"
              className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Preview
            </Link>
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            <ThemeToggle />
            <Link
              to="/login"
              className="px-3 py-2 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </Link>
            <Link to="/register">
              <Button size="md">Get Started</Button>
            </Link>
          </div>

          <div className="md:hidden flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="p-2 rounded-lg text-[#0F172A] dark:text-[#F8FAFC] hover:bg-slate-100 dark:hover:bg-[#172337]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-white dark:bg-[#111C2E] border-b border-[#E2E8F0] dark:border-[#263449] px-4 py-4 space-y-3">
            <Link
              to="/about"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]"
            >
              About Us
            </Link>
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Features
            </a>
            <a
              href="#workflow"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Workflow
            </a>
            <a
              href="#communities"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Communities
            </a>
            <Link
              to="/preview/o/greenview-residency/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Interactive Preview
            </Link>
            <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#263449] flex items-center gap-3">
              <Link to="/login" className="flex-1">
                <Button variant="secondary" className="w-full">
                  Sign In
                </Button>
              </Link>
              <Link to="/register" className="flex-1">
                <Button className="w-full">Get Started</Button>
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-white dark:bg-[#0D1729] border-b border-[#E2E8F0] dark:border-[#263449]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] tracking-tight mb-3">
                Better Communities. Together.
              </p>
              <h1
                className="font-display font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] leading-[1.1]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
              >
                Stronger Communities Start on Common Ground.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#475569] dark:text-[#94A3B8] leading-relaxed max-w-2xl">
                CommonGround gives residential societies, college clubs, neighborhoods, and NGOs
                one structured workspace to triage reported issues, assign verified tasks, publish
                announcements, and monitor operational analytics with role-based accountability.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/register">
                  <Button size="lg">
                    Get Started
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="secondary" size="lg">
                    Sign In
                  </Button>
                </Link>
                <Link
                  to="/preview/o/greenview-residency/dashboard"
                  className="px-4 py-2.5 text-sm font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap"
                >
                  Open Illustrative Preview
                </Link>
              </div>
            </div>

            {/* Illustrative Executive Workspace Preview */}
            <div className="mt-14">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8] mb-2.5">
                <span>Illustrative Product Workspace Preview — GreenView Residency</span>
                <span>Multi-tenant Role Isolation & Live Analytics</span>
              </div>
              <div className="bg-[#F5F7FA] dark:bg-[#0B1220] border border-[#E2E8F0] dark:border-[#263449] rounded-xl overflow-hidden shadow-md">
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  {/* Deep Navy Sidebar Preview */}
                  <div className="hidden lg:flex lg:col-span-3 bg-[#101D36] text-slate-200 p-4 flex-col justify-between border-r border-[#1E2E4A]">
                    <div>
                      <div className="pb-3.5 border-b border-[#1E2E4A]">
                        <CommonGroundLogo size={24} inverted />
                      </div>
                      <div className="mt-3 px-3 py-2 rounded-lg bg-[#172848] border border-[#243B64]">
                        <p className="text-xs font-semibold text-white truncate">
                          GreenView Residency
                        </p>
                        <p className="text-[11px] text-[#93C5FD]">Owner · Pune, India</p>
                      </div>
                      <div className="mt-4 space-y-1">
                        {[
                          { name: 'Dashboard', active: true },
                          { name: 'Analytics', active: false },
                          { name: 'Issues', active: false },
                          { name: 'Tasks', active: false },
                          { name: 'Announcements', active: false },
                          { name: 'Initiatives', active: false },
                          { name: 'Members', active: false },
                        ].map((item) => (
                          <div
                            key={item.name}
                            className={`px-3 py-2 rounded-lg text-xs font-medium ${
                              item.active
                                ? 'bg-[#2563EB] text-white'
                                : 'text-slate-300'
                            }`}
                          >
                            {item.name}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="pt-3 border-t border-[#1E2E4A] text-[11px] text-slate-400">
                      Workspace preview · Sample data
                    </div>
                  </div>

                  {/* Main Preview Canvas */}
                  <div className="lg:col-span-9 p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#263449]">
                      <div>
                        <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                          Command Center Overview
                        </p>
                        <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          GreenView Residency Operations
                        </p>
                      </div>
                      <Link
                        to="/preview/o/greenview-residency/analytics"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                      >
                        <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Inspect Full Analytics</span>
                      </Link>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        { label: 'Total Issues', value: '11', tone: 'text-[#0F172A] dark:text-[#F8FAFC]' },
                        { label: 'Open Backlog', value: '4', tone: 'text-[#2563EB] dark:text-[#3B82F6]' },
                        { label: 'Resolved Issues', value: '6', tone: 'text-[#16A34A] dark:text-emerald-400' },
                        { label: 'Active Members', value: '5', tone: 'text-[#0F172A] dark:text-[#F8FAFC]' },
                      ].map((kpi) => (
                        <div
                          key={kpi.label}
                          className="bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-lg p-3.5"
                        >
                          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{kpi.label}</p>
                          <p
                            className={`mt-1 font-display text-2xl font-bold tabular-nums ${kpi.tone}`}
                          >
                            {kpi.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Mini Visual Trend Strip + Operational Queue */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                      <div className="md:col-span-5 bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-lg p-4 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                            Issue Intake vs Resolution
                          </span>
                          <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                            Sep–Dec
                          </span>
                        </div>
                        <div className="mt-4 h-28 flex items-end gap-3 px-1">
                          {[
                            { m: 'Sep', created: 45, resolved: 40 },
                            { m: 'Oct', created: 70, resolved: 62 },
                            { m: 'Nov', created: 85, resolved: 75 },
                            { m: 'Dec', created: 60, resolved: 50 },
                          ].map((bar) => (
                            <div key={bar.m} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                              <div className="w-full flex items-end justify-center gap-1 h-20">
                                <div
                                  className="w-3 rounded-t bg-[#2563EB] dark:bg-[#3B82F6]"
                                  style={{ height: `${bar.created}%` }}
                                />
                                <div
                                  className="w-3 rounded-t bg-[#16A34A] dark:bg-emerald-500"
                                  style={{ height: `${bar.resolved}%` }}
                                />
                              </div>
                              <span className="text-[10px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                                {bar.m}
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-2 flex items-center gap-4 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-xs bg-[#2563EB]" />
                            Reported
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-xs bg-[#16A34A]" />
                            Resolved
                          </span>
                        </div>
                      </div>

                      <div className="md:col-span-7 bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-lg overflow-hidden">
                        <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#263449] flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                            Active Operational Queue
                          </span>
                          <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                            Assigned & Tracked
                          </span>
                        </div>
                        <div className="divide-y divide-[#E2E8F0] dark:divide-[#263449] text-xs">
                          {[
                            {
                              ref: 'ISS-001',
                              title: 'Water leakage in Block B',
                              meta: 'Plumbing & Water · Rohan Patil',
                              status: 'In Progress',
                              statusColor: 'text-[#1D4ED8] dark:text-[#60A5FA]',
                            },
                            {
                              ref: 'ISS-002',
                              title: 'Lift malfunction — Tower A Service Lift',
                              meta: 'Elevators & Electrical · Under Review',
                              status: 'Under Review',
                              statusColor: 'text-[#D97706] dark:text-amber-400',
                            },
                            {
                              ref: 'TASK-004',
                              title: 'Install compost bin signage in Wing A & B',
                              meta: 'Cleanliness Drive · Verified by Manager',
                              status: 'Completed',
                              statusColor: 'text-[#16A34A] dark:text-emerald-400',
                            },
                          ].map((row) => (
                            <div
                              key={row.ref}
                              className="px-4 py-3 flex items-center justify-between gap-4"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                                    {row.ref}
                                  </span>
                                  <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">
                                    {row.title}
                                  </span>
                                </div>
                                <p className="text-[#64748B] dark:text-[#94A3B8] mt-0.5 truncate">
                                  {row.meta}
                                </p>
                              </div>
                              <span className={`font-medium whitespace-nowrap ${row.statusColor}`}>
                                {row.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Problem & Solution */}
        <section className="py-16 lg:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
                Why CommonGround
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                Replace scattered chat threads with structured accountability.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                Community committees lose track of urgent repairs, volunteer commitments, and
                official circulars across messaging apps and disconnected spreadsheets.
              </p>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-6">
                <h3 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  The Operational Gap
                </h3>
                <ul className="mt-4 space-y-3 text-sm text-[#64748B] dark:text-[#94A3B8]">
                  <li>Important maintenance reports buried under daily chat messages.</li>
                  <li>No clear handoff between issue reporting, task execution, and review.</li>
                  <li>Shared spreadsheets lacking role boundaries or historical audit trails.</li>
                  <li>Members missing critical schedules and policy announcements.</li>
                </ul>
              </div>
              <div className="bg-[#101D36] text-white border border-[#1E2E4A] rounded-xl p-6">
                <h3 className="font-display text-base font-semibold text-[#93C5FD]">
                  The CommonGround System
                </h3>
                <ul className="mt-4 space-y-3 text-sm text-slate-200">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Sequential issue tracking (ISS-001) with verified resolution notes.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Manager-reviewed task completion workflows (TASK-001).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>PostgreSQL Row Level Security isolating every organization.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>Operational analytics, CSV reports, and immutable activity logs.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Core Product Features (Asymmetric Grid) */}
        <section
          id="features"
          className="py-16 lg:py-20 bg-white dark:bg-[#0D1729] border-y border-[#E2E8F0] dark:border-[#263449]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
                Core Capabilities
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                Built for daily community operations from intake to verification.
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="md:col-span-2 bg-[#F8FAFC] dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                    01. Issue Intake & Triage
                  </span>
                  <ClipboardCheck className="w-5 h-5 text-[#2563EB] dark:text-[#3B82F6]" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Structured Issue Reporting with Reopen Controls
                </h3>
                <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed max-w-2xl">
                  Members submit categorized issues with priority, location context, and private file
                  attachments. Managers review, assign owners, link repair tasks, and document
                  resolution notes—while original reporters can request reopening if work recurs.
                </p>
              </div>

              <div className="bg-[#F8FAFC] dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                    02. Multi-Tenant Isolation
                  </span>
                  <ShieldCheck className="w-5 h-5 text-[#2563EB] dark:text-[#3B82F6]" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Role-Enforced Workspaces
                </h3>
                <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                  Belong to multiple organizations with distinct Owner, Admin, Manager, or Member
                  roles enforced directly in PostgreSQL RLS.
                </p>
              </div>

              <div className="bg-[#F8FAFC] dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                    03. Task Kanban & Review
                  </span>
                  <FolderKanban className="w-5 h-5 text-[#2563EB] dark:text-[#3B82F6]" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Verified Execution
                </h3>
                <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                  Assign due dates, track overdue work across list and Kanban views, and require
                  manager verification before tasks close.
                </p>
              </div>

              <div className="bg-[#F8FAFC] dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                    04. Announcements
                  </span>
                  <Megaphone className="w-5 h-5 text-[#2563EB] dark:text-[#3B82F6]" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Draft, Pin & Notify
                </h3>
                <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                  Prepare drafts internally, pin critical society notices, attach PDF circulars, and
                  notify active members upon publication.
                </p>
              </div>

              <div className="bg-[#F8FAFC] dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                    05. Analytics & Initiatives
                  </span>
                  <Compass className="w-5 h-5 text-[#2563EB] dark:text-[#3B82F6]" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Data-Backed Progress
                </h3>
                <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                  Track resolution times, team workload, 18-week community activity, and initiative
                  completion computed strictly from linked tasks.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="workflow" className="py-16 lg:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
              How It Works
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              From setup to coordinated execution in three steps.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01. Create Your Workspace',
                body: 'Register an account, create your organization profile, and establish isolated workspace settings and issue categories.',
              },
              {
                step: '02. Invite Members Securely',
                body: 'Generate single-use, 7-day hashed invitation links with explicit Admin, Manager, or Member role assignments.',
              },
              {
                step: '03. Operate with Clarity',
                body: 'Triage community issues, assign tasks, publish pinned notices, and review real-time operational trends on one dashboard.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-6"
              >
                <h3 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  {item.step}
                </h3>
                <p className="mt-2.5 text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Supported Community Types */}
        <section
          id="communities"
          className="py-16 lg:py-20 bg-white dark:bg-[#0D1729] border-t border-[#E2E8F0] dark:border-[#263449]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
                Who Uses CommonGround
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                Designed for member-driven communities of every shape.
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  Icon: Building2,
                  title: 'Residential Societies',
                  desc: 'Manage block maintenance, elevator repairs, vendor tasks, and general body circulars.',
                },
                {
                  Icon: GraduationCap,
                  title: 'College Clubs',
                  desc: 'Coordinate technical festivals, lab equipment issues, workshops, and student volunteers.',
                },
                {
                  Icon: Home,
                  title: 'Neighborhood Groups',
                  desc: 'Track street lighting, sanitation schedules, park upkeep, and civic initiatives.',
                },
                {
                  Icon: HeartHandshake,
                  title: 'NGOs & Nonprofits',
                  desc: 'Align regional coordinators, field tasks, volunteer drives, and operational updates.',
                },
              ].map(({ Icon, title, desc }) => (
                <div
                  key={title}
                  className="bg-[#F8FAFC] dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-5"
                >
                  <Icon className="w-5 h-5 text-[#2563EB] dark:text-[#3B82F6]" aria-hidden="true" />
                  <h3 className="mt-3 font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Security & About CommonGround Teaser */}
        <section className="py-16 lg:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-7 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Enterprise-Grade Multi-Tenancy</span>
                </div>
                <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Strict tenant isolation with verifiable operational audit logs.
                </h2>
                <p className="mt-2.5 text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                  Every organization record is guarded by PostgreSQL Row Level Security helper
                  functions, role-gated mutations, and private storage URLs—ensuring data stays
                  scoped to active members.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3 text-xs text-[#475569] dark:text-[#94A3B8]">
                <span className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#172337] border border-[#E2E8F0] dark:border-[#263449]">
                  PostgreSQL RLS
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#172337] border border-[#E2E8F0] dark:border-[#263449]">
                  Hashed Single-Use Invites
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#172337] border border-[#E2E8F0] dark:border-[#263449]">
                  Private Signed Attachments
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#101D36] text-white border border-[#1E2E4A] rounded-xl p-7 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#60A5FA]">
                  About CommonGround
                </p>
                <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold text-white">
                  Built on clarity, shared accountability, and community trust.
                </h2>
                <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                  Read our story, mission, core values, and five-step operational philosophy
                  guiding every workspace on CommonGround.
                </p>
              </div>
              <div className="mt-6">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#93C5FD] hover:text-white transition-colors"
                >
                  <span>Read About Us</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Final Call to Action */}
        <section className="py-16 bg-[#0B1220] text-white border-t border-[#1E293B]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Ready to bring clarity to your community operations?
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-2xl">
                Create an organization workspace or explore the interactive preview with GreenView
                Residency and Innovate College Club.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link to="/register">
                <Button size="lg">Get Started</Button>
              </Link>
              <Link to="/preview/o/greenview-residency/dashboard">
                <Button variant="secondaryOnDark" size="lg">
                  Interactive Preview
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-[#0D1729] border-t border-[#E2E8F0] dark:border-[#263449] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <CommonGroundLogo size={28} showTagline />
            <p className="mt-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
              Multi-tenant Community Collaboration & Operations Platform
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <Link to="/about" className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC]">
              About Us
            </Link>
            <Link to="/login" className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC]">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC]">
              Create Account
            </Link>
            <Link
              to="/preview/o/greenview-residency/dashboard"
              className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC]"
            >
              Illustrative Preview
            </Link>
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>© {new Date().getFullYear()} CommonGround</span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
