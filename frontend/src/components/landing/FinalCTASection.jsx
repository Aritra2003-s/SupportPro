import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function FinalCTASection() {
  return (
    <section className="border-b border-[var(--sp-border)] bg-[var(--sp-bg-main)] py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-[#8B5CF6]/40 bg-gradient-to-br from-[#121C30] via-[#19253B] to-[#121C30] p-10 text-center sm:p-14">
          <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-[#8B5CF6]/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -right-16 h-48 w-48 rounded-full bg-[#22D3EE]/20 blur-3xl" />

          <h2 className="relative text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Ready to Transform Your Customer Support?
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#A1AEC3] sm:text-base">
            Create your customer account or sign in to your SupportPro workspace
            to experience real-time, AI-assisted ticket operations.
          </p>

          <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to="/register"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#8B5CF6] px-6 text-sm font-semibold text-white shadow-lg shadow-[#8B5CF6]/30 transition-colors hover:bg-[#7C3AED]"
            >
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex h-11 items-center rounded-lg border border-[#26344D] bg-[#0D1425] px-6 text-sm font-semibold text-white transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
