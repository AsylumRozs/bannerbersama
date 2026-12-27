import type { ReactNode } from 'react';
import { cn } from '@/src/lib/cn';

export interface ArcDividerProps {
  className?: string;
}

export function ArcDivider({ className }: ArcDividerProps) {
  return <hr className={cn('border-0 border-t border-border', className)} />;
}

export interface ArcCalloutProps {
  tone?: 'neutral' | 'success' | 'warning' | 'danger';
  title: string;
  children: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<ArcCalloutProps['tone']>, string> = {
  neutral: 'bg-surface-muted border-border text-foreground',
  success: 'bg-success-subtle border-success/25 text-success',
  warning: 'bg-warning-subtle border-warning/25 text-warning',
  danger: 'bg-danger-subtle border-danger/25 text-danger',
};

/**
 * Quiet full-perimeter bordered callout panel (no thick left accent stripes).
 */
export function ArcCallout({
  tone = 'neutral',
  title,
  children,
  className,
}: ArcCalloutProps) {
  return (
    <div
      className={cn(
        'border rounded-[var(--radius-panel)] p-5',
        TONE_CLASSES[tone],
        className,
      )}
    >
      <p className="text-sm font-semibold">{title}</p>
      <div className="mt-1.5 text-[14px] leading-relaxed text-secondary">{children}</div>
    </div>
  );
}
