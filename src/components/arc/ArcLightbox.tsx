import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { DocumentationPhoto } from '@/src/types';
import { lockBodyScroll, unlockBodyScroll } from './ArcDialog';

export interface ArcLightboxProps {
  photos: DocumentationPhoto[];
  activeIndex: number | null;
  onClose: () => void;
  onSelect: (index: number) => void;
}

/**
 * Keyboard-accessible editorial lightbox viewer portaled to document.body
 * so it layers cleanly above sticky headers and modal dialogs.
 */
export function ArcLightbox({ photos, activeIndex, onClose, onSelect }: ArcLightboxProps) {
  const isOpen = activeIndex !== null && photos[activeIndex] !== undefined;

  useEffect(() => {
    if (!isOpen || activeIndex === null) {
      return;
    }

    const currentIndex = activeIndex;
    lockBodyScroll();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      } else if (event.key === 'ArrowRight' && photos.length > 1) {
        onSelect((currentIndex + 1) % photos.length);
      } else if (event.key === 'ArrowLeft' && photos.length > 1) {
        onSelect((currentIndex - 1 + photos.length) % photos.length);
      }
    }

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      unlockBodyScroll();
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen, activeIndex, photos.length, onClose, onSelect]);

  if (!isOpen || activeIndex === null || typeof document === 'undefined') {
    return null;
  }

  const photo = photos[activeIndex];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      data-arc-lightbox="true"
      aria-label={photo.caption}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[var(--lightbox-bg)] p-4 md:p-10 arc-enter"
      onClick={onClose}
    >
      <button
        type="button"
        aria-label="Tutup pratinjau foto"
        onClick={onClose}
        className="absolute right-4 top-4 md:right-6 md:top-6 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full border border-[var(--lightbox-fg)]/25 text-[var(--lightbox-fg)] hover:bg-[var(--lightbox-fg)]/10 cursor-pointer"
      >
        <X size={20} strokeWidth={1.85} aria-hidden="true" />
      </button>

      {photos.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Foto sebelumnya"
            onClick={(e) => {
              e.stopPropagation();
              onSelect((activeIndex - 1 + photos.length) % photos.length);
            }}
            className="absolute left-3 md:left-6 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full border border-[var(--lightbox-fg)]/25 text-[var(--lightbox-fg)] hover:bg-[var(--lightbox-fg)]/10 cursor-pointer"
          >
            <ChevronLeft size={20} strokeWidth={1.85} aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label="Foto berikutnya"
            onClick={(e) => {
              e.stopPropagation();
              onSelect((activeIndex + 1) % photos.length);
            }}
            className="absolute right-3 md:right-6 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full border border-[var(--lightbox-fg)]/25 text-[var(--lightbox-fg)] hover:bg-[var(--lightbox-fg)]/10 cursor-pointer"
          >
            <ChevronRight size={20} strokeWidth={1.85} aria-hidden="true" />
          </button>
        </>
      )}

      <figure
        className="max-w-[960px] w-full flex flex-col items-center gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-full overflow-hidden rounded-[var(--radius-surface)] bg-black/40">
          <img
            src={photo.src}
            alt={photo.alt}
            referrerPolicy="no-referrer"
            className="max-h-[74vh] w-full object-contain mx-auto"
          />
        </div>
        <figcaption className="text-center text-sm text-[var(--lightbox-fg)]/85 max-w-[68ch] space-y-1">
          <p>{photo.caption}</p>
          <p className="font-mono text-xs tabular-nums text-[var(--lightbox-fg)]/60">
            {activeIndex + 1} / {photos.length}
          </p>
        </figcaption>
      </figure>
    </div>,
    document.body,
  );
}
