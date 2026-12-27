import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from '@/src/lib/cn';

export interface EditorialImageProps {
  src: string;
  alt: string;
  caption?: string;
  aspectClassName?: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}

/**
 * Photography container with zero-broken-image fallback and optional editorial figure caption.
 */
export function EditorialImage({
  src,
  alt,
  caption,
  aspectClassName = 'aspect-[4/3]',
  className,
  imgClassName,
  priority = false,
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className={cn('m-0', className)}>
      <div
        className={cn(
          'relative w-full overflow-hidden bg-surface-muted rounded-[var(--radius-surface)]',
          aspectClassName,
        )}
      >
        {!failed ? (
          <img
            src={src}
            alt={alt}
            loading={priority ? 'eager' : 'lazy'}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={cn('h-full w-full object-cover', imgClassName)}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-muted">
            <ImageOff size={22} strokeWidth={1.85} aria-hidden="true" />
            <p className="text-xs max-w-[28ch]">{alt}</p>
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="mt-2.5 text-[13px] leading-relaxed text-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
