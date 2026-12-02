import * as React from 'react';
import { cva } from 'class-variance-authority';
import { Info, CheckCircle2, AlertTriangle, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

const alertVariants = cva(
  'relative flex w-full items-start gap-3 rounded-xl border p-4 text-sm transition-colors',
  {
    variants: {
      variant: {
        default: 'border-border bg-card text-foreground',
        info: 'border-[#38BDF8]/30 bg-[#38BDF8]/10 text-[#38BDF8]',
        success: 'border-[#34D399]/30 bg-[#34D399]/10 text-[#34D399]',
        warning: 'border-[#FBBF24]/30 bg-[#FBBF24]/10 text-[#FBBF24]',
        danger: 'border-[#FB7185]/30 bg-[#FB7185]/10 text-[#FB7185]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

const ICONS = {
  default: Info,
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: AlertCircle,
};

const Alert = React.forwardRef(
  ({ className, variant = 'default', title, children, ...props }, ref) => {
    const Icon = ICONS[variant] || Info;
    return (
      <div
        ref={ref}
        role="alert"
        className={cn(alertVariants({ variant }), className)}
        {...props}
      >
        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="min-w-0 flex-1 space-y-1">
          {title && <h5 className="font-semibold leading-none">{title}</h5>}
          {children && (
            <div className="text-xs leading-relaxed opacity-90">{children}</div>
          )}
        </div>
      </div>
    );
  }
);
Alert.displayName = 'Alert';

export { Alert, alertVariants };
