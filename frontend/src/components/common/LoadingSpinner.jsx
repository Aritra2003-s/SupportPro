import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const SIZES = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-9 w-9',
};

export default function LoadingSpinner({
  size = 'md',
  label,
  fullPage = false,
  className,
}) {
  const content = (
    <div className={cn('inline-flex flex-col items-center justify-center gap-2', className)}>
      <Loader2 className={cn('animate-spin text-[#8B5CF6]', SIZES[size] || SIZES.md)} />
      {label && <span className="text-xs font-medium text-muted-foreground">{label}</span>}
    </div>
  );

  if (fullPage) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background">
        {content}
      </div>
    );
  }

  return content;
}
