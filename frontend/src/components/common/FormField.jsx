import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export default function FormField({
  label,
  name,
  type = 'text',
  error,
  hint,
  required,
  options = [],
  className,
  ...rest
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <Label htmlFor={name} className="text-foreground">
          {label}
          {required && <span className="ml-0.5 text-destructive">*</span>}
        </Label>
      )}

      {type === 'textarea' ? (
        <textarea
          id={name}
          name={name}
          className={cn(
            'w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20',
            error && 'border-destructive focus:ring-destructive/20'
          )}
          {...rest}
        />
      ) : type === 'select' ? (
        <select
          id={name}
          name={name}
          className={cn(
            'flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20',
            error && 'border-destructive'
          )}
          {...rest}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : (
        <Input
          id={name}
          name={name}
          type={type}
          className={cn(
            'rounded-lg border-border bg-background text-foreground focus-visible:ring-primary/30',
            error && 'border-destructive'
          )}
          {...rest}
        />
      )}

      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}
