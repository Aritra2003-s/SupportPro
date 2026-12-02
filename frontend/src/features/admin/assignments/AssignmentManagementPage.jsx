import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  UserPlus,
  Users,
  Inbox,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  Activity,
  Sliders,
} from 'lucide-react';
import * as ticketApi from '@/api/ticketApi';
import * as adminApi from '@/api/adminApi';
import { useSocket } from '@/providers/SocketProvider';
import { formatRelativeTime } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import StatsCard from '@/components/common/StatsCard';
import StatusBadge from '@/components/common/StatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';
import Loader from '@/components/common/Loader';
import ErrorState from '@/components/common/ErrorState';

const AVAIL_DOT = {
  available: 'bg-[#34D399]',
  busy: 'bg-[#FBBF24]',
  offline: 'bg-[#718096]',
};

export default function AssignmentManagementPage() {
  const socket = useSocket();
  const [tickets, setTickets] = useState([]);
  const [agents, setAgents] = useState([]);
  const [history, setHistory] = useState([]);
  const [autoAssign, setAutoAssign] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedTicketId, setSelectedTicketId] = useState('');
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [assigning, setAssigning] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tRes, aRes, hRes, sRes] = await Promise.all([
        ticketApi.getTickets({ limit: 50, sortBy: 'createdAt', sortOrder: 'desc' }),
        adminApi.getAgents({ status: 'active' }),
        adminApi.getActivityLogs({ action: 'TICKET_ASSIGNED', limit: 10 }).catch(() => ({
          data: { data: { logs: [] } },
        })),
        adminApi.getSettings().catch(() => ({ data: { data: { settings: {} } } })),
      ]);

      const allTickets = (tRes.data?.data?.tickets || []).filter(
        (t) => !['RESOLVED', 'CLOSED'].includes(t.status)
      );
      setTickets(allTickets);
      setAgents(aRes.data?.data?.agents || []);
      setHistory(hRes.data?.data?.logs || []);
      setAutoAssign(Boolean(sRes.data?.data?.settings?.autoAssignTickets));
    } catch (err) {
      setError(err.message || 'Failed to load assignment workspace');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => loadData();
    socket.on('ticket:created', refresh);
    socket.on('ticket:assigned', refresh);
    socket.on('ticket:updated', refresh);
    return () => {
      socket.off('ticket:created', refresh);
      socket.off('ticket:assigned', refresh);
      socket.off('ticket:updated', refresh);
    };
  }, [socket, loadData]);

  const unassignedTickets = tickets.filter((t) => !t.assignedAgent);
  const highPriorityTickets = tickets.filter((t) =>
    ['HIGH', 'URGENT'].includes(t.priority)
  );
  const availableAgents = agents.filter(
    (a) => a.isActive && (a.agentAvailability || 'available') !== 'offline'
  );

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTicketId || !selectedAgentId) {
      toast.error('Please select both a ticket and an available agent');
      return;
    }
    const targetAgent = agents.find((a) => a._id === selectedAgentId);
    if (!targetAgent || targetAgent.agentAvailability === 'offline') {
      toast.error('Cannot assign tickets to an offline agent');
      return;
    }
    setAssigning(true);
    try {
      await ticketApi.assignTicket(selectedTicketId, selectedAgentId);
      toast.success(`Assigned ticket to ${targetAgent.name}`);
      setSelectedTicketId('');
      setSelectedAgentId('');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to assign ticket');
    } finally {
      setAssigning(false);
    }
  };

  const handleToggleAutoAssign = async () => {
    const nextVal = !autoAssign;
    try {
      await adminApi.updateSettings({ autoAssignTickets: nextVal });
      setAutoAssign(nextVal);
      toast.success(`Automatic assignment ${nextVal ? 'enabled' : 'disabled'}`);
    } catch (err) {
      toast.error(err.message || 'Failed to update setting');
    }
  };

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Assignment Workspace Unavailable"
        message={error}
        onRetry={loadData}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Assignment Management
          </h1>
          <p className="text-sm text-muted-foreground">
            Balance agent workloads, assign pending tickets, and configure automatic routing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleToggleAutoAssign}
            className={
              autoAssign
                ? 'border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399]'
                : ''
            }
          >
            <Sliders className="mr-1.5 h-3.5 w-3.5" />
            Auto-Assign: {autoAssign ? 'ON' : 'OFF'}
          </Button>
          <Button variant="outline" size="sm" onClick={loadData}>
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Unassigned Tickets"
          value={unassignedTickets.length}
          subtitle="Pending initial assignment"
          icon={Inbox}
          iconClassName="bg-[#FBBF24]/15 text-[#FBBF24] border border-[#FBBF24]/25"
        />
        <StatsCard
          title="High-Priority Active"
          value={highPriorityTickets.length}
          subtitle="High & Urgent queue"
          icon={AlertTriangle}
          iconClassName="bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/25"
        />
        <StatsCard
          title="Available Agents"
          value={availableAgents.length}
          subtitle={`Out of ${agents.length} active agents`}
          icon={CheckCircle2}
          iconClassName="bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/25"
        />
        <StatsCard
          title="Active Queue Total"
          value={tickets.length}
          subtitle="Open & in-progress tickets"
          icon={Users}
          iconClassName="bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/25"
        />
      </div>

      {/* Assignment Interface + Agent Workload */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="border-border bg-card lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserPlus className="h-4 w-4 text-[#8B5CF6]" />
              Assign / Reassign Ticket
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAssignSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Select Active Ticket
                </label>
                <select
                  value={selectedTicketId}
                  onChange={(e) => setSelectedTicketId(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground"
                >
                  <option value="">Choose ticket...</option>
                  {tickets.map((t) => (
                    <option key={t._id} value={t._id}>
                      [{t.ticketId}] {t.subject} — {t.assignedAgent?.name || 'Unassigned'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Select Available Agent
                </label>
                <select
                  value={selectedAgentId}
                  onChange={(e) => setSelectedAgentId(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground"
                >
                  <option value="">Choose agent...</option>
                  {availableAgents.map((ag) => (
                    <option key={ag._id} value={ag._id}>
                      {ag.name} ({ag.agentAvailability || 'available'}) — {ag.openCount || 0}/
                      {ag.maxTicketCapacity || 15} open
                    </option>
                  ))}
                </select>
              </div>

              <Button
                type="submit"
                disabled={assigning}
                className="w-full bg-[#8B5CF6] text-white hover:bg-[#7C3AED]"
              >
                {assigning ? 'Assigning...' : 'Confirm Assignment'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Agent Workload & Availability */}
        <Card className="border-border bg-card lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">Agent Workload &amp; Availability</CardTitle>
          </CardHeader>
          <CardContent>
            {agents.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No active agents configured.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {agents.map((ag) => {
                  const open = ag.openCount || 0;
                  const cap = ag.maxTicketCapacity || 15;
                  const pct = Math.min(100, Math.round((open / cap) * 100));
                  const avail = ag.agentAvailability || 'available';
                  return (
                    <div
                      key={ag._id}
                      className="rounded-xl border border-border bg-[var(--sp-bg-elevated)]/60 p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              AVAIL_DOT[avail] || AVAIL_DOT.offline
                            }`}
                          />
                          <Link
                            to={`/admin/agents/${ag._id}`}
                            className="font-semibold text-foreground hover:text-primary"
                          >
                            {ag.name}
                          </Link>
                        </div>
                        <span className="capitalize text-muted-foreground">{avail}</span>
                      </div>
                      <div className="mt-2.5 flex justify-between text-[11px] text-muted-foreground">
                        <span>{open} active</span>
                        <span>Capacity: {cap}</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full ${
                            pct >= 90 ? 'bg-[#FB7185]' : 'bg-[#22D3EE]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Pending Unassigned Queue & Assignment History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-base">
              Unassigned &amp; Pending Queue ({unassignedTickets.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {unassignedTickets.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                All active tickets have assigned agents.
              </p>
            ) : (
              <div className="space-y-2">
                {unassignedTickets.map((t) => (
                  <div
                    key={t._id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-[var(--sp-bg-elevated)]/50 px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/admin/tickets/${t._id}`}
                        className="font-mono font-semibold text-[#22D3EE] hover:underline"
                      >
                        {t.ticketId}
                      </Link>{' '}
                      <span className="font-medium text-foreground">{t.subject}</span>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {t.customer?.name || 'Customer'} · {formatRelativeTime(t.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <PriorityBadge priority={t.priority} />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedTicketId(t._id)}
                      >
                        Select
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-4 w-4 text-[#8B5CF6]" />
              Assignment History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {history.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No recent assignment logs.
              </p>
            ) : (
              <ul className="space-y-2.5 text-xs">
                {history.map((log) => (
                  <li
                    key={log._id}
                    className="flex items-start justify-between gap-2 border-b border-border pb-2 last:border-0"
                  >
                    <div>
                      <p className="font-medium text-foreground">{log.description}</p>
                      <p className="text-[11px] text-muted-foreground">
                        By {log.performedBy?.name || 'System'}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {formatRelativeTime(log.createdAt)}
                    </span>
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
