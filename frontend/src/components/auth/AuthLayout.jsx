import { Link, Outlet } from 'react-router-dom';
import { Headphones, ShieldCheck, Sparkles, MessagesSquare, ArrowLeft } from 'lucide-react';
import Logo from '@/components/common/Logo';
import ThemeToggle from '@/components/common/ThemeToggle';

export default function AuthLayout() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--sp-bg-main)] text-[var(--sp-text-main)]">
      <div className="pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-[#8B5CF6]/10 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 h-96 w-96 rounded-full bg-[#22D3EE]/10 blur-3xl" />

      {/* Top Bar */}
      <header className="relative z-10 mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo />
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            to="/#help"
            className="text-xs font-medium text-[var(--sp-text-secondary)] transition-colors hover:text-[#22D3EE]"
          >
            Help
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-card)] px-3.5 py-1.5 text-xs font-semibold text-[var(--sp-text-main)] transition-colors hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>
      </header>

      {/* Two-Column Desktop Auth Workspace */}
      <main className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 pt-6 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        {/* Left Branding Column */}
        <section className="hidden space-y-6 lg:col-span-5 lg:block">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#22D3EE]/30 bg-[var(--sp-bg-card)] px-3.5 py-1 text-xs font-semibold text-[#22D3EE]">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Powered Support Workspace
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-[var(--sp-text-main)]">
            Smarter Support.{' '}
            <span className="sp-gradient-text">
              Happier Customers.
            </span>
          </h1>

          <p className="text-sm leading-relaxed text-[var(--sp-text-secondary)]">
            SupportPro connects Admins, Support Agents, and Customers in one
            secure, real-time ticketing workspace backed by MongoDB and Socket.IO.
          </p>

          <div className="space-y-3 pt-2">
            {[
              {
                icon: ShieldCheck,
                title: 'Strict Three-Role Access Control',
                desc: 'Backend-verified permissions for ADMIN, AGENT, and CUSTOMER.',
              },
              {
                icon: MessagesSquare,
                title: 'Real-Time Ticket Conversations',
                desc: 'Live replies, internal staff notes, and instant notifications.',
              },
              {
                icon: Headphones,
                title: 'AI Triage & SLA Automation',
                desc: 'Smart summaries, priority suggestions, and SLA tracking.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-bg-card)] p-3.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 text-[#8B5CF6]">
                  <item.icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[var(--sp-text-main)]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--sp-text-secondary)]">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Subtle Mini Dashboard Illustration */}
          <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-bg-section)] p-4 shadow-lg">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[var(--sp-text-main)]">
                Live Workspace Snapshot
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#22D3EE]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#22D3EE]" />
                Socket.IO Ready
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-card)] p-2">
                <p className="text-[10px] text-[var(--sp-text-muted)]">Admins</p>
                <p className="mt-0.5 text-xs font-bold text-[#8B5CF6]">Operations</p>
              </div>
              <div className="rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-card)] p-2">
                <p className="text-[10px] text-[var(--sp-text-muted)]">Agents</p>
                <p className="mt-0.5 text-xs font-bold text-[#22D3EE]">Live Queue</p>
              </div>
              <div className="rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-card)] p-2">
                <p className="text-[10px] text-[var(--sp-text-muted)]">Customers</p>
                <p className="mt-0.5 text-xs font-bold text-[#34D399]">Self-Service</p>
              </div>
            </div>
          </div>
        </section>

        {/* Right Auth Content */}
        <section className="flex justify-center lg:col-span-7 lg:justify-end">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
