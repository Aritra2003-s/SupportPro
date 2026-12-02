import { cn } from '@/lib/utils';

export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'center',
  className,
}) {
  return (
    <div
      className={cn(
        'space-y-3',
        align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl text-left',
        className
      )}
    >
      {eyebrow && (
        <span className="inline-flex items-center rounded-full border border-[#E7E9F2] bg-[#F6F7FC] px-3 py-1 text-xs font-semibold text-[#5146E5] dark:border-slate-800 dark:bg-slate-900 dark:text-[#6D5CE7]">
          {eyebrow}
        </span>
      )}
      <h2 className="text-3xl font-bold tracking-tight text-[#171B32] dark:text-white sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="text-base leading-relaxed text-[#68738A] dark:text-slate-400">
          {description}
        </p>
      )}
    </div>
  );
}
