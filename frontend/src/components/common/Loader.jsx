import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Loader({ size = 'default', className }) {
  const sizeClasses = {
    sm: 'h-5 w-5',
    default: 'h-8 w-8',
    lg: 'h-12 w-12',
  };

  return (
    <div className={cn('flex min-h-[200px] items-center justify-center', className)}>
      <Loader2
        className={cn('animate-spin text-primary', sizeClasses[size] || sizeClasses.default)}
      />
    </div>
  );
}
