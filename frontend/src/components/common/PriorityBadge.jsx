import { cn } from '@/lib/utils';
import { formatLabel, getPriorityColor } from '@/utils/formatters';

export default function PriorityBadge({ priority, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        getPriorityColor(priority),
        className
      )}
    >
      {formatLabel(priority)}
    </span>
  );
}
