import React from 'react';
import { AlertCircle, Inbox } from 'lucide-react';
import { Button } from './Button';

export const LoadingSkeleton: React.FC<{ rows?: number }> = ({ rows = 4 }) => {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="h-12 bg-[#F1F5F9] dark:bg-[#172337] rounded-lg animate-pulse border border-[#E2E8F0] dark:border-[#263449]"
        />
      ))}
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => {
  return (
    <div className="bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#263449] rounded-xl px-6 py-12 text-center">
      <div className="mx-auto w-10 h-10 rounded-lg bg-[#F8FAFC] dark:bg-[#172337] border border-[#E2E8F0] dark:border-[#263449] flex items-center justify-center text-[#64748B] dark:text-[#94A3B8] mb-3">
        <Inbox className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
        {title}
      </h3>
      <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1 max-w-md mx-auto">
        {description}
      </p>
      {actionLabel && onAction && (
        <div className="mt-4">
          <Button onClick={onAction} size="sm">
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
};

export const ErrorBanner: React.FC<{ message: string; onRetry?: () => void }> = ({
  message,
  onRetry,
}) => {
  return (
    <div
      role="alert"
      className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-sm text-[#DC2626] dark:text-red-400"
    >
      <div className="flex items-center gap-2.5">
        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
};
