import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Inbox,
  AlertCircle,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Timer,
  Search,
  BookOpen,
  MessageSquare,
  Activity,
  Star,
  Radio,
  Ticket,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { getAgentDashboard } from '@/api/analyticsApi';
import { updateAgentAvailability } from '@/api/adminApi';
import useAuth from '@/hooks/useAuth';
import { useSocket, useSocketStatus } from '@/providers/SocketProvider';
import { formatRelativeTime } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import StatsCard from '@/components/common/StatsCard';
import StatusBadge from '@/components/common/StatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';
import ErrorState from '@/components/common/ErrorState';
import { StatsSkeleton, TableSkeleton } from '@/components/common/Skeleton';
import {
  CHART_GRID_STROKE,
  CHART_AXIS_COLOR,
  CHART_TOOLTIP_STYLE,
} from '@/components/charts/chartTheme';

const PRIORITY_RANK = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

function formatSlaCountdown(ticket) {
  if (!ticket?.dueDate) return { label: '—', tone: 'text-muted-foreground' };
  if (['RESOLVED', 'CLOSED'].includes(ticket.status)) {
    return { label: 'Met', tone: 'text-[#34D399]' };
  }
  const diffMs = new Date(ticket.dueDate).getTime() - Date.now();
  if (ticket.isSlaBreached || diffMs <= 0) {
    return { label: 'Overdue', tone: 'text-[#FB7185] font-semibold' };
  }
  const hrs = Math.floor(diffMs / (1000 * 60 * 60));
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  return {
    label: `${hrs}h ${mins}m`,
    tone: hrs < 4 ? 'text-[#FBBF24] font-semibold' : 'text-[#22D3EE]',
  };
}

