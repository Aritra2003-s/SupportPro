import { cn } from '@/lib/utils';
import { formatLabel, getStatusColor } from '@/utils/formatters';

export default function StatusBadge({ status, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        getStatusColor(status),
        className
      )}
    >
      {formatLabel(status)}
    </span>
  );
}
