import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Ticket,
  Clock,
  CheckCircle2,
  AlertCircle,
  PlusCircle,
  LifeBuoy,
  Sparkles,
  Activity,
  MessageSquare,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from 'recharts';
import { getCustomerDashboard } from '@/api/analyticsApi';
import axiosInstance from '@/api/axiosInstance';
import useAuth from '@/hooks/useAuth';
import { useSocket } from '@/providers/SocketProvider';
import { formatLabel, formatRelativeTime } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import StatsCard from '@/components/common/StatsCard';
import DataTable from '@/components/common/DataTable';
import StatusBadge from '@/components/common/StatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';
import ErrorState from '@/components/common/ErrorState';
import { StatsSkeleton, TableSkeleton } from '@/components/common/Skeleton';
import {
  CHART_PALETTE,
  CHART_TOOLTIP_STYLE,
} from '@/components/charts/chartTheme';

const PIE_COLORS = CHART_PALETTE;

export default function CustomerDashboard() {
  const { user } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, kbRes] = await Promise.all([
        getCustomerDashboard(),
        axiosInstance
          .get('/knowledge-articles')
          .catch(() => ({ data: { data: { articles: [] } } })),
      ]);
      setData(res.data.data);
      setArticles((kbRes.data?.data?.articles || []).slice(0, 4));
    } catch (err) {
      setError(err.message || 'Failed to load dashboard');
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
    socket.on('ticket:updated', refresh);
    socket.on('ticket:statusChanged', refresh);
    socket.on('ticket:resolved', refresh);
    socket.on('dashboard:statsUpdated', refresh);
    return () => {
      socket.off('ticket:updated', refresh);
      socket.off('ticket:statusChanged', refresh);
      socket.off('ticket:resolved', refresh);
      socket.off('dashboard:statsUpdated', refresh);
    };
  }, [socket, load]);

  if (error) {
    return (
      <ErrorState
        title="Dashboard Unavailable"
        message={error}
        onRetry={load}
      />
    );
  }

  const stats = data?.stats || { total: 0, open: 0, inProgress: 0, resolved: 0 };
  const statusBreakdown = (data?.statusBreakdown || []).map((s) => ({
    name: formatLabel(s.name),
    value: s.value,
  }));
  const recentTickets = data?.recentTickets || [];
  const recentActivities = data?.recentActivities || [];
  const notifications = data?.notifications || [];

  const columns = [
    {
      key: 'ticketId',
      label: 'Ticket ID',
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-[#22D3EE]">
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
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'priority',
      label: 'Priority',
      render: (r) => <PriorityBadge priority={r.priority} />,
    },
    {
      key: 'assignedAgent',
      label: 'Agent',
      render: (r) => r.assignedAgent?.name || 'Unassigned',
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
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-gradient-to-r from-[#121C30] via-[#121C30] to-[#19253B] p-6 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Welcome back, {user?.name || 'Customer'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            How can we help you today?
          </p>
        </div>
        <Button asChild size="lg">
          <Link to="/customer/tickets/new">
            <PlusCircle className="mr-2 h-4 w-4" />
            Create New Ticket
          </Link>
        </Button>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-border bg-card p-3.5 shadow-sm">
        <span className="px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Quick Actions
        </span>
        <Button size="sm" asChild>
          <Link to="/customer/tickets/new">
            <PlusCircle className="mr-1.5 h-4 w-4" />
            Create Ticket
          </Link>
        </Button>
        <Button size="sm" variant="outline" asChild>
          <Link to="/customer/tickets">
            <Ticket className="mr-1.5 h-4 w-4" />
            Track My Tickets
          </Link>
        </Button>
        <Button size="sm" variant="outline" asChild>
          <Link to="/customer/conversations">
            <MessageSquare className="mr-1.5 h-4 w-4 text-[#22D3EE]" />
            View Conversations
          </Link>
        </Button>
        <Button size="sm" variant="outline" asChild>
          <Link to="/customer/help-center">
            <LifeBuoy className="mr-1.5 h-4 w-4 text-[#8B5CF6]" />
            Visit Help Center
          </Link>
        </Button>
      </div>

      {/* KPI Cards */}
      {loading ? (
        <StatsSkeleton count={4} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div
            onClick={() => navigate('/customer/tickets')}
            className="cursor-pointer"
          >
            <StatsCard
              title="Total Tickets"
              value={stats.total}
              subtitle="All submitted requests"
              icon={Ticket}
              iconClassName="bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/25"
            />
          </div>
          <div
            onClick={() => navigate('/customer/tickets')}
            className="cursor-pointer"
          >
            <StatsCard
              title="Open Tickets"
              value={stats.open}
              subtitle="Awaiting agent review"
              icon={AlertCircle}
              iconClassName="bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/25"
            />
          </div>
          <div
            onClick={() => navigate('/customer/tickets')}
            className="cursor-pointer"
          >
            <StatsCard
              title="In Progress"
              value={stats.inProgress}
              subtitle="Actively being handled"
              icon={Clock}
              iconClassName="bg-[#FBBF24]/15 text-[#FBBF24] border border-[#FBBF24]/25"
            />
          </div>
          <div
            onClick={() => navigate('/customer/tickets')}
            className="cursor-pointer"
          >
            <StatsCard
              title="Resolved Tickets"
              value={stats.resolved}
              subtitle="Resolved & closed"
              icon={CheckCircle2}
              iconClassName="bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/25"
            />
          </div>
        </div>
      )}

      {/* Ticket Status Overview + Notifications */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Ticket Status Overview</CardTitle>
          </CardHeader>
          <CardContent className="h-60">
            {statusBreakdown.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No tickets submitted yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="45%"
                    innerRadius={42}
                    outerRadius={72}
                    paddingAngle={3}
                  >
                    {statusBreakdown.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-xl border-border bg-card shadow-sm lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-4 w-4 text-[#22D3EE]" />
              Recent Activity
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/customer/notifications">Notifications →</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentActivities.length === 0 && notifications.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No recent activity on your support tickets yet.
              </p>
            ) : recentActivities.length > 0 ? (
              <ul className="divide-y divide-border text-sm">
                {recentActivities.slice(0, 6).map((act) => (
                  <li
                    key={act._id}
                    className="flex items-start justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground">
                        {act.ticket?.ticketId && (
                          <span className="mr-1.5 font-mono text-[#22D3EE]">
                            {act.ticket.ticketId}
                          </span>
                        )}
                        {act.description}
                      </p>
                      {act.ticket?.subject && (
                        <p className="truncate text-[11px] text-muted-foreground">
                          {act.ticket.subject}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {formatRelativeTime(act.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {notifications.map((n) => (
                  <li key={n._id} className="py-2.5">
                    <p className="font-medium text-foreground">{n.title}</p>
                    <p className="text-xs text-muted-foreground">{n.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Help Center Preview & AI Assistant Shortcut */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="rounded-xl border-border bg-card shadow-sm lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <LifeBuoy className="h-4 w-4 text-[#8B5CF6]" />
              Help Center Preview
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/customer/help-center">Visit Help Center →</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {articles.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">
                No published knowledge base articles yet.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {articles.map((art) => (
                  <Link
                    key={art._id}
                    to="/customer/help-center"
                    className="rounded-lg border border-border bg-background/50 p-3 text-xs transition-colors hover:border-[#22D3EE]/50"
                  >
                    <p className="font-semibold text-foreground">{art.title}</p>
                    <p className="mt-1 line-clamp-2 text-muted-foreground">
                      {art.content}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-xl border-[#22D3EE]/30 bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-[#22D3EE]" />
              AI Support Assistant
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="text-xs text-muted-foreground">
              Need quick troubleshooting or account help? Ask SupportPro AI for instant guidance before opening a ticket.
            </p>
            <Button asChild className="w-full">
              <Link to="/customer/ai-assistant">
                <Sparkles className="mr-2 h-4 w-4" />
                Chat with AI Assistant
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent Tickets Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">
            Recent Tickets
          </h2>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/customer/tickets">View all →</Link>
          </Button>
        </div>
        {loading ? (
          <TableSkeleton rows={4} cols={6} />
        ) : (
          <DataTable
            columns={columns}
            data={recentTickets}
            emptyTitle="No tickets yet"
            emptyDescription="Submit your first support ticket to get started."
            onRowClick={(r) => navigate(`/customer/tickets/${r._id}`)}
          />
        )}
      </div>
    </div>
  );
}
