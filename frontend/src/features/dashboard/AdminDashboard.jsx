import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Ticket,
  AlertCircle,
  Clock,
  CheckCircle2,
  UserX,
  AlertTriangle,
  Users,
  Timer,
  RefreshCw,
  Download,
  Radio,
  Sparkles,
  Activity,
  ShieldAlert,
  Inbox,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { exportReport, getAdminDashboard } from '@/api/analyticsApi';
import { useSocket, useSocketStatus } from '@/providers/SocketProvider';
import { formatLabel, formatRelativeTime } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import DataTable from '@/components/common/DataTable';
import StatusBadge from '@/components/common/StatusBadge';
import PriorityBadge from '@/components/common/PriorityBadge';
import ErrorState from '@/components/common/ErrorState';
import { StatsSkeleton, TableSkeleton } from '@/components/common/Skeleton';
import {
  CHART_PALETTE,
  CHART_GRID_STROKE,
  CHART_AXIS_COLOR,
  CHART_TOOLTIP_STYLE,
} from '@/components/charts/chartTheme';

const PIE_COLORS = CHART_PALETTE;

const AVAILABILITY_DOT = {
  available: 'bg-[#34D399]',
  busy: 'bg-[#FBBF24]',
  offline: 'bg-[#718096]',
};

const INSIGHT_STYLES = {
  danger: 'border-[#FB7185]/35 bg-[#FB7185]/10 text-[#FB7185]',
  warning: 'border-[#FBBF24]/35 bg-[#FBBF24]/10 text-[#FBBF24]',
  info: 'border-[#22D3EE]/35 bg-[#22D3EE]/10 text-[#22D3EE]',
};

