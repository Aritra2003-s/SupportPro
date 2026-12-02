import { Link } from 'react-router-dom';
import { Headphones } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Logo({ to = '/', className, textClassName }) {
  return (
    <Link
      to={to}
      className={cn('inline-flex items-center gap-2.5 focus:outline-none', className)}
      aria-label="SupportPro Home"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#22D3EE] text-white shadow-sm shadow-[#8B5CF6]/25">
        <Headphones className="h-5 w-5" />
      </div>
      <span
        className={cn(
          'text-lg font-bold tracking-tight text-foreground',
          textClassName
        )}
      >
        Support<span className="sp-gradient-text">Pro</span>
      </span>
    </Link>
  );
}
