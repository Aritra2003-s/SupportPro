import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles, Radio, Layers } from 'lucide-react';
import DashboardPreview from './DashboardPreview';

const TRUST_HIGHLIGHTS = [
  { icon: Radio, label: 'Real-Time Ticket Tracking' },
  { icon: Sparkles, label: 'AI-Powered Assistance' },
  { icon: Layers, label: 'Unified Support Workspace' },
];

export default function HeroSection() {
  const scrollToFeatures = (e) => {
    e.preventDefault();
    const target = document.getElementById('features');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="hero"
      className="relative overflow-hidden border-b border-[var(--sp-border)] bg-[var(--sp-bg-main)] py-14 sm:py-20 lg:py-24"
    >
      {/* Subtle Violet & Cyan Ambient Lighting */}
      <div className="pointer-events-none absolute -top-28 left-1/4 h-80 w-80 rounded-full bg-[#8B5CF6]/10 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-[#22D3EE]/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Headline, Description, CTAs, Trust Highlights */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="text-center lg:col-span-6 lg:text-left"
          >
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--sp-border)] bg-[var(--sp-bg-card)] px-3.5 py-1.5 text-xs font-medium text-[#22D3EE]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI-Powered Customer Support Platform</span>
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-[var(--sp-text-main)] sm:text-5xl xl:text-[54px] xl:leading-[1.1]">
              Smarter Support.{' '}
              <span className="sp-gradient-text">Happier Customers.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[var(--sp-text-secondary)] sm:text-lg lg:mx-0">
              Transform customer support with intelligent ticket management,
              real-time collaboration, and AI-powered assistance. Everything your
              support team needs in one powerful platform.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5 lg:justify-start">
              <Link
                to="/register"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#8B5CF6] px-6 text-sm font-semibold text-white shadow-lg shadow-[#8B5CF6]/25 transition-colors hover:bg-[#7C3AED]"
              >
                Get Started Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                onClick={scrollToFeatures}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-card)] px-6 text-sm font-semibold text-[var(--sp-text-main)] transition-colors hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
              >
                Explore Features
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 border-t border-[var(--sp-border)]/70 pt-6 text-xs font-medium text-[var(--sp-text-secondary)] lg:justify-start">
              {TRUST_HIGHLIGHTS.map((item) => (
                <div key={item.label} className="inline-flex items-center gap-2">
                  <item.icon className="h-4 w-4 text-[#22D3EE]" />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right Column: Realistic Dark SupportPro Dashboard Preview */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="relative lg:col-span-6"
          >
            <DashboardPreview />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
