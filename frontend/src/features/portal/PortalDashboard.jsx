import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Ticket,
  Clock,
  CheckCircle2,
  Users,
  Sparkles,
  PlusCircle,
} from 'lucide-react';
import { MOCK_TICKETS } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import StatsCard from '@/components/common/StatsCard';
import DataTable from '@/components/common/DataTable';
import StatusBadge from '@/components/common/StatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';

const ROLE_CONFIG = {
  ADMIN: {
    title: 'Admin Operations Dashboard',
    subtitle: 'Monitor ticket volume, SLA compliance, and team workload.',
    basePath: '/admin',
    stats: [
      { title: 'Total Tickets', value: '1,284', subtitle: '+12% this month', icon: Ticket, iconClassName: 'bg-blue-100 text-blue-600' },
      { title: 'Open & Active', value: '142', subtitle: '18 unassigned', icon: Clock, iconClassName: 'bg-amber-100 text-amber-600' },
      { title: 'Resolved (30d)', value: '1,098', subtitle: '94.2% SLA met', icon: CheckCircle2, iconClassName: 'bg-emerald-100 text-emerald-600' },
      { title: 'Active Agents', value: '24', subtitle: '312 customers', icon: Users, iconClassName: 'bg-indigo-100 text-indigo-600' },
    ],
  },
  AGENT: {
    title: 'Agent Workspace',
    subtitle: 'Your assigned ticket queue and live resolution metrics.',
    basePath: '/agent/dashboard',
    stats: [
      { title: 'Assigned to Me', value: '18', subtitle: '4 high priority', icon: Ticket, iconClassName: 'bg-blue-100 text-blue-600' },
      { title: 'In Progress', value: '9', subtitle: '2 awaiting reply', icon: Clock, iconClassName: 'bg-amber-100 text-amber-600' },
      { title: 'Resolved Today', value: '11', subtitle: 'Avg 1.8h response', icon: CheckCircle2, iconClassName: 'bg-emerald-100 text-emerald-600' },
      { title: 'CSAT Score', value: '4.9 / 5', subtitle: 'From 38 reviews', icon: Sparkles, iconClassName: 'bg-indigo-100 text-indigo-600' },
    ],
  },
  CUSTOMER: {
    title: 'Customer Support Portal',
    subtitle: 'Track your open requests or start a new support conversation.',
    basePath: '/user/dashboard',
    stats: [
      { title: 'My Total Tickets', value: '12', subtitle: 'All time requests', icon: Ticket, iconClassName: 'bg-blue-100 text-blue-600' },
      { title: 'Open Requests', value: '2', subtitle: 'Agent assigned', icon: Clock, iconClassName: 'bg-amber-100 text-amber-600' },
      { title: 'Resolved', value: '10', subtitle: '100% resolved', icon: CheckCircle2, iconClassName: 'bg-emerald-100 text-emerald-600' },
      { title: 'Avg Response', value: '24m', subtitle: 'Priority support', icon: Sparkles, iconClassName: 'bg-indigo-100 text-indigo-600' },
    ],
  },
};

export default function PortalDashboard({ role = 'ADMIN' }) {
  const navigate = useNavigate();
  const [loading] = useState(false);
  const cfg = ROLE_CONFIG[role] || ROLE_CONFIG.ADMIN;

  const columns = [
    {
      key: 'ticketId',
      label: 'Ticket ID',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-blue-600">
          {row.ticketId}
        </span>
      ),
    },
    {
      key: 'subject',
      label: 'Subject',
      render: (row) => (
        <span className="font-medium text-foreground">{row.subject}</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'priority',
      label: 'Priority',
      render: (row) => <PriorityBadge priority={row.priority} />,
    },
    {
      key: 'assignedAgent',
      label: 'Agent',
      render: (row) => (
        <span className="text-muted-foreground">{row.assignedAgent}</span>
      ),
    },
    {
      key: 'updatedAt',
      label: 'Updated',
      render: (row) => (
        <span className="text-xs text-muted-foreground">{row.updatedAt}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {cfg.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{cfg.subtitle}</p>
        </div>

        <Button
          onClick={() => navigate(`${cfg.basePath}/tickets`)}
          className="bg-[#8B5CF6] text-white hover:bg-[#7C3AED]"
        >
          <PlusCircle className="mr-2 h-4 w-4" />
          {role === 'agent' ? 'Open Queue' : 'Manage Tickets'}
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cfg.stats.map((s) => (
          <StatsCard key={s.title} {...s} />
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">
            Recent Tickets
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`${cfg.basePath}/tickets`)}
          >
            View all →
          </Button>
        </div>
        <DataTable
          columns={columns}
          data={MOCK_TICKETS}
          loading={loading}
          onRowClick={() => navigate(`${cfg.basePath}/tickets`)}
        />
      </div>
    </div>
  );
}
