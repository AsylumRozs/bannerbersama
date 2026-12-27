import type { ReactNode } from 'react';
import { cn } from '@/src/lib/cn';

export interface SectionHeaderProps {
  kicker?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  headingLevel?: 'h1' | 'h2' | 'h3';
}

export function SectionHeader({
  kicker,
  title,
  description,
  action,
  className,
  headingLevel = 'h2',
}: SectionHeaderProps) {
  const Heading = headingLevel;
  const headingClass =
    headingLevel === 'h1'
      ? 'font-display text-[clamp(2.6rem,5vw,4.1rem)] leading-[0.98] tracking-[-0.01em] font-extrabold uppercase text-foreground'
      : headingLevel === 'h2'
        ? 'font-display text-[clamp(2rem,3.4vw,2.9rem)] leading-[1.02] tracking-[-0.005em] font-extrabold uppercase text-foreground'
        : 'font-display text-2xl leading-tight font-bold uppercase text-foreground';

  return (
    <div
      className={cn(
        'flex flex-col gap-4 md:flex-row md:items-end md:justify-between',
        className,
      )}
    >
      <div className="max-w-[64ch]">
        {kicker && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted mb-2">
            {kicker}
          </p>
        )}
        <Heading className={headingClass}>{title}</Heading>
        {description && (
          <p className="mt-3 text-[15px] md:text-base leading-relaxed text-secondary max-w-[60ch]">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
