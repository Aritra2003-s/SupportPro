import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Clock,
  BarChart3,
  CheckCircle2,
  Star,
  ShieldCheck,
  AlertTriangle,
  Download,
  FileText,
  Table as TableIcon,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  getAdvancedAnalytics,
  getCategoryAnalytics,
  getReport,
  exportReport,
} from '@/api/analyticsApi';
import { formatDate, formatLabel } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import StatsCard from '@/components/common/StatsCard';
import Loader from '@/components/common/Loader';
import {
  CHART_PALETTE,
  CHART_GRID_STROKE,
  CHART_AXIS_COLOR,
  CHART_TOOLTIP_STYLE,
} from '@/components/charts/chartTheme';

const COLORS = CHART_PALETTE;

const REPORT_TYPES = [
  { id: 'daily', label: 'Daily Report' },
  { id: 'weekly', label: 'Weekly Report' },
  { id: 'monthly', label: 'Monthly Report' },
  { id: 'agents', label: 'Agent Performance' },
  { id: 'customers', label: 'Customer Report' },
  { id: 'tickets', label: 'Ticket Report' },
];

export default function AnalyticsDashboard() {
  const [activeTab, setActiveTab] = useState('analytics');
  const [range, setRange] = useState('30d');
  const [analytics, setAnalytics] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Reports state
  const [reportType, setReportType] = useState('daily');
  const [reportData, setReportData] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [exporting, setExporting] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [advRes, catRes] = await Promise.all([
          getAdvancedAnalytics(range),
          getCategoryAnalytics(),
        ]);
        setAnalytics(advRes.data.data);
        setCategories(catRes.data.data.categories || []);
      } catch (err) {
        toast.error(err.message || 'Failed to load analytics');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [range]);

  useEffect(() => {
    if (activeTab !== 'reports') return;
    const loadReport = async () => {
      setReportLoading(true);
      try {
        const { data } = await getReport(reportType);
        setReportData(data.data.report);
      } catch (err) {
        toast.error(err.message || 'Failed to generate report');
      } finally {
        setReportLoading(false);
      }
    };
    loadReport();
  }, [activeTab, reportType]);

  const handleExport = async (format) => {
    setExporting(format);
    try {
      const response = await exportReport(reportType, format);
      const blob = new Blob([response.data], {
        type: format === 'pdf' ? 'application/pdf' : 'text/csv;charset=utf-8;',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `supportpro-${reportType}-report-${new Date().toISOString().slice(0, 10)}.${format}`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`Exported ${reportType} report as ${format.toUpperCase()}`);
    } catch (err) {
      toast.error(err.message || 'Failed to export report');
    } finally {
      setExporting('');
    }
  };

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Loader />
      </div>
    );
  }

  const totalStats = analytics?.totalAnalytics || {};
  const trends = analytics?.trends || [];
  const resolutionTime = analytics?.resolutionTime || {};
  const csat = analytics?.customerSatisfaction || {};
  const sla = analytics?.slaPerformance || {};
  const overdue = analytics?.overdueAnalytics || {};
  const agents = analytics?.agentPerformance || [];
  const priorityDist = (analytics?.priorityDistribution || []).map((p) => ({
    name: formatLabel(p.name),
    value: p.value,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Analytics & Reports
          </h1>
          <p className="text-sm text-muted-foreground">
            Comprehensive SLA, resolution, CSAT, overdue analytics, and CSV/PDF reporting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border bg-card p-1">
            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'analytics'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Analytics
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'reports'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Reports & Export
            </button>
          </div>

          {activeTab === 'analytics' && (
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="h-10 rounded-md border border-input bg-card px-3 text-sm font-medium shadow-sm"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>
          )}
        </div>
      </div>

      {activeTab === 'analytics' ? (
        <>
          {/* KPI Row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatsCard
              title="Total Tickets"
              value={totalStats.total || 0}
              subtitle={`${totalStats.open || 0} open · ${totalStats.inProgress || 0} in progress`}
              icon={BarChart3}
              iconClassName="bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/25"
            />
            <StatsCard
              title="Resolution Rate"
              value={`${totalStats.resolutionRate || 0}%`}
              subtitle={`${(totalStats.resolved || 0) + (totalStats.closed || 0)} resolved/closed`}
              icon={CheckCircle2}
              iconClassName="bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/25"
            />
            <StatsCard
              title="Avg Resolution"
              value={`${resolutionTime.avgHours || 0}h`}
              subtitle={`First resp: ${resolutionTime.avgFirstResponseHours || 0}h`}
              icon={Clock}
              iconClassName="bg-[#FBBF24]/15 text-[#FBBF24] border border-[#FBBF24]/25"
            />
            <StatsCard
              title="Customer CSAT"
              value={csat.avgRating ? `${csat.avgRating} / 5` : 'N/A'}
              subtitle={`${csat.totalRated || 0} rated tickets`}
              icon={Star}
              iconClassName="bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/25"
            />
            <StatsCard
              title="SLA Compliance"
              value={`${sla.complianceRate ?? 100}%`}
              subtitle={`${sla.breachedCount || 0} breached`}
              icon={ShieldCheck}
              iconClassName="bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/25"
            />
            <StatsCard
              title="Overdue Tickets"
              value={overdue.totalOverdue || 0}
              subtitle="Active past due date"
              icon={AlertTriangle}
              iconClassName="bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/25"
            />
          </div>

          {/* Ticket Trends */}
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">
                Ticket Trends: Created vs Resolved
              </CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              {trends.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  No ticket activity in this period
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trends}>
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
                      fill="#8B5CF6"
                      fillOpacity={0.2}
                    />
                    <Area
                      type="monotone"
                      dataKey="resolved"
                      name="Resolved"
                      stroke="#22D3EE"
                      fill="#22D3EE"
                      fillOpacity={0.18}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Priority Distribution & Resolution Time by Priority */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">Priority Distribution</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                {priorityDist.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                    No priority data
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={priorityDist}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="45%"
                        innerRadius={45}
                        outerRadius={75}
                        paddingAngle={3}
                      >
                        {priorityDist.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={COLORS[idx % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">
                  Resolution Time by Priority (Avg Hours)
                </CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                {(resolutionTime.byPriority || []).length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                    No resolved tickets in this period
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={resolutionTime.byPriority}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="priority" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="avgHours" name="Avg Hours" fill="#7C3AED" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          {/* CSAT Distribution & Category Breakdown */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">
                  Customer Satisfaction (CSAT) Ratings
                </CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={csat.distribution || []}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="rating" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Ratings" fill="#D97706" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">Tickets by Category</CardTitle>
              </CardHeader>
              <CardContent className="h-64">
                {categories.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                    No category data
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categories}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          {/* SLA Performance Summary & Overdue Tickets */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">SLA Performance</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 text-sm">
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">SLA Met</p>
                  <p className="mt-1 text-xl font-bold text-emerald-600">
                    {sla.metCount || 0}
                  </p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">SLA Breached</p>
                  <p className="mt-1 text-xl font-bold text-red-600">
                    {sla.breachedCount || 0}
                  </p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">First Response Met</p>
                  <p className="mt-1 text-xl font-bold text-blue-600">
                    {sla.firstResponseMet || 0}
                  </p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">First Response Breached</p>
                  <p className="mt-1 text-xl font-bold text-amber-600">
                    {sla.firstResponseBreached || 0}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">
                  Overdue Tickets ({overdue.totalOverdue || 0})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {(overdue.tickets || []).length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No overdue tickets right now.
                  </p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {overdue.tickets.slice(0, 5).map((t) => (
                      <div
                        key={t._id}
                        className="flex items-center justify-between rounded border p-2.5"
                      >
                        <div className="min-w-0 pr-3">
                          <span className="font-mono font-semibold text-primary">
                            {t.ticketId}
                          </span>{' '}
                          <span className="truncate font-medium">{t.subject}</span>
                          <p className="text-muted-foreground">
                            Due {formatDate(t.dueDate)} ·{' '}
                            {t.assignedAgent?.name || 'Unassigned'}
                          </p>
                        </div>
                        <Badge variant="destructive">{t.priority}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Agent Performance Leaderboard */}
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Agent Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="py-2.5 pr-4 font-medium">Agent</th>
                      <th className="py-2.5 pr-4 font-medium">Department</th>
                      <th className="py-2.5 pr-4 font-medium">Total Assigned</th>
                      <th className="py-2.5 pr-4 font-medium">Open</th>
                      <th className="py-2.5 pr-4 font-medium">Resolved</th>
                      <th className="py-2.5 pr-4 font-medium">Resolution Rate</th>
                      <th className="py-2.5 font-medium">Avg CSAT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {agents.map((ag) => (
                      <tr key={ag._id}>
                        <td className="py-3 pr-4 font-medium">{ag.name}</td>
                        <td className="py-3 pr-4 text-muted-foreground">
                          {ag.department}
                        </td>
                        <td className="py-3 pr-4">{ag.total}</td>
                        <td className="py-3 pr-4 text-amber-600">{ag.open}</td>
                        <td className="py-3 pr-4 text-emerald-600">
                          {ag.resolved}
                        </td>
                        <td className="py-3 pr-4 font-medium">
                          {ag.resolutionRate}%
                        </td>
                        <td className="py-3">
                          {ag.avgRating ? `${ag.avgRating} / 5` : 'N/A'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        /* Reports & Export Tab */
        <Card className="shadow-sm">
          <CardHeader className="flex flex-wrap items-center justify-between gap-4 sm:flex-row">
            <div className="flex flex-wrap items-center gap-2">
              {REPORT_TYPES.map((rt) => (
                <Button
                  key={rt.id}
                  variant={reportType === rt.id ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setReportType(rt.id)}
                >
                  {rt.label}
                </Button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={!!exporting}
                onClick={() => handleExport('csv')}
              >
                <TableIcon className="mr-1.5 h-4 w-4" />
                {exporting === 'csv' ? 'Exporting...' : 'Export CSV'}
              </Button>
              <Button
                size="sm"
                disabled={!!exporting}
                onClick={() => handleExport('pdf')}
              >
                <FileText className="mr-1.5 h-4 w-4" />
                {exporting === 'pdf' ? 'Exporting...' : 'Export PDF'}
              </Button>
            </div>
          </CardHeader>

          <CardContent>
            {reportLoading ? (
              <div className="flex h-48 items-center justify-center">
                <Loader />
              </div>
            ) : !reportData || reportData.rows.length === 0 ? (
              <div className="flex h-40 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                <Download className="h-6 w-6 opacity-50" />
                No rows available for this report.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold">{reportData.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {reportData.rows.length} rows
                  </span>
                </div>
                <div className="overflow-x-auto rounded-md border">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                      <tr>
                        {reportData.columns.map((col) => (
                          <th key={col.key} className="px-3 py-2.5 font-medium">
                            {col.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {reportData.rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-muted/20">
                          {reportData.columns.map((col) => (
                            <td key={col.key} className="px-3 py-2.5">
                              {row[col.key]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
