import { Link } from 'react-router-dom';
import { Check, Sparkles } from 'lucide-react';

export const PRICING_PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: '₹0',
    period: '/month',
    description: 'Essential ticketing and self-service for getting started.',
    recommended: false,
    cta: 'Get Started Free',
    to: '/register',
    features: [
      'Basic ticket management',
      'Customer portal',
      'Basic notifications',
      'Standard support',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '₹999',
    period: '/month',
    description: 'For growing teams needing analytics, collaboration, and AI tools.',
    recommended: true,
    badge: 'Recommended',
    cta: 'Get Started Free',
    to: '/register',
    features: [
      'Advanced ticket management',
      'Team collaboration',
      'Analytics',
      'AI assistance where configured',
      'Priority support',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 'Custom pricing',
    period: '',
    description: 'Tailored workflows, integrations, and governance for larger teams.',
    recommended: false,
    cta: 'Contact Sales',
    to: '#contact',
    features: [
      'Advanced access management',
      'Custom workflows',
      'Advanced reporting',
      'Enterprise integrations',
      'Dedicated support',
    ],
  },
];

export default function PricingSection({ plans = PRICING_PLANS }) {
  const scrollToContact = (e) => {
    e.preventDefault();
    const el = document.getElementById('contact');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      className="border-b border-[var(--sp-border)] bg-[var(--sp-bg-main)] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#22D3EE]">
            Pricing
          </span>
          <h2
            id="pricing-heading"
            className="mt-4 text-3xl font-bold tracking-tight text-[var(--sp-text-main)] sm:text-4xl"
          >
            Simple Plans. Powerful Support.
          </h2>
          <p className="mt-3 text-base text-[var(--sp-text-secondary)]">
            Transparent plans designed for teams of every size.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`relative flex flex-col justify-between rounded-xl border p-7 transition-all ${
                plan.recommended
                  ? 'border-[#8B5CF6] bg-[var(--sp-bg-elevated)] shadow-xl shadow-[#8B5CF6]/10'
                  : 'border-[var(--sp-border)] bg-[var(--sp-bg-card)]'
              }`}
            >
              {plan.recommended && plan.badge && (
                <span className="absolute -top-3 right-6 inline-flex items-center gap-1 rounded-full bg-[#8B5CF6] px-3 py-1 text-[11px] font-semibold text-white shadow-sm">
                  <Sparkles className="h-3 w-3" />
                  {plan.badge}
                </span>
              )}

              <div>
                <h3 className="text-lg font-bold text-[var(--sp-text-main)]">
                  {plan.name}
                </h3>
                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold tracking-tight text-[var(--sp-text-main)] sm:text-4xl">
                    {plan.price}
                  </span>
                  {plan.period && (
                    <span className="text-sm text-[var(--sp-text-muted)]">
                      {plan.period}
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[var(--sp-text-secondary)]">
                  {plan.description}
                </p>

                <ul className="mt-6 space-y-3 border-t border-[var(--sp-border)] pt-6">
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2.5 text-sm text-[var(--sp-text-secondary)]"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {plan.to.startsWith('#') ? (
                <a
                  href={plan.to}
                  onClick={scrollToContact}
                  className="mt-8 inline-flex h-10 items-center justify-center rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-main)] text-sm font-semibold text-[var(--sp-text-main)] transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]"
                >
                  {plan.cta}
                </a>
              ) : (
                <Link
                  to={plan.to}
                  className={`mt-8 inline-flex h-10 items-center justify-center rounded-lg text-sm font-semibold transition-colors ${
                    plan.recommended
                      ? 'bg-[#8B5CF6] text-white hover:bg-[#7C3AED]'
                      : 'border border-[var(--sp-border)] bg-[var(--sp-bg-main)] text-[var(--sp-text-main)] hover:border-[#8B5CF6] hover:text-[#8B5CF6]'
                  }`}
                >
                  {plan.cta}
                </Link>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
