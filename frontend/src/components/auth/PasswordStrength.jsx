import { cn } from '@/lib/utils';

const getStrength = (password = '') => {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
};

const LABELS = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
const COLORS = [
  'bg-slate-200 dark:bg-slate-800',
  'bg-red-500',
  'bg-amber-500',
  'bg-blue-500',
  'bg-emerald-500',
];

export default function PasswordStrength({ password = '' }) {
  if (!password) return null;
  const score = getStrength(password);

  return (
    <div className="space-y-1">
      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((step) => (
          <div
            key={step}
            className={cn(
              'h-1.5 rounded-full transition-colors',
              score >= step ? COLORS[score] : 'bg-slate-200 dark:bg-slate-800'
            )}
          />
        ))}
      </div>
      <p className="text-[11px] font-medium text-muted-foreground">
        Password strength: <span className="text-foreground">{LABELS[score]}</span>
      </p>
    </div>
  );
}
