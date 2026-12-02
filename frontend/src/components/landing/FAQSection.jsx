import { useState } from 'react';
import { Search, ChevronDown, HelpCircle } from 'lucide-react';

const FAQS = [
  {
    q: 'What is SupportPro?',
    a: 'SupportPro is an AI-powered customer support and ticket management platform built with dedicated workspaces for Administrators, Support Agents, and Customers.',
  },
  {
    q: 'How do I create a ticket?',
    a: 'Sign in to your Customer Portal (or create a free account at /register), click Create New Ticket, enter your subject, category, priority, and description, and attach any helpful files.',
  },
  {
    q: 'How can I track my ticket?',
    a: 'Open My Tickets or your Customer Dashboard to view live ticket statuses (Open, In Progress, Resolved, Closed), assigned agents, and full conversation history.',
  },
  {
    q: 'How are agents assigned?',
    a: 'Administrators can assign tickets directly from the Ticket Management queue or configure automated workflow rules to route incoming tickets to available agents.',
  },
  {
    q: 'Can I receive real-time updates?',
    a: 'Yes. SupportPro uses Socket.IO to deliver instant updates for ticket replies, assignments, status changes, and notifications without refreshing the page.',
  },
  {
    q: 'Is SupportPro AI-powered?',
    a: 'Yes. When an AI provider is configured, SupportPro assists teams with ticket classification, sentiment analysis, thread summaries, duplicate detection, and reply drafts.',
  },
  {
    q: 'How do I reset my password?',
    a: 'Go to the Login page, select your workspace, and click Forgot Password? to request a secure password reset link for your account.',
  },
  {
    q: 'How can I contact support?',
    a: 'Use the contact form directly below on this page to send an inquiry to our team, or sign in to submit a tracked support ticket.',
  },
];

export default function FAQSection() {
  const [query, setQuery] = useState('');
  const [openIndex, setOpenIndex] = useState(0);

  const filtered = FAQS.filter(
    (item) =>
      item.q.toLowerCase().includes(query.toLowerCase()) ||
      item.a.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <section
      id="help"
      aria-labelledby="faq-heading"
      className="border-b border-[var(--sp-border)] bg-[var(--sp-bg-main)] py-20"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="inline-flex items-center rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#22D3EE]">
            Help &amp; FAQ
          </span>
          <h2
            id="faq-heading"
            className="mt-4 text-3xl font-bold tracking-tight text-[var(--sp-text-main)] sm:text-4xl"
          >
            Frequently Asked Questions
          </h2>
          <p className="mt-3 text-base text-[var(--sp-text-secondary)]">
            Search common questions about tickets, workspaces, AI features, and account access.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative mt-8">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sp-text-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search FAQ questions..."
            aria-label="Search frequently asked questions"
            className="h-11 w-full rounded-xl border border-[var(--sp-border)] bg-[var(--sp-bg-card)] pl-10 pr-4 text-sm text-[var(--sp-text-main)] placeholder:text-[var(--sp-text-muted)] focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>

        {/* Accordion */}
        <div className="mt-6 space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-bg-card)] p-8 text-center">
              <HelpCircle className="mx-auto h-8 w-8 text-[var(--sp-text-muted)]" />
              <p className="mt-3 text-sm font-semibold text-[var(--sp-text-main)]">
                No matching questions found
              </p>
              <p className="mt-1 text-xs text-[var(--sp-text-secondary)]">
                Try another keyword or reach out using the contact form below.
              </p>
            </div>
          ) : (
            filtered.map((item, idx) => {
              const isOpen = openIndex === idx;
              const panelId = `faq-panel-${idx}`;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-xl border border-[var(--sp-border)] bg-[var(--sp-bg-card)]"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[var(--sp-text-main)] transition-colors hover:bg-[var(--sp-bg-elevated)]/60"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--sp-text-muted)] transition-transform ${
                        isOpen ? 'rotate-180 text-[#8B5CF6]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div
                      id={panelId}
                      className="border-t border-[var(--sp-border)] px-5 py-4 text-sm leading-relaxed text-[var(--sp-text-secondary)]"
                    >
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