export default function AdminDashboard() {
  const socket = useSocket();
  const { isConnected, isReconnecting } = useSocketStatus();
  const navigate = useNavigate();

  const [range, setRange] = useState('30d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAdminDashboard(range);
      setData(res.data.data);
    } catch (err) {
      setError(err.message || 'Failed to load admin dashboard statistics');
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => loadDashboard();
    socket.on('ticket:created', refresh);
    socket.on('ticket:updated', refresh);
    socket.on('ticket:assigned', refresh);
    socket.on('ticket:resolved', refresh);
    socket.on('dashboard:statsUpdated', refresh);
    return () => {
      socket.off('ticket:created', refresh);
      socket.off('ticket:updated', refresh);
      socket.off('ticket:assigned', refresh);
      socket.off('ticket:resolved', refresh);
      socket.off('dashboard:statsUpdated', refresh);
    };
  }, [socket, loadDashboard]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await exportReport('tickets', 'csv');
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `supportpro-report-${range}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Report exported');
    } catch {
      toast.error('Failed to export report');
    } finally {
      setExporting(false);
    }
  };

  if (error) {
    return (
      <ErrorState
        title="Admin Overview Unavailable"
        message={error}
        onRetry={loadDashboard}
      />
    );
  }

  const stats = data?.stats || {};
  const trends = data?.trends || [];
  const statusBreakdown = (data?.statusBreakdown || []).map((s) => ({
    name: formatLabel(s.name),
    value: s.value,
  }));
  const priorityBreakdown = data?.priorityBreakdown || [];
  const agentPerformance = data?.agentPerformance || [];
  const smartInsights = data?.smartInsights || [];
  const unassignedQueue = data?.unassignedQueue || [];
  const slaWarnings = data?.slaWarnings || [];
  const agentAvailability = data?.agentAvailability || [];
  const recentTickets = data?.recentTickets || [];
  const recentActivities = data?.recentActivities || [];

  const total = stats.totalTickets || 0;
  const pctOfTotal = (count) =>
    total > 0 ? `${Math.round(((count || 0) / total) * 100)}% of total` : 'No tickets yet';

  const trendValues = trends.slice(-8).map((t) => t.created || 0);
  const maxTrend = Math.max(...trendValues, 1);

  const kpiCards = [
    {
      title: 'Total Tickets',
      value: stats.totalTickets ?? 0,
      comparison: `Range: ${range.toUpperCase()}`,
      icon: Ticket,
      iconClass: 'bg-[#8B5CF6]/15 text-[#8B5CF6] border-[#8B5CF6]/25',
      barPct: 100,
      barColor: 'bg-[#8B5CF6]',
      to: '/admin/tickets',
    },
    {
      title: 'Open Tickets',
      value: stats.openTickets ?? 0,
      comparison: pctOfTotal(stats.openTickets),
      icon: AlertCircle,
      iconClass: 'bg-[#38BDF8]/15 text-[#38BDF8] border-[#38BDF8]/25',
      barPct: total > 0 ? Math.round(((stats.openTickets || 0) / total) * 100) : 0,
      barColor: 'bg-[#38BDF8]',
      to: '/admin/tickets',
    },
    {
      title: 'In Progress',
      value: stats.inProgressTickets ?? 0,
      comparison: pctOfTotal(stats.inProgressTickets),
      icon: Clock,
      iconClass: 'bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/25',
      barPct: total > 0 ? Math.round(((stats.inProgressTickets || 0) / total) * 100) : 0,
      barColor: 'bg-[#FBBF24]',
      to: '/admin/tickets',
    },
    {
      title: 'Resolved Tickets',
      value: stats.resolvedTickets ?? 0,
      comparison: pctOfTotal(stats.resolvedTickets),
      icon: CheckCircle2,
      iconClass: 'bg-[#34D399]/15 text-[#34D399] border-[#34D399]/25',
      barPct: total > 0 ? Math.round(((stats.resolvedTickets || 0) / total) * 100) : 0,
      barColor: 'bg-[#34D399]',
      to: '/admin/tickets',
    },
    {
      title: 'Unassigned Tickets',
      value: stats.unassignedTickets ?? 0,
      comparison: 'Awaiting agent assignment',
      icon: UserX,
      iconClass: 'bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/25',
      barPct: total > 0 ? Math.round(((stats.unassignedTickets || 0) / total) * 100) : 0,
      barColor: 'bg-[#FBBF24]',
      to: '/admin/tickets',
    },
    {
      title: 'Overdue Tickets',
      value: stats.overdueTickets ?? 0,
      comparison: 'SLA breached or past due',
      icon: AlertTriangle,
      iconClass: 'bg-[#FB7185]/15 text-[#FB7185] border-[#FB7185]/25',
      barPct: total > 0 ? Math.round(((stats.overdueTickets || 0) / total) * 100) : 0,
      barColor: 'bg-[#FB7185]',
      to: '/admin/sla',
    },
    {
      title: 'Active Agents',
      value: stats.activeAgents ?? 0,
      comparison: `${stats.totalAgents ?? 0} total agents`,
      icon: Users,
      iconClass: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/25',
      barPct:
        (stats.totalAgents || 0) > 0
          ? Math.round(((stats.activeAgents || 0) / stats.totalAgents) * 100)
          : 0,
      barColor: 'bg-[#22D3EE]',
      to: '/admin/agents',
    },
    {
      title: 'Avg Resolution Time',
      value: `${stats.avgResolutionHours ?? 0}h`,
      comparison: 'Hours to resolve',
      icon: Timer,
      iconClass: 'bg-[#8B5CF6]/15 text-[#8B5CF6] border-[#8B5CF6]/25',
      barPct: Math.min(100, Math.round(((stats.avgResolutionHours || 0) / 48) * 100)),
      barColor: 'bg-[#8B5CF6]',
      to: '/admin/analytics',
    },
  ];

  const ticketColumns = [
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
      key: 'customer',
      label: 'Customer',
      render: (r) => r.customer?.name || '—',
    },
    {
      key: 'createdAt',
      label: 'Created',
      render: (r) => (
        <span className="text-xs text-muted-foreground">
          {formatRelativeTime(r.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Admin Overview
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
            Monitor your support operations and business performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            aria-label="Date range selector"
            className="h-9 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground focus:border-primary focus:outline-none"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="all">All time</option>
          </select>

          <Button
            variant="outline"
            size="sm"
            onClick={loadDashboard}
            disabled={loading}
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <Button
            size="sm"
            onClick={handleExport}
            disabled={exporting}
            className="bg-[#8B5CF6] text-white hover:bg-[#7C3AED]"
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            {exporting ? 'Exporting...' : 'Export Report'}
          </Button>
        </div>
      </div>

      {/* 8 KPI Cards */}
      {loading ? (
        <StatsSkeleton count={8} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpiCards.map((card) => (
            <button
              key={card.title}
              type="button"
              onClick={() => navigate(card.to)}
              className="group rounded-xl border border-border bg-card p-5 text-left transition-all duration-200 hover:border-[#8B5CF6]/50 hover:bg-[var(--sp-bg-elevated)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {card.title}
                  </p>
                  <p className="mt-1.5 text-2xl font-bold tracking-tight text-foreground">
                    {card.value}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {card.comparison}
                  </p>
                </div>
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${card.iconClass}`}
                >
                  <card.icon className="h-5 w-5" />
                </div>
              </div>

              {/* Small Trend / Ratio Bar */}
              {card.title === 'Total Tickets' && trendValues.length > 0 ? (
                <div className="mt-3 flex h-4 items-end gap-1">
                  {trendValues.map((v, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-t bg-[#8B5CF6]/70"
                      style={{ height: `${Math.max(15, Math.round((v / maxTrend) * 100))}%` }}
                    />
                  ))}
                </div>
              ) : (
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full ${card.barColor}`}
                    style={{ width: `${Math.min(100, Math.max(4, card.barPct))}%` }}
                  />
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Analytics Section */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* A. Ticket Volume Chart */}
        <Card className="rounded-xl border-border bg-card shadow-sm lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Ticket Volume Over Time</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {trends.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No ticket activity in selected range
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends}>
                  <defs>
                    <linearGradient id="adminVolCreated" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="adminVolResolved" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={CHART_GRID_STROKE} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: CHART_AXIS_COLOR }} stroke={CHART_GRID_STROKE} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: CHART_AXIS_COLOR }} stroke={CHART_GRID_STROKE} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Created"
                    stroke="#8B5CF6"
                    strokeWidth={2}
                    fill="url(#adminVolCreated)"
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    name="Resolved"
                    stroke="#22D3EE"
                    strokeWidth={2}
                    fill="url(#adminVolResolved)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* B. Ticket Status Distribution */}
        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Ticket Status Distribution</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {statusBreakdown.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No status data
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
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={3}
                  >
                    {statusBreakdown.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* C. Priority Distribution + D. Agent Performance + Smart Insights */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Priority Distribution</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {priorityBreakdown.length === 0 ? (
              <p className="text-sm text-muted-foreground">No priority data</p>
            ) : (
              priorityBreakdown.map((item) => {
                const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
                return (
                  <div key={item.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-foreground">{formatLabel(item.name)}</span>
                      <span className="text-muted-foreground">
                        {item.value} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Agent Performance</CardTitle>
          </CardHeader>
          <CardContent className="h-60">
            {agentPerformance.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No agent assignment data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={agentPerformance}>
                  <CartesianGrid stroke={CHART_GRID_STROKE} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: CHART_AXIS_COLOR }} stroke={CHART_GRID_STROKE} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: CHART_AXIS_COLOR }} stroke={CHART_GRID_STROKE} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="resolved" name="Resolved" fill="#34D399" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="open" name="Active" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Smart Insights */}
        <Card className="rounded-xl border-[#22D3EE]/30 bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-[#22D3EE]" />
              Smart Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {smartInsights.length === 0 ? (
              <div className="rounded-lg border border-[#34D399]/30 bg-[#34D399]/10 p-3 text-xs text-[#34D399]">
                All queues and SLA targets look healthy for this range.
              </div>
            ) : (
              smartInsights.map((insight) => (
                <div
                  key={insight.id}
                  className={`rounded-lg border p-3 text-xs ${
                    INSIGHT_STYLES[insight.severity] || INSIGHT_STYLES.info
                  }`}
                >
                  <p className="font-semibold">{insight.title}</p>
                  <p className="mt-1 opacity-90 text-foreground">{insight.detail}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Live Operations: Unassigned Queue + SLA Warning Panel + Agent Availability + Live Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Unassigned Ticket Queue */}
        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Inbox className="h-4 w-4 text-[#FBBF24]" />
              Unassigned Ticket Queue
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin/tickets">Assign →</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {unassignedQueue.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No unassigned active tickets.
              </p>
            ) : (
              <div className="space-y-2">
                {unassignedQueue.map((t) => (
                  <button
                    key={t._id}
                    type="button"
                    onClick={() => navigate(`/admin/tickets/${t._id}`)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-[var(--sp-bg-elevated)]/60 px-3 py-2.5 text-left text-xs transition-colors hover:border-[#8B5CF6]/50"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-semibold text-[#22D3EE]">
                        {t.ticketId}
                      </span>{' '}
                      <span className="font-medium text-foreground">{t.subject}</span>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {t.customer?.name || 'Customer'} · {formatRelativeTime(t.createdAt)}
                      </p>
                    </div>
                    <PriorityBadge priority={t.priority} />
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* SLA Warning Panel */}
        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert className="h-4 w-4 text-[#FB7185]" />
              SLA Warning Panel
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin/sla">Manage SLA →</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {slaWarnings.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No tickets approaching or breaching SLA deadlines.
              </p>
            ) : (
              <div className="space-y-2">
                {slaWarnings.map((t) => (
                  <button
                    key={t._id}
                    type="button"
                    onClick={() => navigate(`/admin/tickets/${t._id}`)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#FB7185]/30 bg-[#FB7185]/5 px-3 py-2.5 text-left text-xs transition-colors hover:border-[#FB7185]/60"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-semibold text-[#FB7185]">
                        {t.ticketId}
                      </span>{' '}
                      <span className="font-medium text-foreground">{t.subject}</span>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {t.assignedAgent?.name || 'Unassigned'} ·{' '}
                        {t.isSlaBreached
                          ? 'SLA Breached'
                          : t.dueDate
                          ? `Due ${formatRelativeTime(t.dueDate)}`
                          : 'Deadline near'}
                      </p>
                    </div>
                    <PriorityBadge priority={t.priority} />
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Agent Availability */}
        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-[#22D3EE]" />
              Agent Availability
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin/agents">Directory →</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {agentAvailability.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No active agents found.
              </p>
            ) : (
              <div className="space-y-2">
                {agentAvailability.map((ag) => (
                  <div
                    key={ag._id}
                    className="flex items-center justify-between rounded-lg border border-border bg-[var(--sp-bg-elevated)]/50 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          AVAILABILITY_DOT[ag.availability] || AVAILABILITY_DOT.offline
                        }`}
                      />
                      <div>
                        <p className="font-semibold text-foreground">{ag.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {ag.department}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium capitalize text-foreground">
                        {ag.availability}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {ag.activeTickets} active
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Live Activity Feed */}
        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-4 w-4 text-[#8B5CF6]" />
              Live Activity Feed
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin/activity-logs">Logs →</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentActivities.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No recent activities
              </p>
            ) : (
              <ul className="space-y-2.5 text-xs">
                {recentActivities.map((act) => (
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

      {/* Agent Performance Breakdown Table */}
      {agentPerformance.length > 0 && (
        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Agent Workload &amp; Resolution Summary</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2.5 pr-4 font-medium">Agent</th>
                  <th className="py-2.5 pr-4 font-medium">Assigned</th>
                  <th className="py-2.5 pr-4 font-medium">Active</th>
                  <th className="py-2.5 pr-4 font-medium">Resolved</th>
                  <th className="py-2.5 font-medium">Avg Resolution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {agentPerformance.map((ag) => (
                  <tr key={ag._id}>
                    <td className="py-2.5 pr-4 font-medium text-foreground">{ag.name}</td>
                    <td className="py-2.5 pr-4">{ag.total}</td>
                    <td className="py-2.5 pr-4 text-[#FBBF24]">{ag.open}</td>
                    <td className="py-2.5 pr-4 text-[#34D399]">{ag.resolved}</td>
                    <td className="py-2.5 text-muted-foreground">
                      {ag.avgResolutionHours ?? 0}h
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Recent Tickets Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">Recent Tickets</h2>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/admin/tickets">View all →</Link>
          </Button>
        </div>
        {loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : (
          <DataTable
            columns={ticketColumns}
            data={recentTickets}
            onRowClick={(row) => navigate(`/admin/tickets/${row._id}`)}
          />
        )}
      </div>
    </div>
  );
}
