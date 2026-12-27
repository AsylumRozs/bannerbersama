import { useEffect, useId, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { cn } from '@/src/lib/cn';
import { arcMotion } from '@/src/lib/motion-tokens';
import { ArcButton } from './ArcButton';

export interface ArcImageUploadProps {
  id?: string;
  label: string;
  hint?: string;
  error?: string;
  file: File | null;
  accept?: string;
  onChange: (file: File | null) => void;
  disabled?: boolean;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Arc UI-aligned optional image drop zone with client-side preview
 * and safe object URL cleanup.
 */
export function ArcImageUpload({
  id,
  label,
  hint,
  error,
  file,
  accept = 'image/jpeg,image/png,image/webp',
  onChange,
  disabled = false,
}: ArcImageUploadProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  function handleFileSelect(next: File | null) {
    onChange(next);
    if (inputRef.current && !next) {
      inputRef.current.value = '';
    }
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    handleFileSelect(selected);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const dropped = event.dataTransfer.files?.[0] ?? null;
    if (dropped) {
      handleFileSelect(dropped);
    }
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-sm font-medium text-foreground">
        {label}
      </label>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        disabled={disabled}
        onChange={handleInputChange}
        className="sr-only"
      />

      {!file ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            'flex flex-col items-center justify-center gap-3 rounded-[var(--radius-panel)] border border-dashed px-6 py-8 text-center',
            arcMotion.transition.control,
            dragging
              ? 'border-accent bg-accent-subtle/60'
              : error
                ? 'border-danger bg-danger-subtle/40'
                : 'border-border-strong bg-surface hover:border-foreground/50',
            disabled && 'opacity-60 pointer-events-none',
          )}
        >
          <ImagePlus size={22} strokeWidth={1.85} className="text-muted" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-sm text-foreground">
              Tarik foto ke sini atau pilih dari perangkat
            </p>
            <p className="text-xs text-muted">Format JPG, PNG, atau WebP · Maksimal 5 MB</p>
          </div>
          <ArcButton
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={14} strokeWidth={1.85} aria-hidden="true" />
            <span>Pilih foto</span>
          </ArcButton>
        </div>
      ) : (
        <div className="rounded-[var(--radius-panel)] border border-border bg-surface p-4 flex flex-col gap-4 sm:flex-row sm:items-center">
          {previewUrl && (
            <div className="w-full sm:w-[144px] aspect-[4/3] shrink-0 overflow-hidden rounded-[var(--radius-control)] bg-surface-muted border border-border-subtle">
              <img
                src={previewUrl}
                alt={`Pratinjau foto ${file.name}`}
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-medium text-foreground truncate">{file.name}</p>
            <p className="text-xs text-muted tabular-nums">
              {formatFileSize(file.size)} · {file.type || 'image'}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <ArcButton
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
              >
                Ganti foto
              </ArcButton>
              <ArcButton
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={() => handleFileSelect(null)}
              >
                <Trash2 size={14} strokeWidth={1.85} aria-hidden="true" />
                <span>Hapus</span>
              </ArcButton>
            </div>
          </div>
        </div>
      )}

      {hint && !error && (
        <p id={`${inputId}-hint`} className="text-[13px] leading-relaxed text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${inputId}-error`} role="alert" className="text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
