import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  Database,
  Eye,
  FileCheck2,
  GraduationCap,
  HeartHandshake,
  Home,
  Layers,
  Lock,
  Menu,
  ShieldCheck,
  Target,
  Users,
  X,
} from 'lucide-react';
import { CommonGroundLogo } from '../../components/ui/Logo';
import { Button } from '../../components/ui/Button';
import { ThemeToggle } from '../../components/ui/ThemeToggle';

export const AboutPage: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] flex flex-col">
      {/* Top Navigation Bar */}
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
              className="text-[#1D4ED8] dark:text-[#60A5FA] font-semibold whitespace-nowrap shrink-0"
            >
              About Us
            </Link>
            <Link
              to="/#features"
              className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </Link>
            <Link
              to="/#workflow"
              className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Workflow
            </Link>
            <Link
              to="/#communities"
              className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Communities
            </Link>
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
              className="block py-2 text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA]"
            >
              About Us
            </Link>
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Platform Overview
            </Link>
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
        {/* Hero */}
        <section className="bg-[#0B1220] text-white border-b border-[#1E293B]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-8">
                <div className="mb-5">
                  <CommonGroundLogo size={40} showTagline inverted />
                </div>
                <h1
                  className="font-display font-bold tracking-tight text-white leading-[1.1]"
                  style={{ fontSize: 'clamp(2.15rem, 4vw, 3.5rem)', textWrap: 'balance' }}
                >
                  Building Better Communities, Together.
                </h1>
                <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                  CommonGround exists to give community leaders, committees, volunteers, and
                  residents one dependable digital foundation—where issues are tracked transparently,
                  responsibilities are verified, and shared initiatives turn intent into measurable
                  execution.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link to="/register">
                    <Button size="lg">
                      Start Your Workspace
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  </Link>
                  <Link to="/preview/o/greenview-residency/dashboard">
                    <Button variant="secondaryOnDark" size="lg">
                      Explore Live Preview
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-4 bg-[#111C2E] border border-[#263449] rounded-xl p-6 space-y-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#60A5FA]">
                  Platform Mandate
                </p>
                <p className="text-sm text-slate-200 leading-relaxed">
                  Designed specifically for operational community organizations—not generic chat
                  channels or unstructured spreadsheets.
                </p>
                <div className="pt-3 border-t border-[#263449] space-y-2.5 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Multi-tenant PostgreSQL Row Level Security</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Role-scoped workflows from intake to verification</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Deterministic operational analytics & audit trail</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Story, Mission & Vision */}
        <section className="py-16 lg:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
                Our Story
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                Created because everyday community work deserves real operational tools.
              </h2>
            </div>
            <div className="lg:col-span-7 space-y-4 text-sm sm:text-base text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              <p>
                Across residential housing societies, campus clubs, neighborhood associations, and
                nonprofit chapters, dedicated volunteers and coordinators spend hours reconciling
                maintenance requests, follow-up tasks, and committee announcements across chat
                apps, spreadsheets, and personal notes.
              </p>
              <p>
                Important repairs get buried under casual conversation. Handovers between outgoing
                and incoming coordinators lose institutional memory. Members rarely have a clear
                way to see whether an issue was reviewed, assigned, or verified complete.
              </p>
              <p>
                CommonGround brings those everyday workflows into a structured, transparent
                multi-tenant workspace—so every community operates with the clarity, rigor, and
                shared trust of a well-run organization.
              </p>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-7">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
                <Target className="w-4 h-4" aria-hidden="true" />
                <span>Our Mission</span>
              </div>
              <p className="mt-3 font-display text-lg sm:text-xl font-semibold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                To provide communities with structured, transparent, and collaborative tools that
                turn everyday challenges into shared progress.
              </p>
            </div>

            <div className="bg-[#101D36] text-white border border-[#1E2E4A] rounded-xl p-7">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#60A5FA]">
                <Compass className="w-4 h-4" aria-hidden="true" />
                <span>Our Vision</span>
              </div>
              <p className="mt-3 font-display text-lg sm:text-xl font-semibold text-white leading-snug">
                A world where every residential community, student organization, neighborhood group,
                and nonprofit operates with clarity, trust, and collective purpose.
              </p>
            </div>
          </div>
        </section>

        {/* Core Values */}
        <section className="py-16 lg:py-20 bg-white dark:bg-[#0D1729] border-y border-[#E2E8F0] dark:border-[#263449]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
                Core Values
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                Principles embedded in every workflow and permission boundary.
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  Icon: Layers,
                  title: 'Clarity Over Chaos',
                  body: 'Every reported issue, task, and circular receives a structured lifecycle, clear ownership, and searchable context instead of disappearing in chat feeds.',
                },
                {
                  Icon: CheckCircle2,
                  title: 'Shared Accountability',
                  body: 'Assigned tasks move through explicit In Progress and In Review stages, ensuring manager verification before work is marked complete.',
                },
                {
                  Icon: Users,
                  title: 'Built for Every Role',
                  body: 'Owners, Admins, Managers, and Members each see controls tailored to their responsibility without overwhelming everyday participants.',
                },
                {
                  Icon: Lock,
                  title: 'Privacy by Design',
                  body: 'Organization records, member directories, and attachment buckets are strictly isolated per tenant via PostgreSQL Row Level Security.',
                },
                {
                  Icon: HeartHandshake,
                  title: 'Community First',
                  body: 'Initiatives connect everyday volunteer tasks directly to community goals so members see how their effort moves things forward.',
                },
                {
                  Icon: Eye,
                  title: 'Progress Through Execution',
                  body: 'Operational dashboards measure real completion rates, resolution times, and active backlogs—never vanity metrics.',
                },
              ].map(({ Icon, title, body }) => (
                <div
                  key={title}
                  className="bg-[#F8FAFC] dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-6"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#1D4ED8]/10 dark:bg-[#3B82F6]/15 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                    {body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* What We Believe & Who We Serve */}
        <section className="py-16 lg:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
                What We Believe
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                Trust grows when everyone can see how decisions turn into action.
              </h2>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  title: 'Transparency prevents friction',
                  text: 'When residents or club members can inspect issue status and resolution notes, committees spend less time answering repeat status inquiries.',
                },
                {
                  title: 'Institutional memory matters',
                  text: 'Committee members rotate every year or term. Keeping issues, circulars, and activity logs in one organization workspace preserves continuity.',
                },
                {
                  title: 'Honest metrics guide better work',
                  text: 'Seeing overdue tasks, unresolved urgent issues, and real resolution times helps teams allocate effort where it makes the biggest difference.',
                },
                {
                  title: 'Low-friction adoption wins',
                  text: 'Clear labels, quick search, and invite links let members participate immediately without enterprise training overhead.',
                },
              ].map((belief) => (
                <div
                  key={belief.title}
                  className="bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-5"
                >
                  <h3 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {belief.title}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                    {belief.text}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
                Who We Serve
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                Built for member-driven communities across sectors.
              </h2>
            </div>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  Icon: Building2,
                  title: 'Residential Societies',
                  desc: 'Track building repairs, plumbing/electrical issues, vendor tasks, and pinned resident notices.',
                },
                {
                  Icon: GraduationCap,
                  title: 'College Clubs & Campuses',
                  desc: 'Coordinate student events, lab maintenance, committee reviews, and initiative sign-ups.',
                },
                {
                  Icon: Home,
                  title: 'Neighborhood Associations',
                  desc: 'Organize street upkeep, sanitation drives, local safety requests, and volunteer coordination.',
                },
                {
                  Icon: HeartHandshake,
                  title: 'NGOs & Nonprofits',
                  desc: 'Manage field operations, chapter initiatives, regional task queues, and member directories.',
                },
              ].map(({ Icon, title, desc }) => (
                <div
                  key={title}
                  className="bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-5"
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

        {/* 5-Step Approach */}
        <section className="py-16 lg:py-20 bg-white dark:bg-[#0D1729] border-y border-[#E2E8F0] dark:border-[#263449]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
                Our Operational Approach
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                Five connected stages from community intake to measurable improvement.
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                {
                  step: '01',
                  name: 'Connect',
                  detail: 'Invite members securely with role-scoped single-use links into an isolated workspace.',
                },
                {
                  step: '02',
                  name: 'Organize',
                  detail: 'Categorize reported issues, prioritize urgent needs, and structure initiative goals.',
                },
                {
                  step: '03',
                  name: 'Collaborate',
                  detail: 'Discuss context inline, share private attachments, and align via pinned announcements.',
                },
                {
                  step: '04',
                  name: 'Execute',
                  detail: 'Assign accountable tasks, track due dates across Kanban and list views, and verify completion.',
                },
                {
                  step: '05',
                  name: 'Improve',
                  detail: 'Inspect resolution velocity, deadline reliability, and member activity trends in Analytics.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="bg-[#F8FAFC] dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-5 flex flex-col"
                >
                  <span className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
                    {item.step}
                  </span>
                  <h3 className="mt-2 font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {item.name}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Technology & Trust */}
        <section className="py-16 lg:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
              Technology & Trust
            </p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Security enforced at the database layer, not just in the interface.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                Icon: Database,
                title: 'PostgreSQL Row Level Security',
                body: 'Every query and RPC checks active membership and role hierarchy inside PostgreSQL so organizations remain strictly isolated.',
              },
              {
                Icon: ShieldCheck,
                title: 'Private Signed Storage & Auth',
                body: 'Attachments stay in private storage buckets served via signed URLs, paired with verified email authentication and hashed single-use invite tokens.',
              },
              {
                Icon: FileCheck2,
                title: 'Immutable Operational History',
                body: 'Status changes, issue reopenings, task completions, role updates, and published notices write verifiable activity logs for committee continuity.',
              },
            ].map(({ Icon, title, body }) => (
              <div
                key={title}
                className="bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl p-6"
              >
                <Icon className="w-5 h-5 text-[#2563EB] dark:text-[#3B82F6]" aria-hidden="true" />
                <h3 className="mt-3 font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  {title}
                </h3>
                <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Final Call to Action */}
        <section className="py-16 bg-[#0B1220] text-white border-t border-[#1E293B]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Your Community. Your Goals. Our CommonGround.
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-2xl">
                Launch a multi-tenant workspace for your organization or explore the interactive
                preview with sample residential and campus communities.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link to="/register">
                <Button size="lg">Get Started</Button>
              </Link>
              <Link to="/preview/o/greenview-residency/dashboard">
                <Button variant="secondaryOnDark" size="lg">
                  Open Interactive Preview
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
            <Link to="/" className="hover:text-[#0F172A] dark:hover:text-[#F8FAFC]">
              Home
            </Link>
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
            <span>© {new Date().getFullYear()} CommonGround</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
