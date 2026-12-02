import { Link } from 'react-router-dom';
import { ShieldCheck, Headset, UserRound, Check, ArrowRight } from 'lucide-react';

const ROLES_LIST = [
  {
    role: 'ADMIN',
    title: 'Administrator',
    icon: ShieldCheck,
    accent: 'border-[#8B5CF6]/40 hover:border-[#8B5CF6]',
    badge: 'bg-[#8B5CF6]/15 text-[#8B5CF6] border-[#8B5CF6]/30',
    to: '/login/admin',
    cta: 'Admin Workspace',
    items: [
      'Manage all tickets',
      'Manage customers',
      'Manage agents',
      'View analytics',
      'Configure platform settings',
    ],
  },
  {
    role: 'AGENT',
    title: 'Support Agent',
    icon: Headset,
    accent: 'border-[#22D3EE]/40 hover:border-[#22D3EE]',
    badge: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/30',
    to: '/login/agent',
    cta: 'Agent Workspace',
    items: [
      'Manage assigned tickets',
      'Reply to customers',
      'Update statuses',
      'Add internal notes',
      'Track performance',
    ],
  },
  {
    role: 'CUSTOMER',
    title: 'Customer',
    icon: UserRound,
    accent: 'border-[#34D399]/40 hover:border-[#34D399]',
    badge: 'bg-[#34D399]/15 text-[#34D399] border-[#34D399]/30',
    to: '/login/customer',
    cta: 'Customer Portal',
    items: [
      'Create tickets',
      'Track ticket progress',
      'Communicate with agents',
      'Receive notifications',
      'View ticket history',
    ],
  },
];

export default function RolesSection() {
  return (
    <section
      id="roles"
      className="border-b border-[var(--sp-border)] bg-[var(--sp-bg-section)] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#8B5CF6]">
            Role-Based Platform
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-[var(--sp-text-main)] sm:text-4xl">
            Purpose-Built Workspaces for Every Role
          </h2>
          <p className="mt-3 text-base text-[var(--sp-text-secondary)]">
            Three strictly isolated roles—Admin, Agent, and Customer—each with
            tailored workflows and permissions.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {ROLES_LIST.map((card) => (
            <div
              key={card.role}
              className={`flex flex-col justify-between rounded-xl border bg-[var(--sp-bg-card)] p-6 transition-all duration-200 ${card.accent}`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--sp-border)] bg-[var(--sp-bg-elevated)] text-[var(--sp-text-main)]">
                    <card.icon className="h-5 w-5" />
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wider ${card.badge}`}
                  >
                    {card.role}
                  </span>
                </div>

                <h3 className="mt-5 text-xl font-bold text-[var(--sp-text-main)]">
                  {card.title}
                </h3>

                <ul className="mt-5 space-y-3">
                  {card.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2.5 text-sm text-[var(--sp-text-secondary)]"
                    >
                      <Check className="h-4 w-4 shrink-0 text-[#34D399]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                to={card.to}
                className="mt-7 inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-elevated)] text-sm font-semibold text-[var(--sp-text-main)] transition-colors hover:border-[#8B5CF6] hover:text-[#8B5CF6]"
              >
                {card.cta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
