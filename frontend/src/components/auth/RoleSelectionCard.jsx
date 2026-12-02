import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function RoleSelectionCard({
  icon: Icon,
  title,
  description,
  ctaLabel,
  to,
  badge,
}) {
  return (
    <Link
      to={to}
      className="group flex flex-col justify-between rounded-xl border border-[var(--sp-border)] bg-[var(--sp-bg-card)] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#22D3EE]/70 hover:bg-[var(--sp-bg-elevated)] focus-visible:border-[#8B5CF6]"
    >
      <div>
        <div className="flex items-center justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 text-[#8B5CF6] transition-colors group-hover:border-[#22D3EE]/40 group-hover:bg-[#22D3EE]/15 group-hover:text-[#22D3EE]">
            <Icon className="h-5 w-5" />
          </div>
          {badge && (
            <span className="rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#8B5CF6] group-hover:border-[#22D3EE]/30 group-hover:bg-[#22D3EE]/10 group-hover:text-[#22D3EE]">
              {badge}
            </span>
          )}
        </div>

        <h2 className="mt-4 text-base font-bold text-[var(--sp-text-main)]">
          {title}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--sp-text-secondary)]">
          {description}
        </p>
      </div>

      <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B5CF6] transition-all group-hover:gap-2 group-hover:text-[#22D3EE]">
        {ctaLabel}
        <ArrowRight className="h-3.5 w-3.5" />
      </span>
    </Link>
  );
}
