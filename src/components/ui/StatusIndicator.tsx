import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Circle,
  Clock,
  Eye,
  MinusCircle,
  Shield,
  XCircle,
} from 'lucide-react';
import type {
  AnnouncementStatus,
  InitiativeStatus,
  IssueStatus,
  OrgRole,
  Priority,
  TaskStatus,
} from '../../types/database';

export const IssueStatusLabel: React.FC<{ status: IssueStatus }> = ({ status }) => {
  const map: Record<IssueStatus, { label: string; color: string; Icon: React.FC<{ className?: string }> }> = {
    open: { label: 'Open', color: 'text-[#2563EB] dark:text-[#60A5FA]', Icon: Circle },
    under_review: { label: 'Under Review', color: 'text-[#D97706] dark:text-[#FBBF24]', Icon: Eye },
    in_progress: { label: 'In Progress', color: 'text-[#1D4ED8] dark:text-[#93C5FD]', Icon: Clock },
    resolved: { label: 'Resolved', color: 'text-[#16A34A] dark:text-[#34D399]', Icon: CheckCircle2 },
    rejected: { label: 'Rejected', color: 'text-[#64748B] dark:text-[#94A3B8]', Icon: XCircle },
  };
  const item = map[status];
  const Icon = item.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${item.color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{item.label}</span>
    </span>
  );
};

export const TaskStatusLabel: React.FC<{ status: TaskStatus }> = ({ status }) => {
  const map: Record<TaskStatus, { label: string; color: string; Icon: React.FC<{ className?: string }> }> = {
    todo: { label: 'To Do', color: 'text-[#64748B] dark:text-[#94A3B8]', Icon: Circle },
    in_progress: { label: 'In Progress', color: 'text-[#2563EB] dark:text-[#60A5FA]', Icon: Clock },
    in_review: { label: 'In Review', color: 'text-[#D97706] dark:text-[#FBBF24]', Icon: Eye },
    completed: { label: 'Completed', color: 'text-[#16A34A] dark:text-[#34D399]', Icon: CheckCircle2 },
    cancelled: { label: 'Cancelled', color: 'text-[#64748B] dark:text-[#94A3B8]', Icon: MinusCircle },
  };
  const item = map[status];
  const Icon = item.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${item.color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{item.label}</span>
    </span>
  );
};

export const PriorityLabel: React.FC<{ priority: Priority }> = ({ priority }) => {
  const map: Record<Priority, { label: string; color: string; Icon: React.FC<{ className?: string }> }> = {
    low: { label: 'Low', color: 'text-[#64748B] dark:text-[#94A3B8]', Icon: MinusCircle },
    medium: { label: 'Medium', color: 'text-[#2563EB] dark:text-[#60A5FA]', Icon: Circle },
    high: { label: 'High', color: 'text-[#D97706] dark:text-[#FBBF24]', Icon: AlertTriangle },
    urgent: { label: 'Urgent', color: 'text-[#DC2626] dark:text-[#F87171]', Icon: AlertCircle },
  };
  const item = map[priority];
  const Icon = item.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${item.color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{item.label}</span>
    </span>
  );
};

export const AnnouncementStatusLabel: React.FC<{ status: AnnouncementStatus }> = ({ status }) => {
  const map: Record<AnnouncementStatus, { label: string; color: string }> = {
    draft: { label: 'Draft', color: 'text-[#D97706] dark:text-[#FBBF24]' },
    published: { label: 'Published', color: 'text-[#16A34A] dark:text-[#34D399]' },
    archived: { label: 'Archived', color: 'text-[#64748B] dark:text-[#94A3B8]' },
  };
  const item = map[status];
  return <span className={`text-xs font-medium whitespace-nowrap ${item.color}`}>{item.label}</span>;
};

export const InitiativeStatusLabel: React.FC<{ status: InitiativeStatus }> = ({ status }) => {
  const map: Record<InitiativeStatus, { label: string; color: string }> = {
    planned: { label: 'Planned', color: 'text-[#64748B] dark:text-[#94A3B8]' },
    active: { label: 'Active', color: 'text-[#2563EB] dark:text-[#60A5FA]' },
    completed: { label: 'Completed', color: 'text-[#16A34A] dark:text-[#34D399]' },
    cancelled: { label: 'Cancelled', color: 'text-[#DC2626] dark:text-[#F87171]' },
  };
  const item = map[status];
  return <span className={`text-xs font-medium whitespace-nowrap ${item.color}`}>{item.label}</span>;
};

export const RoleLabel: React.FC<{ role: OrgRole; onDark?: boolean }> = ({ role, onDark = false }) => {
  const map: Record<OrgRole, { label: string; color: string }> = {
    owner: {
      label: 'Owner',
      color: onDark ? 'text-[#93C5FD]' : 'text-[#1D4ED8] dark:text-[#93C5FD]',
    },
    admin: {
      label: 'Admin',
      color: onDark ? 'text-[#60A5FA]' : 'text-[#2563EB] dark:text-[#60A5FA]',
    },
    manager: {
      label: 'Manager',
      color: onDark ? 'text-slate-200' : 'text-[#0F172A] dark:text-[#F8FAFC]',
    },
    member: {
      label: 'Member',
      color: onDark ? 'text-slate-400' : 'text-[#64748B] dark:text-[#94A3B8]',
    },
  };
  const item = map[role];
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap ${item.color}`}>
      <Shield className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>{item.label}</span>
    </span>
  );
};
