import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileSearch,
  Loader2,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/src/lib/cn';
import {
  RECOMMENDATION_STATUS_LABELS,
  type RecommendationStatus,
} from '@/src/types';

export const RECOMMENDATION_STATUS_ORDER: RecommendationStatus[] = [
  'pending',
  'reviewing',
  'approved',
  'rejected',
  'completed',
];

export interface RecommendationStatusMeta {
  value: RecommendationStatus;
  label: string;
  description: string;
  icon: LucideIcon;
  badgeClass: string;
  iconClass: string;
  dotClass: string;
  selectedCardClass: string;
  tabActiveClass: string;
}

export const RECOMMENDATION_STATUS_META: Record<
  RecommendationStatus,
  RecommendationStatusMeta
> = {
  pending: {
    value: 'pending',
    label: RECOMMENDATION_STATUS_LABELS.pending,
    description: 'Belum ditinjau',
    icon: Clock,
    badgeClass:
      'bg-warning-subtle text-warning border-warning/30 hover:border-warning/60',
    iconClass: 'text-warning',
    dotClass: 'bg-warning',
    selectedCardClass: 'bg-warning-subtle text-warning border-warning/50',
    tabActiveClass: 'bg-warning-subtle text-warning border-warning/40',
  },
  reviewing: {
    value: 'reviewing',
    label: RECOMMENDATION_STATUS_LABELS.reviewing,
    description: 'Dalam verifikasi',
    icon: FileSearch,
    badgeClass: 'bg-info-subtle text-info border-info/30 hover:border-info/60',
    iconClass: 'text-info',
    dotClass: 'bg-info',
    selectedCardClass: 'bg-info-subtle text-info border-info/50',
    tabActiveClass: 'bg-info-subtle text-info border-info/40',
  },
  approved: {
    value: 'approved',
    label: RECOMMENDATION_STATUS_LABELS.approved,
    description: 'Siap diproduksi',
    icon: CheckCircle2,
    badgeClass:
      'bg-success-subtle text-success border-success/30 hover:border-success/60',
    iconClass: 'text-success',
    dotClass: 'bg-success',
    selectedCardClass: 'bg-success-subtle text-success border-success/50',
    tabActiveClass: 'bg-success-subtle text-success border-success/40',
  },
  rejected: {
    value: 'rejected',
    label: RECOMMENDATION_STATUS_LABELS.rejected,
    description: 'Tidak memenuhi kriteria',
    icon: XCircle,
    badgeClass:
      'bg-danger-subtle text-danger border-danger/30 hover:border-danger/60',
    iconClass: 'text-danger',
    dotClass: 'bg-danger',
    selectedCardClass: 'bg-danger-subtle text-danger border-danger/50',
    tabActiveClass: 'bg-danger-subtle text-danger border-danger/40',
  },
  completed: {
    value: 'completed',
    label: RECOMMENDATION_STATUS_LABELS.completed,
    description: 'Banner sudah terpasang',
    icon: BadgeCheck,
    badgeClass:
      'bg-completed-subtle text-completed border-completed/30 hover:border-completed/60',
    iconClass: 'text-completed',
    dotClass: 'bg-completed',
    selectedCardClass: 'bg-completed-subtle text-completed border-completed/50',
    tabActiveClass: 'bg-completed-subtle text-completed border-completed/40',
  },
};

export function RecommendationStatusBadge({
  status,
  className,
}: {
  status: RecommendationStatus;
  className?: string;
}) {
  const meta = RECOMMENDATION_STATUS_META[status];
  const Icon = meta.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-2.5 py-1 text-xs font-medium whitespace-nowrap',
        meta.badgeClass,
        className,
      )}
    >
      <Icon size={13} strokeWidth={2} className="shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

interface RecommendationStatusQuickMenuProps {
  value: RecommendationStatus;
  businessName: string;
  disabled?: boolean;
  onChange: (nextStatus: RecommendationStatus) => void;
}

/**
 * Interactive portal-rendered dropdown trigger inside table rows so admins can
 * switch recommendation status in one click without opening the detail dialog
 * and without getting clipped by table overflow containers.
 */
