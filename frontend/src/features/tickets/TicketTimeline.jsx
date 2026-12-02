import { Clock } from 'lucide-react';
import { formatDateTime } from '@/utils/formatters';

export default function TicketTimeline({ activities = [] }) {
  if (activities.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No activity recorded yet.</p>
    );
  }

  return (
    <ol className="relative space-y-4 border-l border-border pl-5">
      {activities.map((item) => (
        <li key={item._id} className="relative">
          <span className="absolute -left-[25px] top-1 flex h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-background" />
          <p className="text-sm font-medium text-foreground">
            {item.description}
          </p>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            <span>{formatDateTime(item.createdAt)}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
