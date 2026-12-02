import * as React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const Checkbox = React.forwardRef(
  ({ className, checked, onChange, label, id, ...props }, ref) => {
    const inputId = id || React.useId();
    return (
      <label
        htmlFor={inputId}
        className={cn(
          'inline-flex cursor-pointer items-center gap-2 select-none text-sm text-foreground',
          props.disabled && 'cursor-not-allowed opacity-50',
          className
        )}
      >
        <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center">
          <input
            ref={ref}
            id={inputId}
            type="checkbox"
            checked={checked}
            onChange={onChange}
            className="peer sr-only"
            {...props}
          />
          <span className="flex h-4 w-4 items-center justify-center rounded border border-border bg-background transition-colors peer-checked:border-[#8B5CF6] peer-checked:bg-[#8B5CF6] peer-focus-visible:ring-2 peer-focus-visible:ring-[#8B5CF6] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background">
            <Check className="h-3 w-3 text-white opacity-0 transition-opacity peer-checked:opacity-100" />
          </span>
          {checked && (
            <Check className="pointer-events-none absolute h-3 w-3 text-white" />
          )}
        </span>
        {label && <span className="text-xs text-[var(--sp-text-secondary)]">{label}</span>}
      </label>
    );
  }
);
Checkbox.displayName = 'Checkbox';

export { Checkbox };
