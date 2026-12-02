import { Compass, Eye, HeartHandshake, Layers, Radio, Sparkles } from 'lucide-react';

const PILLARS = [
  {
    icon: Compass,
    title: 'Product Mission',
    description:
      'Give support teams and customers one clear, reliable workspace to resolve issues without friction.',
  },
  {
    icon: Eye,
    title: 'Vision',
    description:
      'Combine real-time human collaboration with practical AI assistance so every request gets a thoughtful response.',
  },
  {
    icon: HeartHandshake,
    title: 'Customer-First Philosophy',
    description:
      'Keep customers informed at every stage with transparent ticket statuses, history, and timely notifications.',
  },
  {
    icon: Layers,
    title: 'Why SupportPro Exists',
    description:
      'Traditional inboxes lose context across emails and spreadsheets. SupportPro unifies triage, SLA tracking, and replies.',
  },
];

export default function AboutSection() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="border-b border-[var(--sp-border)] bg-[var(--sp-bg-section)] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Left Column */}
          <div className="lg:col-span-6">
            <span className="inline-flex items-center rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#8B5CF6]">
              About SupportPro
            </span>
            <h2
              id="about-heading"
              className="mt-4 text-3xl font-bold tracking-tight text-[var(--sp-text-main)] sm:text-4xl"
            >
              Built to Make Customer Support Better.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[var(--sp-text-secondary)]">
              SupportPro is engineered to replace fragmented support workflows
              with structured ticket management, role-isolated portals, and
              real-time communication.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {PILLARS.map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-bg-card)] p-4"
                >
                  <item.icon className="h-5 w-5 text-[#22D3EE]" aria-hidden="true" />
                  <h3 className="mt-3 text-sm font-semibold text-[var(--sp-text-main)]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--sp-text-secondary)]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Product Dashboard Visual & AI/Real-time Illustration */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-[var(--sp-border)] bg-[var(--sp-bg-card)] p-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-[var(--sp-border)] pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#22D3EE]">
                    AI &amp; Real-Time Support Architecture
                  </p>
                  <h3 className="mt-1 text-base font-bold text-[var(--sp-text-main)]">
                    Unified Operations Workspace
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#22D3EE]">
                  <Radio className="h-3 w-3 animate-pulse" />
                  Socket.IO Live
                </span>
              </div>

              <div className="mt-5 space-y-3">
                <div className="rounded-xl border border-[#8B5CF6]/30 bg-[var(--sp-bg-elevated)]/70 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#8B5CF6]">
                    <Sparkles className="h-4 w-4" />
                    <span>AI Triage &amp; Reply Assistance</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--sp-text-secondary)]">
                    Summarizes ticket context, classifies priority and sentiment,
                    and drafts suggested agent responses for human review.
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-bg-elevated)]/60 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--sp-text-main)]">
                      Three Role-Isolated Workspaces
                    </span>
                    <span className="font-mono text-[#22D3EE]">ADMIN · AGENT · CUSTOMER</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--sp-text-secondary)]">
                    Strict backend authorization ensures internal notes, SLA
                    rules, and customer records stay scoped to the right role.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2.5 pt-1 text-center text-xs">
                  <div className="rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-main)] p-3">
                    <p className="font-semibold text-[#8B5CF6]">Tickets</p>
                    <p className="mt-0.5 text-[11px] text-[var(--sp-text-muted)]">
                      Queue &amp; SLA
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-main)] p-3">
                    <p className="font-semibold text-[#22D3EE]">Live Chat</p>
                    <p className="mt-0.5 text-[11px] text-[var(--sp-text-muted)]">
                      Real-Time Sync
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-main)] p-3">
                    <p className="font-semibold text-[#34D399]">Analytics</p>
                    <p className="mt-0.5 text-[11px] text-[var(--sp-text-muted)]">
                      Live Metrics
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
