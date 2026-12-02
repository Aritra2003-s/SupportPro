export const ROLES = {
  ADMIN: 'ADMIN',
  AGENT: 'AGENT',
  CUSTOMER: 'CUSTOMER',
};

export const ROLE_DASHBOARD_MAP = {
  [ROLES.ADMIN]: '/admin/dashboard',
  [ROLES.AGENT]: '/agent/dashboard',
  [ROLES.CUSTOMER]: '/customer/dashboard',
};

export const TICKET_STATUS = {
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  ESCALATED: 'ESCALATED',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
  REOPENED: 'REOPENED',
};

export const TICKET_PRIORITY = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
};

export const STATUS_COLORS = {
  OPEN: 'bg-sky-500/10 text-sky-700 border-sky-500/25 dark:bg-[#38BDF8]/15 dark:text-[#38BDF8] dark:border-[#38BDF8]/30',
  IN_PROGRESS:
    'bg-violet-500/10 text-violet-700 border-violet-500/25 dark:bg-[#8B5CF6]/15 dark:text-[#C4B5FD] dark:border-[#8B5CF6]/30',
  ESCALATED:
    'bg-rose-500/10 text-rose-700 border-rose-500/25 dark:bg-[#FB7185]/15 dark:text-[#FB7185] dark:border-[#FB7185]/30',
  RESOLVED:
    'bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:bg-[#34D399]/15 dark:text-[#34D399] dark:border-[#34D399]/30',
  CLOSED:
    'bg-slate-500/10 text-slate-700 border-slate-500/20 dark:bg-[#19253B] dark:text-[#A1AEC3] dark:border-[#26344D]',
  REOPENED:
    'bg-cyan-500/10 text-cyan-700 border-cyan-500/25 dark:bg-[#22D3EE]/15 dark:text-[#22D3EE] dark:border-[#22D3EE]/30',
};

export const PRIORITY_COLORS = {
  LOW: 'bg-slate-500/10 text-slate-700 border-slate-500/20 dark:bg-[#19253B] dark:text-[#A1AEC3] dark:border-[#26344D]',
  MEDIUM:
    'bg-amber-500/10 text-amber-700 border-amber-500/25 dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] dark:border-[#FBBF24]/30',
  HIGH: 'bg-orange-500/10 text-orange-700 border-orange-500/25 dark:bg-orange-500/15 dark:text-orange-400 dark:border-orange-500/30',
  URGENT:
    'bg-rose-500/10 text-rose-700 border-rose-500/25 dark:bg-[#FB7185]/15 dark:text-[#FB7185] dark:border-[#FB7185]/30',
};
