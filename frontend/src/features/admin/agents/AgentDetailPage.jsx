import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Inbox,
  AlertCircle,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Timer,
  Mail,
  Briefcase,
  Activity,
} from 'lucide-react';
import * as adminApi from '@/api/adminApi';
import { formatRelativeTime } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import StatsCard from '@/components/common/StatsCard';
import DataTable from '@/components/common/DataTable';
import StatusBadge from '@/components/common/StatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';
import Loader from '@/components/common/Loader';
import ErrorState from '@/components/common/ErrorState';

export default function AgentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadAgent = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getAgentDetails(id);
      setData(res.data.data);
    } catch (err) {
      setError(err.message || 'Failed to load agent profile');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAgent();
  }, [loadAgent]);

  const handleAvailabilityChange = async (agentAvailability) => {
    try {
      await adminApi.updateAgentAvailability(id, agentAvailability);
      toast.success(`Availability set to ${agentAvailability}`);
      loadAgent();
    } catch (err) {
      toast.error(err.message || 'Failed to update availability');
    }
  };

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (error || !data?.agent) {
    return (
      <ErrorState
        title="Agent unavailable"
        message={error || 'Agent not found'}
        onRetry={loadAgent}
      />
    );
  }

  const { agent, metrics, assignedTickets, assignmentHistory } = data;

  const columns = [
    {
      key: 'ticketId',
      label: 'Ticket ID',
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-blue-600">
          {r.ticketId}
        </span>
      ),
    },
    {
      key: 'subject',
      label: 'Subject',
      render: (r) => (
        <span className="font-medium text-foreground">{r.subject}</span>
      ),
    },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'priority', label: 'Priority', render: (r) => <PriorityBadge priority={r.priority} /> },
    {
      key: 'customer',
      label: 'Customer',
      render: (r) => r.customer?.name || '—',
    },
    {
      key: 'updatedAt',
      label: 'Updated',
      render: (r) => (
        <span className="text-xs text-muted-foreground">
          {formatRelativeTime(r.updatedAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
        <ArrowLeft className="mr-1.5 h-4 w-4" />
        Back to Agents
      </Button>

      {/* Agent Profile Header */}
      <Card className="rounded-xl border-border bg-card shadow-sm">
        <CardContent className="flex flex-wrap items-center justify-between gap-6 p-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-foreground">
                {agent.name}
              </h1>
              <Badge variant={agent.isActive ? 'default' : 'secondary'}>
                {agent.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-4 w-4 text-[#22D3EE]" />
                {agent.email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="h-4 w-4 text-[#8B5CF6]" />
                {agent.department || 'Support'} · Capacity:{' '}
                {agent.maxTicketCapacity || 15}
              </span>
            </div>
            {agent.skills?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {agent.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase text-muted-foreground">
              Availability
            </label>
            <select
              value={agent.agentAvailability || 'available'}
              onChange={(e) => handleAvailabilityChange(e.target.value)}
              className="h-9 rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground"
            >
              <option value="available">Available</option>
              <option value="busy">Busy</option>
              <option value="offline">Offline</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* 6 Agent Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatsCard
          title="Total Assigned Tickets"
          value={metrics.totalAssigned}
          icon={Inbox}
          iconClassName="bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/25"
        />
        <StatsCard
          title="Open Tickets"
          value={metrics.openTickets}
          icon={AlertCircle}
          iconClassName="bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/25"
        />
        <StatsCard
          title="In Progress Tickets"
          value={metrics.inProgressTickets}
          icon={Clock}
          iconClassName="bg-[#FBBF24]/15 text-[#FBBF24] border border-[#FBBF24]/25"
        />
        <StatsCard
          title="Resolved Tickets"
          value={metrics.resolvedTickets}
          icon={CheckCircle2}
          iconClassName="bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/25"
        />
        <StatsCard
          title="Overdue Tickets"
          value={metrics.overdueTickets}
          icon={AlertTriangle}
          iconClassName="bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/25"
        />
        <StatsCard
          title="Avg Resolution Time"
          value={`${metrics.avgResolutionHours}h`}
          icon={Timer}
          iconClassName="bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/25"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <h2 className="text-base font-semibold text-foreground">
            Assigned Tickets
          </h2>
          <DataTable
            columns={columns}
            data={assignedTickets}
            emptyTitle="No assigned tickets"
            emptyDescription="This agent has no assigned tickets."
            onRowClick={(r) => navigate(`/admin/tickets/${r._id}`)}
          />
        </div>

        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-4 w-4 text-[#8B5CF6]" />
              Assignment History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {assignmentHistory.length === 0 ? (
              <p className="text-sm text-muted-foreground">No assignment history</p>
            ) : (
              <ul className="space-y-3 text-xs">
                {assignmentHistory.map((h) => (
                  <li
                    key={h._id}
                    className="border-b border-border pb-2 last:border-0"
                  >
                    <p className="font-medium text-foreground">
                      {h.description}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      {formatRelativeTime(h.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
