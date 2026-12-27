import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/src/hooks/useTheme';
import { cn } from '@/src/lib/cn';
import { arcMotion } from '@/src/lib/motion-tokens';

export interface ThemeToggleProps {
  className?: string;
}

/**
 * Compact flat outline Lucide toggle for switching between light and dark mode.
 */
export function ThemeToggle({ className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
      title={isDark ? 'Mode terang' : 'Mode gelap'}
      className={cn(
        'inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-[var(--radius-control)] border border-border bg-surface text-foreground hover:bg-surface-muted shrink-0 cursor-pointer',
        arcMotion.transition.control,
        className,
      )}
    >
      {isDark ? (
        <Sun size={17} strokeWidth={1.85} aria-hidden="true" />
      ) : (
        <Moon size={17} strokeWidth={1.85} aria-hidden="true" />
      )}
    </button>
  );
}
