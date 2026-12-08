import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Database, KeyRound } from 'lucide-react';
import { CommonGroundLogo } from '../../components/ui/Logo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export const SupabaseConfigNotice: React.FC<{ contextLabel?: string }> = ({
  contextLabel = 'Authentication & Live Workspace',
}) => {
  return (
    <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#0B1220] flex flex-col justify-center py-12 px-4 sm:px-6 transition-colors">
      <div className="max-w-xl mx-auto w-full">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link to="/">
            <CommonGroundLogo size={32} />
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/" className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]">
              Back to Home
            </Link>
          </div>
        </div>

        <Card padding="lg">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 flex items-center justify-center text-[#D97706] dark:text-amber-300 shrink-0">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#D97706] dark:text-amber-300">{contextLabel}</p>
              <h1 className="mt-1 font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Supabase Configuration Required
              </h1>
              <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                This environment does not have live Supabase credentials configured yet. CommonGround
                never simulates fake authentication or writes production records to browser local
                storage.
              </p>
            </div>
          </div>

          <div className="mt-6 bg-[#F8FAFC] dark:bg-[#172337] border border-[#E2E8F0] dark:border-[#263449] rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              <KeyRound className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>Required Environment Variables (.env)</span>
            </div>
            <pre className="text-xs font-mono text-[#0F172A] dark:text-[#E2E8F0] bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-md p-3 overflow-x-auto">
{`VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
VITE_APP_URL=http://localhost:3000`}
            </pre>
            <div className="flex items-start gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
              <Database className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Run the SQL setup scripts (<code className="font-mono text-[#0F172A] dark:text-[#F8FAFC]">supabase/01_complete_database_setup.sql</code>{' '}
                through <code className="font-mono text-[#0F172A] dark:text-[#F8FAFC]">03_analytics_setup.sql</code>, or migrations{' '}
                <code className="font-mono text-[#0F172A] dark:text-[#F8FAFC]">0001</code>–<code className="font-mono text-[#0F172A] dark:text-[#F8FAFC]">0005</code>) against your Supabase project.
              </span>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#E2E8F0] dark:border-[#263449] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Want to inspect the UI and workflows without connecting a database?
            </p>
            <Link to="/preview/o/greenview-residency/dashboard">
              <Button size="md">
                Open Illustrative Preview
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
};
