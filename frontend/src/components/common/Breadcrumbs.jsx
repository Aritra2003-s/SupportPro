import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

export const SEGMENT_LABELS = {
  admin: 'Admin',
  agent: 'Agent',
  customer: 'Customer',
  user: 'Customer',
  dashboard: 'Dashboard',
  tickets: 'Tickets',
  'authorized-tickets': 'All Authorized Tickets',
  'internal-notes': 'Internal Notes',
  history: 'Ticket History',
  new: 'Create New Ticket',
  customers: 'Customers',
  agents: 'Agents',
  workflows: 'Workflows',
  sla: 'SLA Management',
  analytics: 'Analytics & Reports',
  'ai-assistant': 'AI Assistant',
  webhooks: 'Integrations',
  'activity-logs': 'Activity Logs',
  security: 'Security & Permissions',
  categories: 'Categories',
  administration: 'Administration',
  settings: 'Settings',
  conversations: 'Conversations',
  'knowledge-base': 'Knowledge Base',
  notifications: 'Notifications',
  performance: 'Performance',
  profile: 'Profile',
  'help-center': 'Help Center',
};

export function getPageTitle(pathname = '') {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return 'Dashboard';
  const last = segments[segments.length - 1];
  if (SEGMENT_LABELS[last]) return SEGMENT_LABELS[last];
  if (last.length > 16) {
    const parent = segments[segments.length - 2];
    if (parent === 'tickets') return 'Ticket Details';
    if (parent === 'customers') return 'Customer Profile';
    if (parent === 'agents') return 'Agent Profile';
    return `#${last.slice(-6).toUpperCase()}`;
  }
  return last.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function Breadcrumbs() {
  const { pathname } = useLocation();
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) return null;

  const rootPath = `/${segments[0]}`;

  return (
    <nav
      aria-label="Breadcrumb"
      className="mb-4 flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground"
    >
      <Link
        to={rootPath}
        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors hover:bg-accent hover:text-foreground"
      >
        <Home className="h-3.5 w-3.5 text-[#8B5CF6]" />
        <span>{SEGMENT_LABELS[segments[0]] || segments[0]}</span>
      </Link>

      {segments.slice(1).map((seg, idx) => {
        const path = `/${segments.slice(0, idx + 2).join('/')}`;
        const isLast = idx === segments.length - 2;
        const label =
          SEGMENT_LABELS[seg] ||
          (seg.length > 16 ? `#${seg.slice(-6).toUpperCase()}` : seg);

        return (
          <div key={path} className="flex items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />
            {isLast ? (
              <span className="rounded-md border border-[#8B5CF6]/25 bg-[#8B5CF6]/10 px-2 py-0.5 font-semibold text-foreground">
                {label}
              </span>
            ) : (
              <Link
                to={path}
                className="rounded px-1.5 py-0.5 transition-colors hover:bg-accent hover:text-foreground"
              >
                {label}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
}
