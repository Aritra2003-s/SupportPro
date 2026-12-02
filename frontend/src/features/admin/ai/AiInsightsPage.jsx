import { useCallback, useEffect, useState } from 'react';
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Users,
  Smile,
  Lightbulb,
  RefreshCw,
  Clock,
  Cpu,
} from 'lucide-react';
import { getAiInsights } from '@/api/aiApi';
import { getAdminDashboard, getCategoryAnalytics, getAdvancedAnalytics } from '@/api/analyticsApi';
import * as adminApi from '@/api/adminApi';
import { formatDateTime, formatLabel } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Loader from '@/components/common/Loader';
import ErrorState from '@/components/common/ErrorState';

export default function AiInsightsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [aiStats, setAiStats] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [categories, setCategories] = useState([]);
  const [advanced, setAdvanced] = useState(null);

  const loadInsights = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [aiRes, dashRes, catRes, advRes, intRes] = await Promise.all([
        getAiInsights(),
        getAdminDashboard('30d'),
        getCategoryAnalytics(),
        getAdvancedAnalytics('30d'),
        adminApi.getIntegrationsStatus().catch(() => ({ data: { data: { integrations: [] } } })),
      ]);

      setAiStats(aiRes.data?.data || {});
      setDashboard(dashRes.data?.data || {});
      setCategories(catRes.data?.data?.categories || []);
      setAdvanced(advRes.data?.data || {});

      const integrations = intRes.data?.data?.integrations || [];
      const openai = integrations.find((i) => i.id === 'openai');
      setAiConfigured(Boolean(openai?.configured));
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || 'Failed to load operational insights');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInsights();
  }, [loadInsights]);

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
        title="AI Insights Unavailable"
        message={error}
        onRetry={loadInsights}
      />
    );
  }

  const stats = dashboard?.stats || {};
  const smartInsights = dashboard?.smartInsights || [];
  const agentPerf = dashboard?.agentPerformance || [];
  const sentimentData = aiStats?.sentimentBreakdown || [];
  const slaPerf = advanced?.slaPerformance || {};
  const topCategories = [...categories].sort((a, b) => (b.count || 0) - (a.count || 0)).slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Operational &amp; AI Insights
          </h1>
          <p className="text-sm text-muted-foreground">
            Calculated operational metrics paired with AI triage intelligence when configured.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5 text-[#22D3EE]" />
              Updated {formatDateTime(lastUpdated)}
            </span>
          )}
          <Button variant="outline" size="sm" onClick={loadInsights}>
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Graceful Unavailable State if AI Provider Not Configured */}
      {!aiConfigured && (
        <Alert variant="warning" title="AI Provider Not Configured">
          OpenAI API credentials are not configured on the backend. Calculated
          operational metrics from MongoDB are shown below, while live AI-generated
          recommendations will activate once an AI key is configured.
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Ticket Trends (Calculated) */}
        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-[#8B5CF6]" />
              Ticket Trends
            </CardTitle>
            <Badge variant="cyan">Calculated Metric</Badge>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-muted-foreground">
              Total tickets in 30d window:{' '}
              <span className="font-semibold text-foreground">{stats.totalTickets ?? 0}</span>
            </p>
            <p className="text-muted-foreground">
              Active backlog:{' '}
              <span className="font-semibold text-[#FBBF24]">
                {(stats.openTickets || 0) + (stats.inProgressTickets || 0)}
              </span>{' '}
              ({stats.unassignedTickets ?? 0} unassigned)
            </p>
            <p className="text-muted-foreground">
              Average resolution time:{' '}
              <span className="font-semibold text-[#22D3EE]">
                {stats.avgResolutionHours ?? 0}h
              </span>
            </p>
          </CardContent>
        </Card>

        {/* 2. Repeated Customer Complaints (Calculated) */}
        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-[#FBBF24]" />
              Top Issue Categories
            </CardTitle>
            <Badge variant="cyan">Calculated Metric</Badge>
          </CardHeader>
          <CardContent>
            {topCategories.length === 0 ? (
              <p className="text-sm text-muted-foreground">No categorized tickets yet.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {topCategories.map((c) => (
                  <li
                    key={c._id || c.name}
                    className="flex items-center justify-between rounded-lg border border-border bg-[var(--sp-bg-elevated)]/50 px-3 py-2"
                  >
                    <span className="font-medium text-foreground">{c.name}</span>
                    <span className="font-mono font-semibold text-[#22D3EE]">
                      {c.count} ticket(s)
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* 3. Priority Recommendations */}
        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-[#8B5CF6]" />
              Priority &amp; Queue Recommendations
            </CardTitle>
            <Badge variant="cyan">Calculated Metric</Badge>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {smartInsights.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No urgent queue anomalies detected.
              </p>
            ) : (
              smartInsights.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-border bg-[var(--sp-bg-elevated)]/50 p-3"
                >
                  <p className="font-semibold text-foreground">{item.title}</p>
                  <p className="mt-1 text-muted-foreground">{item.detail}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* 4. Workload Observations (Calculated) */}
        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-[#22D3EE]" />
              Workload Observations
            </CardTitle>
            <Badge variant="cyan">Calculated Metric</Badge>
          </CardHeader>
          <CardContent>
            {agentPerf.length === 0 ? (
              <p className="text-sm text-muted-foreground">No agent workload records yet.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {agentPerf.slice(0, 5).map((ag) => (
                  <li
                    key={ag._id}
                    className="flex items-center justify-between rounded-lg border border-border bg-[var(--sp-bg-elevated)]/50 px-3 py-2"
                  >
                    <span className="font-medium text-foreground">{ag.name}</span>
                    <span className="text-muted-foreground">
                      <strong className="text-[#FBBF24]">{ag.open}</strong> active ·{' '}
                      <strong className="text-[#34D399]">{ag.resolved}</strong> resolved
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* 5. Sentiment Trends (Calculated) */}
        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Smile className="h-4 w-4 text-[#34D399]" />
              Sentiment Trends
            </CardTitle>
            <Badge variant="cyan">Calculated Metric</Badge>
          </CardHeader>
          <CardContent>
            {sentimentData.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No ticket sentiment classifications recorded yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {sentimentData.map((s) => (
                  <div
                    key={s.name}
                    className="rounded-lg border border-border bg-[var(--sp-bg-elevated)]/60 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-foreground">
                      {formatLabel(s.name)}:
                    </span>{' '}
                    <span className="font-mono font-semibold text-[#22D3EE]">
                      {s.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 6. Resolution Improvement Suggestions (AI-Generated vs Calculated SLA) */}
        <Card className="border-[#8B5CF6]/30 bg-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Lightbulb className="h-4 w-4 text-[#8B5CF6]" />
              Resolution &amp; AI Triage Summary
            </CardTitle>
            <Badge variant={aiConfigured ? 'default' : 'warning'}>
              {aiConfigured ? 'AI-Generated + Telemetry' : 'AI Unavailable'}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-border bg-[var(--sp-bg-elevated)]/50 p-3">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Cpu className="h-4 w-4 text-[#8B5CF6]" />
                AI Triage Requests Logged
              </span>
              <span className="font-mono font-semibold text-foreground">
                {aiStats?.stats?.totalCalls || 0} ({aiStats?.stats?.analyzedTickets || 0} tickets)
              </span>
            </div>
            <div className="rounded-lg border border-border bg-[var(--sp-bg-elevated)]/50 p-3 text-muted-foreground">
              SLA compliance is currently{' '}
              <strong className="text-foreground">{slaPerf.complianceRate ?? 100}%</strong> with{' '}
              <strong className="text-[#FB7185]">{slaPerf.breachedCount || 0}</strong> breached
              ticket(s).{' '}
              {aiConfigured
                ? 'Open any ticket in Ticket Management to run AI triage or generate draft replies.'
                : 'Configure an OpenAI API key in backend environment settings to enable automated AI reply & resolution recommendations.'}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
