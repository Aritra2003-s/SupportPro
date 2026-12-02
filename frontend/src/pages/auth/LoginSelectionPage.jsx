import { Link } from 'react-router-dom';
import { Headphones, Sparkles } from 'lucide-react';
import RoleSelectionGrid from '@/components/auth/RoleSelectionGrid';

export default function LoginSelectionPage() {
  return (
    <div className="w-full space-y-6">
      <div className="space-y-2.5 text-center">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#22D3EE]/30 bg-[var(--sp-bg-card)] px-3 py-1 text-xs font-medium text-[#22D3EE]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Role-Based Workspace Access</span>
        </div>
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/15 text-[#8B5CF6]">
          <Headphones className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--sp-text-main)] sm:text-3xl">
          Welcome Back to SupportPro
        </h1>
        <p className="text-sm text-[var(--sp-text-secondary)] sm:text-base">
          Choose your workspace to continue.
        </p>
      </div>

      <RoleSelectionGrid />

      <div className="rounded-xl border border-[var(--sp-border)] bg-[var(--sp-bg-card)] px-4 py-3 text-center text-sm text-[var(--sp-text-secondary)]">
        Don&apos;t have an account?{' '}
        <Link
          to="/register"
          className="font-semibold text-[#8B5CF6] transition-colors hover:text-[#22D3EE] hover:underline"
        >
          Create an account
        </Link>
      </div>
    </div>
  );
}
