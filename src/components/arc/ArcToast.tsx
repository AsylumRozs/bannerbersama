import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/src/lib/cn';

export type ToastTone = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  tone: ToastTone;
  title: string;
  description?: string;
}

interface ToastContextValue {
  notify: (input: { tone?: ToastTone; title: string; description?: string }) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let toastSeq = 0;

export function ArcToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    ({ tone = 'info', title, description }: { tone?: ToastTone; title: string; description?: string }) => {
      toastSeq += 1;
      const id = toastSeq;
      setToasts((prev) => [...prev.slice(-3), { id, tone, title, description }]);
      window.setTimeout(() => dismiss(id), 3600);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div
        aria-live="polite"
        aria-relevant="additions"
        className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-[360px] pointer-events-none"
      >
        {toasts.map((toast) => {
          const Icon =
            toast.tone === 'success'
              ? CheckCircle2
              : toast.tone === 'error'
                ? AlertCircle
                : Info;
          return (
            <div
              key={toast.id}
              role={toast.tone === 'error' ? 'alert' : 'status'}
              className={cn(
                'pointer-events-auto flex items-start gap-3 rounded-[var(--radius-panel)] border p-4 shadow-[var(--shadow-overlay)] arc-enter',
                toast.tone === 'success' && 'bg-success-subtle border-success/30 text-foreground',
                toast.tone === 'error' && 'bg-danger-subtle border-danger/30 text-foreground',
                toast.tone === 'info' && 'bg-surface border-border-strong text-foreground',
              )}
            >
              <Icon
                size={18}
                strokeWidth={1.85}
                aria-hidden="true"
                className={cn(
                  'shrink-0 mt-0.5',
                  toast.tone === 'success' && 'text-success',
                  toast.tone === 'error' && 'text-danger',
                  toast.tone === 'info' && 'text-accent',
                )}
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-sm font-medium leading-snug">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs leading-relaxed text-secondary">{toast.description}</p>
                )}
              </div>
              <button
                type="button"
                aria-label="Tutup notifikasi"
                onClick={() => dismiss(toast.id)}
                className="p-1 rounded text-muted hover:text-foreground shrink-0 cursor-pointer"
              >
                <X size={15} strokeWidth={1.85} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useArcToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useArcToast must be used within ArcToastProvider');
  }
  return ctx;
}
