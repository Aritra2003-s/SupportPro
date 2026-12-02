import { motion } from 'framer-motion';
import {
  Ticket,
  Radio,
  Sparkles,
  ShieldCheck,
  BarChart3,
  Bell,
  Users,
  Lock,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Ticket,
    title: 'Smart Ticket Management',
    description:
      'Create, assign, prioritize, and track customer support tickets.',
    tag: 'Core',
    accent: 'violet',
  },
  {
    icon: Radio,
    title: 'Real-Time Collaboration',
    description:
      'Connect customers and agents through instant conversations and live updates.',
    tag: 'Live',
    accent: 'cyan',
  },
  {
    icon: Sparkles,
    title: 'AI-Powered Assistant',
    description:
      'Generate ticket summaries, classify requests, and suggest helpful replies.',
    tag: 'AI',
    accent: 'cyan',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Access',
    description:
      'Dedicated workspaces for Admins, Agents, and Customers.',
    tag: 'RBAC',
    accent: 'violet',
  },
  {
    icon: BarChart3,
    title: 'Advanced Analytics',
    description:
      'Monitor ticket volume, agent performance, and resolution trends.',
    tag: 'Insights',
    accent: 'violet',
  },
  {
    icon: Bell,
    title: 'Smart Notifications',
    description:
      'Receive updates about assignments, replies, deadlines, and resolutions.',
    tag: 'Alerts',
    accent: 'cyan',
  },
  {
    icon: Users,
    title: 'Customer Management',
    description:
      'Organize customer information and complete support history.',
    tag: 'CRM',
    accent: 'violet',
  },
  {
    icon: Lock,
    title: 'Secure Platform',
    description:
      'Protect business information with authentication and role-based permissions.',
    tag: 'Security',
    accent: 'cyan',
  },
];

export default function FeaturesSection() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="border-b border-[var(--sp-border)] bg-[var(--sp-bg-section)] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4 }}
          className="mx-auto max-w-2xl text-center"
        >
          <span className="inline-flex items-center rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#8B5CF6]">
            Features
          </span>
          <h2
            id="features-heading"
            className="mt-4 text-3xl font-bold tracking-tight text-[var(--sp-text-main)] sm:text-4xl"
          >
            Everything You Need to Deliver Exceptional Support
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--sp-text-secondary)]">
            One intelligent platform to manage conversations, streamline
            workflows, and improve customer satisfaction.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, idx) => {
            const isCyan = f.accent === 'cyan';
            return (
              <motion.article
                key={f.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: idx * 0.04 }}
                className={`group relative flex flex-col justify-between rounded-xl border border-[var(--sp-border)] bg-[var(--sp-bg-card)] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--sp-bg-elevated)] ${
                  isCyan
                    ? 'hover:border-[#22D3EE]/60'
                    : 'hover:border-[#8B5CF6]/60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-colors ${
                        isCyan
                          ? 'border-[#22D3EE]/25 bg-[#22D3EE]/10 text-[#22D3EE]'
                          : 'border-[#8B5CF6]/25 bg-[#8B5CF6]/10 text-[#8B5CF6]'
                      }`}
                    >
                      <f.icon className="h-5 w-5" aria-hidden="true" />
                    </div>

                    {/* Small accent element */}
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        isCyan
                          ? 'border-[#22D3EE]/25 bg-[#22D3EE]/10 text-[#22D3EE]'
                          : 'border-[#8B5CF6]/25 bg-[#8B5CF6]/10 text-[#8B5CF6]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isCyan ? 'bg-[#22D3EE]' : 'bg-[#8B5CF6]'
                        }`}
                      />
                      {f.tag}
                    </span>
                  </div>

                  <h3 className="mt-5 text-base font-semibold text-[var(--sp-text-main)]">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--sp-text-secondary)]">
                    {f.description}
                  </p>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
