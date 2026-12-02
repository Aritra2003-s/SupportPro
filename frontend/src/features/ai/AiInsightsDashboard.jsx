import { useEffect, useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  Cpu,
  Timer,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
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
import { getAiInsights } from '@/api/aiApi';
import { formatLabel, formatRelativeTime } from '@/utils/formatters';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import StatsCard from '@/components/common/StatsCard';
import ErrorState from '@/components/common/ErrorState';
import { StatsSkeleton } from '@/components/common/Skeleton';
import {
  CHART_PALETTE,
  CHART_GRID_STROKE,
  CHART_AXIS_COLOR,
  CHART_TOOLTIP_STYLE,
} from '@/components/charts/chartTheme';

const COLORS = CHART_PALETTE;

export default function AiInsightsDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAiInsights();
      setData(res.data.data);
    } catch (err) {
      setError(err.message || 'Failed to load AI insights');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (error) {
    return (
      <ErrorState
        title="AI Insights Unavailable"
        message={error}
        onRetry={load}
      />
    );
  }

  const stats = data?.stats || {};
  const featureData = (data?.featureBreakdown || []).map((f) => ({
    name: formatLabel(f.name),
    count: f.count,
  }));
  const sentimentData = (data?.sentimentBreakdown || []).map((s) => ({
    name: formatLabel(s.name),
    value: s.value,
  }));
  const recentLogs = data?.recentLogs || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          AI Insights & Usage Logs
        </h1>
        <p className="text-sm text-muted-foreground">
          Monitor OpenAI usage, token consumption, ticket sentiment, and rate limits ({stats.dailyLimitPerUser || 100} calls/user/day).
        </p>
      </div>

      {loading ? (
        <StatsSkeleton count={4} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            title="Total AI Requests"
            value={stats.totalCalls || 0}
            subtitle={`${stats.analyzedTickets || 0} tickets triaged`}
            icon={Sparkles}
            iconClassName="bg-indigo-100 text-indigo-600"
          />
          <StatsCard
            title="Success Rate"
            value={`${stats.successRate ?? 100}%`}
            subtitle="API reliability"
            icon={CheckCircle2}
            iconClassName="bg-emerald-100 text-emerald-600"
          />
          <StatsCard
            title="Total Tokens Used"
            value={stats.totalTokens || 0}
            subtitle="OpenAI token volume"
            icon={Cpu}
            iconClassName="bg-blue-100 text-blue-600"
          />
          <StatsCard
            title="Avg Latency"
            value={`${stats.avgLatencyMs || 0}ms`}
            subtitle="Response speed"
            icon={Timer}
            iconClassName="bg-amber-100 text-amber-600"
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">AI Usage by Feature</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {featureData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No AI calls recorded yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={featureData}>
                  <CartesianGrid stroke={CHART_GRID_STROKE} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: CHART_AXIS_COLOR }} stroke={CHART_GRID_STROKE} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: CHART_AXIS_COLOR }} stroke={CHART_GRID_STROKE} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Bar dataKey="count" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-xl border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">
              Ticket Sentiment Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {sentimentData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No sentiment data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sentimentData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="45%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={3}
                  >
                    {sentimentData.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={COLORS[idx % COLORS.length]}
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
      </div>

      {/* AI Usage & Error Logs */}
      <Card className="rounded-xl border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">AI Usage & Error Logs</CardTitle>
        </CardHeader>
        <CardContent>
          {recentLogs.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No AI usage logs recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Feature</th>
                    <th className="py-2.5 pr-4 font-medium">User</th>
                    <th className="py-2.5 pr-4 font-medium">Model</th>
                    <th className="py-2.5 pr-4 font-medium">Tokens</th>
                    <th className="py-2.5 pr-4 font-medium">Latency</th>
                    <th className="py-2.5 pr-4 font-medium">Status</th>
                    <th className="py-2.5 font-medium">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {recentLogs.map((log) => (
                    <tr key={log._id}>
                      <td className="py-2.5 pr-4 font-medium text-foreground">
                        {formatLabel(log.feature)}
                      </td>
                      <td className="py-2.5 pr-4 text-muted-foreground">
                        {log.user?.name || 'System'}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs text-muted-foreground">
                        {log.model}
                      </td>
                      <td className="py-2.5 pr-4">{log.totalTokens || 0}</td>
                      <td className="py-2.5 pr-4 text-xs text-muted-foreground">
                        {log.latencyMs}ms
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge
                          variant={
                            log.status === 'success' ? 'default' : 'destructive'
                          }
                        >
                          {log.status !== 'success' && (
                            <AlertTriangle className="mr-1 h-3 w-3" />
                          )}
                          {log.status}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-xs text-muted-foreground">
                        {formatRelativeTime(log.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
