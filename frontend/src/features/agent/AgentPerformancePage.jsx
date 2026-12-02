import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Ticket,
  CheckCircle2,
  Clock,
  Timer,
  Star,
  ShieldCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { getAgentDashboard } from '@/api/analyticsApi';
import { formatLabel, formatRelativeTime } from '@/utils/formatters';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import StatsCard from '@/components/common/StatsCard';
import Loader from '@/components/common/Loader';

const DATE_RANGES = [
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: '90d', label: 'Last 90 Days' },
  { id: 'all', label: 'All Time' },
];

export default function AgentPerformancePage() {
  const [range, setRange] = useState('30d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await getAgentDashboard(range);
        setData(res.data?.data || {});
      } catch (err) {
        toast.error(err.message || 'Failed to load performance metrics');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [range]);

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Loader />
      </div>
    );
  }

  const stats = data?.stats || {};
  const weekly = data?.weeklyPerformance || [];
  const feedbackHistory = data?.feedbackHistory || [];
  const statusData = (data?.statusBreakdown || []).map((s) => ({
    name: formatLabel(s.name),
    count: s.count,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            My Performance & Reports
          </h1>
          <p className="text-sm text-muted-foreground">
            Metrics calculated from your actual assigned ticket records, response times, SLA compliance, and customer ratings.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-border bg-card p-1">
          {DATE_RANGES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRange(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                range === item.id
                  ? 'bg-[#8B5CF6] text-white'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatsCard
          title="Assigned Tickets"
          value={stats.total || 0}
          subtitle={`${stats.openTickets || 0} open · ${stats.inProgressTickets || 0} in progress`}
          icon={Ticket}
          iconClassName="bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/25"
        />
        <StatsCard
          title="Resolved Tickets"
          value={stats.resolvedTickets || 0}
          subtitle={`${stats.resolutionRate || 0}% resolution rate`}
          icon={CheckCircle2}
          iconClassName="bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/25"
        />
        <StatsCard
          title="Avg Response Time"
          value={`${stats.avgFirstResponseHours || 0}h`}
          subtitle="First response speed"
          icon={Clock}
          iconClassName="bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/25"
        />
        <StatsCard
          title="Avg Resolution Time"
          value={`${stats.avgResolutionHours || 0}h`}
          subtitle="Created to resolved"
          icon={Timer}
          iconClassName="bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/25"
        />
        <StatsCard
          title="SLA Compliance"
          value={`${stats.slaComplianceRate ?? 100}%`}
          subtitle={`${stats.overdueTickets || 0} currently overdue`}
          icon={ShieldCheck}
          iconClassName="bg-[#34D399]/15 text-[#34D399] border border-[#34D399]/25"
        />
        <StatsCard
          title="Customer Feedback"
          value={stats.avgRating ? `${stats.avgRating} / 5` : 'N/A'}
          subtitle={`${stats.totalRatings || 0} customer ratings`}
          icon={Star}
          iconClassName="bg-[#FBBF24]/15 text-[#FBBF24] border border-[#FBBF24]/25"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">
              Resolution Trend (Assigned vs Resolved)
            </CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            {weekly.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No recent ticket activity in this period
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weekly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#26344D" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#121C30',
                      borderColor: '#26344D',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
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

        <Card className="border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Queue Status Distribution</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            {statusData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No tickets assigned in this period
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#26344D" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#121C30',
                      borderColor: '#26344D',
                      borderRadius: '8px',
                    }}
                  />
                  <Bar dataKey="count" name="Tickets" fill="#22D3EE" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Customer Feedback History */}
      <Card className="border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Star className="h-4 w-4 text-[#FBBF24]" />
            Recent Customer Feedback
          </CardTitle>
        </CardHeader>
        <CardContent>
          {feedbackHistory.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No customer satisfaction feedback recorded for this date range.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {feedbackHistory.map((fb) => (
                <div
                  key={fb._id}
                  className="rounded-lg border border-border bg-background/50 p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#22D3EE]">
                      {fb.ticketId}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < fb.rating
                              ? 'fill-[#FBBF24] text-[#FBBF24]'
                              : 'text-muted-foreground/30'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-1 font-medium text-foreground">{fb.subject}</p>
                  {fb.feedback && (
                    <p className="mt-1 text-muted-foreground">"{fb.feedback}"</p>
                  )}
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    {fb.customerName} · {formatRelativeTime(fb.submittedAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
