import { motion } from 'framer-motion';
import { UserPlus, FilePlus2, Headset, CheckCircle2 } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    icon: UserPlus,
    title: 'Create an Account',
    description: 'Customers register and access their support workspace.',
  },
  {
    step: '02',
    icon: FilePlus2,
    title: 'Submit a Ticket',
    description: 'Customers describe their problems and submit support requests.',
  },
  {
    step: '03',
    icon: Headset,
    title: 'Connect with an Agent',
    description: 'Admin assigns the ticket and agents communicate with customers.',
  },
  {
    step: '04',
    icon: CheckCircle2,
    title: 'Resolve and Improve',
    description: 'Customers receive updates, track progress, and provide feedback.',
  },
];

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="border-b border-[var(--sp-border)] bg-[var(--sp-bg-main)] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4 }}
          className="mx-auto max-w-2xl text-center"
        >
          <span className="inline-flex items-center rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#22D3EE]">
            How It Works
          </span>
          <h2
            id="how-it-works-heading"
            className="mt-4 text-3xl font-bold tracking-tight text-[var(--sp-text-main)] sm:text-4xl"
          >
            From Customer Request to Resolution
          </h2>
          <p className="mt-3 text-base text-[var(--sp-text-secondary)]">
            Four clear steps connecting customers, support agents, and
            administrators.
          </p>
        </motion.div>

        {/* Timeline Wrapper: Vertical on mobile/tablet, Horizontal on desktop */}
        <div className="relative mt-14">
          {/* Desktop horizontal connector line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-6 hidden h-px bg-gradient-to-r from-[#8B5CF6]/50 via-[#22D3EE]/60 to-[#34D399]/50 lg:block"
          />

          {/* Mobile/tablet vertical connector line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-6 left-6 top-6 w-px bg-gradient-to-b from-[#8B5CF6]/50 via-[#22D3EE]/60 to-[#34D399]/50 lg:hidden"
          />

          <ol className="grid gap-6 lg:grid-cols-4">
            {STEPS.map((item, idx) => (
              <motion.li
                key={item.step}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: idx * 0.08 }}
                className="relative flex gap-4 pl-14 lg:flex-col lg:items-center lg:pl-0 lg:text-center"
              >
                {/* Step Number Node */}
                <div className="absolute left-0 top-0 z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#8B5CF6]/50 bg-[var(--sp-bg-card)] font-mono text-sm font-bold text-[#22D3EE] shadow-sm lg:static">
                  {item.step}
                </div>

                {/* Step Card */}
                <div className="w-full flex-1 rounded-xl border border-[var(--sp-border)] bg-[var(--sp-bg-card)] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#8B5CF6]/50 hover:bg-[var(--sp-bg-elevated)]">
                  <div className="flex items-center gap-3 lg:justify-center">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#8B5CF6]/25 bg-[#8B5CF6]/10 text-[#8B5CF6]">
                      <item.icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-semibold text-[var(--sp-text-main)]">
                      {item.title}
                    </h3>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--sp-text-secondary)]">
                    {item.description}
                  </p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
