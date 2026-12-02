import {
  Ticket,
  Clock,
  CheckCircle2,
  Users,
  Activity,
  TrendingUp,
} from 'lucide-react';

const METRICS = [
  { label: 'Total Tickets', value: '1,284', accent: 'text-[#8B5CF6]', icon: Ticket },
  { label: 'Open Tickets', value: '64', accent: 'text-[#38BDF8]', icon: Clock },
  { label: 'Resolved', value: '1,192', accent: 'text-[#34D399]', icon: CheckCircle2 },
  { label: 'Active Agents', value: '18', accent: 'text-[#22D3EE]', icon: Users },
];

const RECENT_TICKETS = [
  {
    id: 'TKT-2409',
    subject: 'SSO SAML token refresh failing on Chrome',
    priority: 'Urgent',
    priorityDot: 'bg-[#FB7185]',
    priorityText: 'text-[#FB7185]',
    status: 'In Progress',
  },
  {
    id: 'TKT-2408',
    subject: 'Webhook retry policy configuration',
    priority: 'High',
    priorityDot: 'bg-[#FBBF24]',
    priorityText: 'text-[#FBBF24]',
    status: 'Open',
  },
  {
    id: 'TKT-2407',
    subject: 'Export monthly SLA compliance report',
    priority: 'Low',
    priorityDot: 'bg-[#34D399]',
    priorityText: 'text-[#34D399]',
    status: 'Resolved',
  },
];

const TREND_BARS = [42, 58, 51, 74, 68, 86, 92, 79, 88, 96];

export default function DashboardPreview() {
  return (
    <div className="relative">
      {/* Subtle Violet & Cyan Backlight */}
      <div className="pointer-events-none absolute -inset-3 rounded-3xl bg-gradient-to-tr from-[#8B5CF6]/20 via-transparent to-[#22D3EE]/20 blur-2xl" />

      <div className="relative overflow-hidden rounded-2xl border border-[var(--sp-border)] bg-[var(--sp-bg-section)] shadow-2xl shadow-black/40">
        {/* Window Chrome */}
        <div className="flex items-center justify-between border-b border-[var(--sp-border)] bg-[var(--sp-bg-card)] px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FB7185]/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#FBBF24]/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#34D399]/80" />
            <span className="ml-2 rounded border border-[var(--sp-border)] bg-[var(--sp-bg-main)] px-2 py-0.5 font-mono text-[10px] text-[var(--sp-text-muted)]">
              supportpro.io/workspace
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#22D3EE]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#22D3EE]" />
            <span>Live</span>
          </div>
        </div>

        {/* Workspace Content */}
        <div className="space-y-3.5 p-4">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {METRICS.map((m) => (
              <div
                key={m.label}
                className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-bg-card)] p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--sp-text-muted)]">
                    {m.label}
                  </span>
                  <m.icon className={`h-3.5 w-3.5 ${m.accent}`} />
                </div>
                <p className="mt-1.5 text-lg font-bold text-[var(--sp-text-main)]">
                  {m.value}
                </p>
              </div>
            ))}
          </div>

          {/* Ticket Trend Chart */}
          <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-bg-card)] p-3.5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[var(--sp-text-main)]">
                  Ticket Resolution Trend
                </p>
                <p className="text-[11px] text-[var(--sp-text-muted)]">
                  Last 10 days throughput
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#34D399]/30 bg-[#34D399]/10 px-2 py-0.5 text-[10px] font-semibold text-[#34D399]">
                <TrendingUp className="h-3 w-3" />
                98.4% SLA
              </span>
            </div>

            <div className="mt-3 flex h-24 items-end gap-1.5">
              {TREND_BARS.map((height, idx) => (
                <div
                  key={idx}
                  className="flex-1 rounded-t bg-gradient-to-t from-[#8B5CF6]/75 to-[#22D3EE]/85"
                  style={{ height: `${height}%` }}
                />
              ))}
            </div>
          </div>

          {/* Recent Tickets with Priority Indicators + Live Activity */}
          <div className="grid gap-3 sm:grid-cols-12">
            <div className="space-y-2 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-bg-card)] p-3.5 sm:col-span-7">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-text-muted)]">
                Recent Tickets
              </p>
              <div className="space-y-1.5">
                {RECENT_TICKETS.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--sp-border)]/70 bg-[var(--sp-bg-elevated)]/60 px-2.5 py-2 text-[11px]"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="font-mono font-semibold text-[#22D3EE]">
                        {t.id}
                      </span>
                      <span className="truncate text-[var(--sp-text-main)]">
                        {t.subject}
                      </span>
                    </div>
                    <span className={`inline-flex shrink-0 items-center gap-1 font-medium ${t.priorityText}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${t.priorityDot}`} />
                      {t.priority}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-bg-card)] p-3.5 sm:col-span-5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sp-text-muted)]">
                  Live Activity
                </p>
                <Activity className="h-3.5 w-3.5 text-[#8B5CF6]" />
              </div>
              <div className="space-y-2 text-[11px]">
                <div className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#22D3EE]" />
                  <p className="text-[var(--sp-text-secondary)]">
                    Agent Priya assigned <span className="font-mono text-[#22D3EE]">TKT-2409</span>
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#34D399]" />
                  <p className="text-[var(--sp-text-secondary)]">
                    <span className="font-mono text-[#34D399]">TKT-2407</span> resolved
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8B5CF6]" />
                  <p className="text-[var(--sp-text-secondary)]">
                    AI drafted reply for <span className="font-mono text-[var(--sp-text-main)]">TKT-2408</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
