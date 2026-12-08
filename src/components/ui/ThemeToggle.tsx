import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemePreference } from '../../lib/theme';

export const ThemeToggle: React.FC<{ variant?: 'surface' | 'navy' }> = ({
  variant = 'surface',
}) => {
  const { resolvedTheme, toggleLightDark } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const baseClass =
    variant === 'navy'
      ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white'
      : 'border-[#E2E8F0] dark:border-[#263449] bg-white dark:bg-[#172337] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]';

  return (
    <button
      type="button"
      onClick={toggleLightDark}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`p-2 rounded-lg border transition-colors duration-150 cursor-pointer shrink-0 ${baseClass}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4" aria-hidden="true" />
      )}
    </button>
  );
};

export const ThemeSelector: React.FC = () => {
  const { preference, setPreference } = useTheme();
  const options: Array<{ value: ThemePreference; label: string; Icon: React.FC<{ className?: string }> }> = [
    { value: 'light', label: 'Light', Icon: Sun },
    { value: 'dark', label: 'Dark', Icon: Moon },
    { value: 'system', label: 'System', Icon: Monitor },
  ];

  return (
    <div
      role="radiogroup"
      aria-label="Theme preference"
      className="inline-flex p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#0D1729] border border-[#E2E8F0] dark:border-[#263449]"
    >
      {options.map(({ value, label, Icon }) => {
        const active = preference === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setPreference(value)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 cursor-pointer whitespace-nowrap ${
              active
                ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
};
