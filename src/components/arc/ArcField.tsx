import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { cn } from '@/src/lib/cn';
import { arcMotion } from '@/src/lib/motion-tokens';

export interface ArcFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

/**
 * Arc UI-aligned form Field wrapper with built-in accessible hint & error messaging.
 */
export function ArcField({
  id,
  label,
  hint,
  error,
  required = false,
  children,
  className,
}: ArcFieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="block text-sm font-medium text-foreground">
        {label}
        {required && (
          <span className="ml-1 text-accent" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-[13px] leading-relaxed text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

const CONTROL_BASE = cn(
  'w-full bg-surface text-foreground placeholder:text-muted/70 border border-border-strong rounded-[var(--radius-control)] px-3.5 text-[15px]',
  'hover:border-foreground/50 focus:border-accent focus:outline-none',
  arcMotion.transition.control,
);

export interface ArcInputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export function ArcInput({ hasError = false, className, ...props }: ArcInputProps) {
  return (
    <input
      aria-invalid={hasError || undefined}
      className={cn(
        CONTROL_BASE,
        'min-h-[44px] py-2.5',
        hasError && 'border-danger focus:border-danger',
        className,
      )}
      {...props}
    />
  );
}

export interface ArcTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export function ArcTextarea({ hasError = false, className, rows = 4, ...props }: ArcTextareaProps) {
  return (
    <textarea
      rows={rows}
      aria-invalid={hasError || undefined}
      className={cn(
        CONTROL_BASE,
        'py-2.5 leading-relaxed resize-y min-h-[112px]',
        hasError && 'border-danger focus:border-danger',
        className,
      )}
      {...props}
    />
  );
}

export interface ArcSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
  children: ReactNode;
}

export function ArcSelect({ hasError = false, className, children, ...props }: ArcSelectProps) {
  return (
    <select
      aria-invalid={hasError || undefined}
      className={cn(
        CONTROL_BASE,
        'min-h-[44px] py-2.5 pr-8 cursor-pointer',
        hasError && 'border-danger focus:border-danger',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
