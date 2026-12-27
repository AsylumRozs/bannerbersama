import type { ButtonHTMLAttributes, AnchorHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from '@/src/lib/cn';
import { arcMotion } from '@/src/lib/motion-tokens';

export type ArcButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
export type ArcButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_CLASSES: Record<ArcButtonVariant, string> = {
  primary:
    'bg-accent text-accent-foreground hover:bg-accent-strong border border-transparent',
  secondary:
    'bg-surface-muted text-foreground hover:bg-surface-warm border border-transparent',
  outline:
    'bg-surface text-foreground hover:bg-surface-muted border border-border-strong',
  ghost:
    'bg-transparent text-secondary hover:text-foreground hover:bg-surface-muted border border-transparent',
};

const SIZE_CLASSES: Record<ArcButtonSize, string> = {
  sm: 'min-h-[38px] px-4 py-2 text-[12px]',
  md: 'min-h-[44px] px-6 py-2.5 text-[13px]',
  lg: 'min-h-[52px] px-7 py-3 text-[13px] uppercase tracking-[0.07em]',
};

function getButtonClasses(variant: ArcButtonVariant, size: ArcButtonSize, className?: string) {
  return cn(
    'inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed rounded-full',
    arcMotion.transition.control,
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  );
}

export interface ArcButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ArcButtonVariant;
  size?: ArcButtonSize;
  children: ReactNode;
}

/**
 * Arc UI-aligned Button primitive backed by CSS design tokens.
 */
export function ArcButton({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  children,
  ...props
}: ArcButtonProps) {
  return (
    <button type={type} className={getButtonClasses(variant, size, className)} {...props}>
      {children}
    </button>
  );
}

export interface ArcLinkButtonProps extends LinkProps {
  variant?: ArcButtonVariant;
  size?: ArcButtonSize;
  children: ReactNode;
}

export function ArcLinkButton({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ArcLinkButtonProps) {
  return (
    <Link className={getButtonClasses(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}

export interface ArcExternalLinkButtonProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: ArcButtonVariant;
  size?: ArcButtonSize;
  children: ReactNode;
}

export function ArcExternalLinkButton({
  variant = 'outline',
  size = 'md',
  className,
  children,
  ...props
}: ArcExternalLinkButtonProps) {
  return (
    <a className={getButtonClasses(variant, size, className)} {...props}>
      {children}
    </a>
  );
}
