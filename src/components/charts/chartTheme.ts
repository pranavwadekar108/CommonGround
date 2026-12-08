import { useEffect, useState } from 'react';
import { useTheme } from '../../lib/theme';

export function useChartTheme() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return {
    isDark,
    animate: !reducedMotion,
    gridColor: isDark ? '#263449' : '#E2E8F0',
    axisColor: isDark ? '#94A3B8' : '#64748B',
    textColor: isDark ? '#F8FAFC' : '#0F172A',
    surfaceBg: isDark ? '#111C2E' : '#FFFFFF',
    bluePrimary: isDark ? '#3B82F6' : '#2563EB',
    blueDeep: isDark ? '#60A5FA' : '#1D4ED8',
    emerald: isDark ? '#10B981' : '#16A34A',
    amber: isDark ? '#F59E0B' : '#D97706',
    red: isDark ? '#EF4444' : '#DC2626',
    slate: isDark ? '#64748B' : '#64748B',
  };
}
