import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/src/lib/cn';

export interface ArcDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
  footer?: ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<ArcDialogProps['size']>, string> = {
  sm: 'max-w-[460px]',
  md: 'max-w-[620px]',
  lg: 'max-w-[820px]',
};

let openOverlayCount = 0;
let savedBodyOverflow = '';

export function lockBodyScroll() {
  if (openOverlayCount === 0) {
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  openOverlayCount += 1;
}

export function unlockBodyScroll() {
  openOverlayCount = Math.max(0, openOverlayCount - 1);
  if (openOverlayCount === 0) {
    document.body.style.overflow = savedBodyOverflow;
  }
}

/**
 * Accessible Arc UI-aligned modal dialog rendered in a document.body portal
 * so it always escapes sticky headers and transformed page wrappers.
 */
export function ArcDialog({
  open,
  onClose,
  title,
  description,
  size = 'md',
  children,
  footer,
}: ArcDialogProps) {
  useEffect(() => {
    if (!open) {
      return;
    }

    lockBodyScroll();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (document.querySelector('[data-arc-lightbox="true"]')) {
          return;
        }
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unlockBodyScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-6 bg-[var(--scrim)] overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="arc-dialog-title"
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'relative w-full max-h-[88svh] my-auto flex flex-col bg-surface border border-border rounded-[var(--radius-panel)] shadow-[var(--shadow-overlay)] arc-enter overflow-hidden',
          SIZE_CLASSES[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 border-b border-border bg-surface shrink-0">
          <div className="space-y-1 min-w-0">
            <h2
              id="arc-dialog-title"
              className="font-display text-2xl font-bold uppercase leading-tight text-foreground"
            >
              {title}
            </h2>
            {description && (
              <p className="text-[12px] sm:text-[13px] leading-relaxed text-secondary">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Tutup dialog"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-secondary hover:text-foreground hover:bg-surface-muted shrink-0 cursor-pointer transition-colors"
          >
            <X size={18} strokeWidth={1.85} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-6 py-5">
          {children}
        </div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-3 px-5 sm:px-6 py-4 border-t border-border bg-surface-raised shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
