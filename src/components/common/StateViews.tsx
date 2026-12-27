import type { ReactNode } from 'react';
import { AlertCircle, FolderOpen, Loader2 } from 'lucide-react';
import { ArcButton } from '@/src/components/arc';

export interface LoadingStateProps {
  label?: string;
}

export function LoadingState({ label = 'Loading records…' }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 py-16 px-6 border border-border rounded-[var(--radius-panel)] bg-surface-raised text-center"
    >
      <Loader2 size={20} strokeWidth={1.85} className="animate-spin text-muted" aria-hidden="true" />
      <p className="text-sm text-secondary">{label}</p>
    </div>
  );
}

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 px-6 border border-border rounded-[var(--radius-panel)] bg-surface-raised text-center">
      <FolderOpen size={22} strokeWidth={1.85} className="text-muted" aria-hidden="true" />
      <h3 className="font-serif text-xl font-medium text-foreground">{title}</h3>
      <p className="text-sm leading-relaxed text-secondary max-w-[46ch]">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Could not load this view',
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 py-14 px-6 border border-danger/25 rounded-[var(--radius-panel)] bg-danger-subtle text-center"
    >
      <AlertCircle size={22} strokeWidth={1.85} className="text-danger" aria-hidden="true" />
      <h3 className="font-serif text-xl font-medium text-foreground">{title}</h3>
      <p className="text-sm leading-relaxed text-secondary max-w-[46ch]">{message}</p>
      {onRetry && (
        <div className="mt-2">
          <ArcButton variant="outline" size="sm" onClick={onRetry}>
            Try again
          </ArcButton>
        </div>
      )}
    </div>
  );
}
