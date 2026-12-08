import React from 'react';
import { Card } from '../ui/Card';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  isEmpty?: boolean;
  emptyMessage?: string;
  heightClass?: string;
  children: React.ReactNode;
  className?: string;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  headerRight,
  isEmpty = false,
  emptyMessage = 'No data available for the selected filters.',
  heightClass = 'h-64',
  children,
  className = '',
}) => {
  return (
    <Card padding="md" className={`flex flex-col ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 truncate">
              {subtitle}
            </p>
          )}
        </div>
        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </div>

      <div className={`${heightClass} w-full min-w-0`}>
        {isEmpty ? (
          <div className="h-full flex items-center justify-center rounded-lg border border-dashed border-[#E2E8F0] dark:border-[#263449] bg-[#F8FAFC]/60 dark:bg-[#0D1729]/40 px-4 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
            {emptyMessage}
          </div>
        ) : (
          children
        )}
      </div>
    </Card>
  );
};