export default function AgentDashboard() {
  const { user } = useAuth();
  const socket = useSocket();
  const { isConnected, isReconnecting } = useSocketStatus();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [availability, setAvailability] = useState(
    user?.agentAvailability || 'available'
  );

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await getAgentDashboard();
      setData(res.data.data);
    } catch (err) {
      setError(err.message || 'Failed to load agent dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => load();
    socket.on('ticket:assigned', refresh);
    socket.on('ticket:updated', refresh);
    socket.on('ticket:resolved', refresh);
    socket.on('message:new', refresh);
    socket.on('dashboard:statsUpdated', refresh);
    return () => {
      socket.off('ticket:assigned', refresh);
      socket.off('ticket:updated', refresh);
      socket.off('ticket:resolved', refresh);
      socket.off('message:new', refresh);
      socket.off('dashboard:statsUpdated', refresh);
    };
  }, [socket, load]);

  const handleAvailabilityChange = async (nextVal) => {
    setAvailability(nextVal);
    if (!user?._id) return;
    try {
      await updateAgentAvailability(user._id, nextVal);
      toast.success(`Availability set to ${nextVal}`);
    } catch (err) {
      toast.error(err.message || 'Failed to update availability');
    }
  };

  if (error) {
    return (
      <ErrorState
        title="Agent Workspace Unavailable"
        message={error}
        onRetry={load}
      />
    );
  }

  const stats = data?.stats || {};
  const weeklyPerformance = data?.weeklyPerformance || [];
  const recentCustomerMessages = data?.recentCustomerMessages || [];
  const recentActivities = data?.recentActivities || [];

  // Prioritize active urgent/overdue/high tickets in My Work Queue
  const workQueue = [...(data?.recentTickets || [])].sort((a, b) => {
    const aOverdue = a.isSlaBreached || (a.dueDate && new Date(a.dueDate) < new Date());
    const bOverdue = b.isSlaBreached || (b.dueDate && new Date(b.dueDate) < new Date());
    if (aOverdue !== bOverdue) return aOverdue ? -1 : 1;
    const rankA = PRIORITY_RANK[a.priority] ?? 9;
    const rankB = PRIORITY_RANK[b.priority] ?? 9;
    return rankA - rankB;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Good Morning, {user?.name || 'Agent'}
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium">
              <Radio
                className={
                  isConnected
                    ? 'h-3 w-3 animate-pulse text-[#22D3EE]'
                    : isReconnecting
                      ? 'h-3 w-3 animate-spin text-[#FBBF24]'
                      : 'h-3 w-3 text-muted-foreground'
                }
              />
              <span className={isConnected ? 'text-[#22D3EE]' : 'text-muted-foreground'}>
                {isConnected ? 'Live' : isReconnecting ? 'Reconnecting' : 'Offline'}
              </span>
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Here is your support workload for today.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={availability}
            onChange={(e) => handleAvailabilityChange(e.target.value)}
            aria-label="Agent availability"
            className="h-9 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none"
          >
            <option value="available">Available</option>
            <option value="busy">Busy</option>
            <option value="offline">Offline</option>
          </select>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3 shadow-sm">
        <span className="px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Quick Actions
        </span>
        <Button size="sm" asChild className="bg-[#8B5CF6] text-white hover:bg-[#7C3AED]">
          <Link to="/agent/tickets">
            <Ticket className="mr-1.5 h-4 w-4" />
            Open My Tickets
          </Link>
        </Button>
        <Button size="sm" variant="outline" asChild>
          <Link to="/agent/tickets">
            <AlertTriangle className="mr-1.5 h-4 w-4 text-[#FB7185]" />
            View Urgent Tickets
          </Link>
        </Button>
        <Button size="sm" variant="outline" asChild>
          <Link to="/agent/authorized-tickets">
            <Search className="mr-1.5 h-4 w-4 text-[#22D3EE]" />
            Search Tickets
          </Link>
        </Button>
        <Button size="sm" variant="outline" asChild>
          <Link to="/agent/knowledge-base">
            <BookOpen className="mr-1.5 h-4 w-4" />
            Open Knowledge Base
          </Link>
        </Button>
      </div>

      {/* 6 KPI Cards */}
      {loading ? (
        <StatsSkeleton count={6} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatsCard
            title="My Assigned Tickets"
            value={stats.total ?? 0}
            subtitle="Total assigned to you"
            icon={Inbox}
            iconClassName="bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/25"
          />
          <StatsCard
            title="Open Tickets"
            value={stats.openTickets ?? 0}
            subtitle="Awaiting initial response"
            icon={AlertCircle}
            iconClassName="bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/25"
          />
          <StatsCard
            title="In Progress"
            value={stats.inProgressTickets ?? 0}
            subtitle="Actively being handled"
            icon={Clock}
            iconClassName="bg-[#FBBF24]/15 text-[#FBBF24] border border-[#FBBF24]/25"
          />
          <StatsCard
            title="Resolved Today"
            value={stats.resolvedToday ?? 0}
            subtitle={`${stats.resolvedTickets ?? 0} total resolved`}
            icon={CheckCircle2}
            iconClassName="bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/25"
          />
          <StatsCard
            title="Overdue Tickets"
            value={stats.overdueTickets ?? 0}
            subtitle="Past SLA deadline"
            icon={AlertTriangle}
            iconClassName="bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/25"
          />
          <StatsCard
            title="Average Response Time"
            value={`${stats.avgFirstResponseHours ?? 0}h`}
            subtitle={`Avg resolution: ${stats.avgResolutionHours ?? 0}h`}
            icon={Timer}
            iconClassName="bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/25"
          />
        </div>
      )}

      {/* My Work Queue */}
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">My Work Queue</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/agent/tickets">Open Full Queue →</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <TableSkeleton rows={5} cols={7} />
          ) : workQueue.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No tickets currently assigned to you.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">Ticket ID</th>
                    <th className="px-3 py-2.5 font-medium">Subject</th>
                    <th className="px-3 py-2.5 font-medium">Customer</th>
                    <th className="px-3 py-2.5 font-medium">Priority</th>
                    <th className="px-3 py-2.5 font-medium">Status</th>
                    <th className="px-3 py-2.5 font-medium">SLA Countdown</th>
                    <th className="px-3 py-2.5 font-medium">Last Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {workQueue.map((ticket) => {
                    const sla = formatSlaCountdown(ticket);
                    const isUrgentOrOverdue =
                      ticket.priority === 'URGENT' || sla.label === 'Overdue';
                    return (
                      <tr
                        key={ticket._id}
                        onClick={() => navigate(`/agent/tickets/${ticket._id}`)}
                        className={`cursor-pointer transition-colors hover:bg-primary/5 ${isUrgentOrOverdue ? 'bg-[#FB7185]/5' : ''
                          }`}
                      >
                        <td className="px-3 py-3 font-mono text-xs font-semibold text-[#22D3EE]">
                          {ticket.ticketId}
                        </td>
                        <td className="max-w-xs truncate px-3 py-3 font-medium text-foreground">
                          {ticket.subject}
                        </td>
                        <td className="px-3 py-3 text-muted-foreground">
                          {ticket.customer?.name || 'Customer'}
                        </td>
                        <td className="px-3 py-3">
                          <PriorityBadge priority={ticket.priority} />
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={ticket.status} />
                        </td>
                        <td className={`px-3 py-3 text-xs ${sla.tone}`}>
                          {sla.label}
                        </td>
                        <td className="px-3 py-3 text-xs text-muted-foreground">
                          {formatRelativeTime(ticket.updatedAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Performance Overview + Live Activity */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="border-border bg-card shadow-sm lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Performance Overview</CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">
                14-day assignment &amp; resolution trend
              </p>
            </div>
            {stats.avgRating && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#FBBF24]/30 bg-[#FBBF24]/10 px-2.5 py-1 text-xs font-semibold text-[#FBBF24]">
                <Star className="h-3.5 w-3.5 fill-[#FBBF24]" />
                {stats.avgRating}/5 CSAT ({stats.totalRatings})
              </span>
            )}
          </CardHeader>
          <CardContent className="h-64">
            {weeklyPerformance.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No recent ticket activity
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyPerformance}>
                  <CartesianGrid stroke={CHART_GRID_STROKE} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: CHART_AXIS_COLOR }} stroke={CHART_GRID_STROKE} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: CHART_AXIS_COLOR }} stroke={CHART_GRID_STROKE} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area
                    type="monotone"
                    dataKey="assigned"
                    name="Assigned"
                    stroke="#8B5CF6"
                    fill="#8B5CF6"
                    fillOpacity={0.2}
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    name="Resolved"
                    stroke="#34D399"
                    fill="#34D399"
                    fillOpacity={0.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Live Activity & Customer Replies */}
        <Card className="border-border bg-card shadow-sm lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-4 w-4 text-[#22D3EE]" />
              Live Activity
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/agent/conversations">
                <MessageSquare className="mr-1.5 h-3.5 w-3.5" />
                Inbox
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentActivities.length === 0 && recentCustomerMessages.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No recent activity on your assigned tickets.
              </p>
            ) : (
              <ul className="space-y-3 text-xs">
                {recentCustomerMessages.slice(0, 3).map((msg) => (
                  <li
                    key={msg._id}
                    onClick={() =>
                      msg.ticket?._id && navigate(`/agent/tickets/${msg.ticket._id}`)
                    }
                    className="cursor-pointer rounded-lg border border-[#22D3EE]/25 bg-[#22D3EE]/5 p-2.5 transition-colors hover:border-[#22D3EE]/50"
                  >
                    <div className="flex justify-between">
                      <span className="font-semibold text-[#22D3EE]">
                        Reply · {msg.ticket?.ticketId}
                      </span>
                      <span className="text-muted-foreground">
                        {formatRelativeTime(msg.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-foreground">{msg.body}</p>
                  </li>
                ))}
                {recentActivities.slice(0, 4).map((act) => (
                  <li
                    key={act._id}
                    className="border-b border-border pb-2 last:border-0 last:pb-0"
                  >
                    <p className="font-medium text-foreground">{act.description}</p>
                    <p className="mt-0.5 text-muted-foreground">
                      {formatRelativeTime(act.createdAt)}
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
