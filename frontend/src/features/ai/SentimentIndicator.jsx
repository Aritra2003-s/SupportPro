import { Smile, Meh, Frown, Flame } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatLabel } from '@/utils/formatters';

const SENTIMENT_MAP = {
  positive: {
    icon: Smile,
    classes:
      'bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:bg-[#34D399]/15 dark:text-[#34D399] dark:border-[#34D399]/30',
  },
  neutral: {
    icon: Meh,
    classes:
      'bg-slate-500/10 text-slate-700 border-slate-500/20 dark:bg-[#19253B] dark:text-[#A1AEC3] dark:border-[#26344D]',
  },
  negative: {
    icon: Frown,
    classes:
      'bg-amber-500/10 text-amber-700 border-amber-500/25 dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] dark:border-[#FBBF24]/30',
  },
  frustrated: {
    icon: Flame,
    classes:
      'bg-rose-500/10 text-rose-700 border-rose-500/25 dark:bg-[#FB7185]/15 dark:text-[#FB7185] dark:border-[#FB7185]/30',
  },
};

export default function SentimentIndicator({ sentiment = 'neutral', className }) {
  const config = SENTIMENT_MAP[sentiment] || SENTIMENT_MAP.neutral;
  const Icon = config.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        config.classes,
        className
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {formatLabel(sentiment)}
    </span>
  );
}