export function RecommendationStatusQuickMenu({
  value,
  businessName,
  disabled = false,
  onChange,
}: RecommendationStatusQuickMenuProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; placeAbove: boolean }>({
    top: 0,
    left: 0,
    placeAbove: false,
  });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const current = RECOMMENDATION_STATUS_META[value];
  const CurrentIcon = current.icon;

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;

    function updatePosition() {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const menuWidth = 224;
      const estimatedHeight = 264;
      const spaceBelow = window.innerHeight - rect.bottom;
      const placeAbove = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
      const left = Math.min(
        Math.max(12, rect.left),
        window.innerWidth - menuWidth - 12,
      );
      const top = placeAbove ? rect.top - 6 : rect.bottom + 6;
      setCoords({ top, left, placeAbove });
    }

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (
        !triggerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function handleSelect(nextStatus: RecommendationStatus) {
    setOpen(false);
    if (nextStatus !== value) {
      onChange(nextStatus);
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Ubah status ${businessName}, saat ini ${current.label}`}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-wait',
          current.badgeClass,
        )}
      >
        {disabled ? (
          <Loader2 size={13} strokeWidth={2} className="shrink-0 animate-spin" aria-hidden="true" />
        ) : (
          <CurrentIcon size={13} strokeWidth={2} className="shrink-0" aria-hidden="true" />
        )}
        <span>{current.label}</span>
        <ChevronDown
          size={12}
          strokeWidth={2}
          className={cn('shrink-0 opacity-75 transition-transform', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={`Pilih status untuk ${businessName}`}
            style={{
              top: coords.top,
              left: coords.left,
              transform: coords.placeAbove ? 'translateY(-100%)' : undefined,
            }}
            className="fixed z-[95] w-[224px] rounded-[var(--radius-panel)] border border-border bg-surface p-1.5 shadow-[var(--shadow-overlay)]"
          >
            <p className="px-2.5 py-1.5 text-[11px] font-medium text-muted">
              Ubah status
            </p>
            <div className="space-y-0.5">
              {RECOMMENDATION_STATUS_ORDER.map((statusKey) => {
                const meta = RECOMMENDATION_STATUS_META[statusKey];
                const Icon = meta.icon;
                const active = statusKey === value;

                return (
                  <button
                    key={statusKey}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => handleSelect(statusKey)}
                    className={cn(
                      'w-full flex items-center gap-2.5 rounded-[var(--radius-control)] px-2.5 py-2 text-left transition-colors cursor-pointer',
                      active
                        ? 'bg-surface-muted text-foreground'
                        : 'text-secondary hover:bg-surface-raised hover:text-foreground',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border',
                        meta.badgeClass,
                      )}
                    >
                      <Icon size={14} strokeWidth={2} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-medium text-foreground">
                        {meta.label}
                      </span>
                      <span className="block text-[11px] text-muted truncate">
                        {meta.description}
                      </span>
                    </span>
                    {active && (
                      <Check
                        size={14}
                        strokeWidth={2.2}
                        className="shrink-0 text-foreground"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

interface RecommendationStatusPickerProps {
  value: RecommendationStatus;
  onChange: (nextStatus: RecommendationStatus) => void;
}

/**
 * Visual 5-option status selector for the Recommendation Detail dialog.
 */
export function RecommendationStatusPicker({
  value,
  onChange,
}: RecommendationStatusPickerProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Status peninjauan"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2"
    >
      {RECOMMENDATION_STATUS_ORDER.map((statusKey) => {
        const meta = RECOMMENDATION_STATUS_META[statusKey];
        const Icon = meta.icon;
        const selected = statusKey === value;

        return (
          <button
            key={statusKey}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(statusKey)}
            className={cn(
              'flex flex-row sm:flex-col items-center sm:items-start gap-2 rounded-[var(--radius-control)] border px-3 py-2.5 text-left transition-colors cursor-pointer',
              selected
                ? meta.selectedCardClass
                : 'border-border bg-surface text-secondary hover:bg-surface-raised hover:text-foreground',
            )}
          >
            <span className="flex sm:w-full items-center justify-between gap-2 shrink-0">
              <Icon
                size={16}
                strokeWidth={2}
                className={cn('shrink-0', selected ? 'text-current' : meta.iconClass)}
                aria-hidden="true"
              />
              {selected && (
                <Check size={13} strokeWidth={2.4} className="hidden sm:block shrink-0" aria-hidden="true" />
              )}
            </span>
            <span className="block min-w-0 flex-1 sm:flex-initial">
              <span className="block text-xs font-semibold leading-tight">
                {meta.label}
              </span>
              <span
                className={cn(
                  'block text-[11px] leading-snug mt-0.5',
                  selected ? 'opacity-85' : 'text-muted',
                )}
              >
                {meta.description}
              </span>
            </span>
            {selected && (
              <Check size={14} strokeWidth={2.4} className="sm:hidden shrink-0" aria-hidden="true" />
            )}
          </button>
        );
      })}
    </div>
  );
}
