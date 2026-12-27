import { cn } from '@/src/lib/cn';

export interface BrandMarkProps {
  className?: string;
}

/**
 * Geometric vertical-stripe coral circle emblem paired with condensed uppercase wordmark,
 * inspired by the editorial campaign reference while representing #BannerBersama.
 */
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 whitespace-nowrap shrink-0', className)}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="14" cy="14" r="13" fill="var(--emblem)" opacity="0.14" />
        <rect x="4.5" y="11" width="1.6" height="6" rx="0.8" fill="var(--emblem)" />
        <rect x="7.7" y="7.2" width="1.8" height="13.6" rx="0.9" fill="var(--emblem)" />
        <rect x="11.1" y="4.5" width="1.9" height="19" rx="0.95" fill="var(--emblem)" />
        <rect x="14.6" y="4.5" width="1.9" height="19" rx="0.95" fill="var(--emblem)" />
        <rect x="18.1" y="6.8" width="1.8" height="14.4" rx="0.9" fill="var(--emblem)" />
        <rect x="21.5" y="10.4" width="1.6" height="7.2" rx="0.8" fill="var(--emblem)" />
      </svg>
      <span className="font-display text-[21px] font-extrabold uppercase tracking-[0.015em] leading-none text-foreground">
        Banner Bersama
      </span>
    </span>
  );
}
