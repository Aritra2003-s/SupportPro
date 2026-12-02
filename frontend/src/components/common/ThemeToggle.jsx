import { Sun, Moon } from 'lucide-react';
import { useTheme } from '@/providers/ThemeProvider';
import { cn } from '@/lib/utils';

export default function ThemeToggle({ className }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--sp-border)] bg-[var(--sp-bg-card)] text-[var(--sp-text-secondary)] transition-colors hover:border-[#8B5CF6]/50 hover:bg-[var(--sp-bg-elevated)] hover:text-[var(--sp-text-main)]',
        className
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-[#FBBF24]" />
      ) : (
        <Moon className="h-4 w-4 text-[#8B5CF6]" />
      )}
    </button>
  );
}
