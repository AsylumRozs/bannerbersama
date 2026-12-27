import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Eye, Image as ImageIcon, Loader2, Maximize2, MessageCircle, Plus, Search, Trash2 } from 'lucide-react';
import {
  ArcButton,
  ArcCallout,
  ArcDialog,
  ArcField,
  ArcImageUpload,
  ArcInput,
  ArcLightbox,
  ArcSelect,
  ArcTextarea,
  useArcToast,
} from '@/src/components/arc';
import {
  RECOMMENDATION_STATUS_META,
  RECOMMENDATION_STATUS_ORDER,
  RecommendationStatusPicker,
  RecommendationStatusQuickMenu,
} from '@/src/components/admin/RecommendationStatusUI';
import { SectionHeader } from '@/src/components/common/SectionHeader';
import { EmptyState, ErrorState, LoadingState } from '@/src/components/common/StateViews';
import { useAsyncData } from '@/src/hooks/useAsyncData';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { cn } from '@/src/lib/cn';
import {
  DuplicateRecommendationError,
  PhotoTooLargeError,
  recommendationService,
} from '@/src/services/recommendationService';
import {
  BUSINESS_CATEGORY_LABELS,
  RECOMMENDATION_SOURCE_LABELS,
  RECOMMENDATION_STATUS_LABELS,
  type BusinessCategory,
  type BusinessRecommendation,
  type CreateAdminRecommendationInput,
  type RecommendationSource,
  type RecommendationStatus,
} from '@/src/types';
import { formatEditorialDate } from '@/src/utils/format';
import { validateRecommendationImage } from '@/src/utils/validation';

type StatusFilter = RecommendationStatus | 'all';

const INITIAL_CREATE_FORM: CreateAdminRecommendationInput = {
  businessName: '',
  ownerName: '',
  category: 'street-food',
  fullAddress: '',
  businessWhatsapp: '',
  reason: '',
  photoFile: null,
  recommenderName: '',
  recommenderContact: '',
  source: 'google-form',
  status: 'pending',
  reviewNote: '',
};

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isValidStatusFilter(value: string | null): value is RecommendationStatus {
  return value !== null && RECOMMENDATION_STATUS_ORDER.includes(value as RecommendationStatus);
}

function buildWhatsAppHref(raw: string | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 16) return null;
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

export function AdminRecommendationsPage() {
  useDocumentTitle('Kelola Rekomendasi');
  const { notify } = useArcToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramStatus = searchParams.get('status');
  const initialFilter: StatusFilter = isValidStatusFilter(paramStatus) ? paramStatus : 'all';

  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialFilter);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<BusinessRecommendation[]>([]);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<BusinessRecommendation | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [draftStatus, setDraftStatus] = useState<RecommendationStatus>('pending');
  const [draftNote, setDraftNote] = useState('');
  const [saving, setSaving] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CreateAdminRecommendationInput>(INITIAL_CREATE_FORM);
  const [createPhotoError, setCreatePhotoError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<BusinessRecommendation | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { data, status, error, reload } = useAsyncData(
    () => recommendationService.listRecommendationsForAdmin(),
    [],
  );

  useEffect(() => {
    if (data?.data) {
      setItems(data.data);
    }
  }, [data]);

  const paramDetail = searchParams.get('detail');
  const paramNew = searchParams.get('new');

  useEffect(() => {
    const nextFilter: StatusFilter = isValidStatusFilter(paramStatus) ? paramStatus : 'all';
    setStatusFilter(nextFilter);
  }, [paramStatus]);

  useEffect(() => {
    if (!paramDetail || items.length === 0) return;
    const match = items.find((entry) => entry.id === paramDetail);
    if (match) {
      setSelected(match);
      setLightboxOpen(false);
      setDraftStatus(match.status);
      setDraftNote(match.reviewNote ?? '');
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('detail');
      setSearchParams(nextParams, { replace: true });
    }
  }, [paramDetail, items, searchParams, setSearchParams]);

  useEffect(() => {
    if (paramNew !== '1') return;
    setCreateForm(INITIAL_CREATE_FORM);
    setCreatePhotoError(null);
    setCreateError(null);
    setCreateOpen(true);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('new');
    setSearchParams(nextParams, { replace: true });
  }, [paramNew, searchParams, setSearchParams]);

  function handleFilterChange(next: StatusFilter) {
    setStatusFilter(next);
    if (next === 'all') {
      searchParams.delete('status');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ status: next }, { replace: true });
    }
  }

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: items.length,
      pending: 0,
      reviewing: 0,
      approved: 0,
      rejected: 0,
      completed: 0,
    };
    for (const item of items) {
      counts[item.status] += 1;
    }
    return counts;
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.businessName} ${item.fullAddress} ${item.referenceCode} ${item.recommenderName}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [items, statusFilter, query]);

  function openDetail(item: BusinessRecommendation) {
    setSelected(item);
    setLightboxOpen(false);
    setDraftStatus(item.status);
    setDraftNote(item.reviewNote ?? '');
  }

  function closeDetail() {
    setLightboxOpen(false);
    setSelected(null);
  }

  async function handleQuickStatusChange(
    item: BusinessRecommendation,
    nextStatus: RecommendationStatus,
  ) {
    setUpdatingId(item.id);
    try {
      const res = await recommendationService.updateRecommendation(item.id, {
        status: nextStatus,
        reviewNote: item.reviewNote,
      });
      setItems((prev) => prev.map((entry) => (entry.id === item.id ? res.data : entry)));
      if (selected?.id === item.id) {
        setSelected(res.data);
        setDraftStatus(nextStatus);
      }
      notify({
        tone: 'success',
        title: nextStatus === 'completed' ? 'Selesai & masuk penerima manfaat' : 'Status diperbarui',
        description:
          nextStatus === 'completed'
            ? `${item.businessName} otomatis ditambahkan ke daftar Penerima Manfaat dengan tahap Terpasang.`
            : `${item.businessName} sekarang berstatus ${RECOMMENDATION_STATUS_LABELS[nextStatus]}.`,
      });
    } catch {
      notify({ tone: 'error', title: 'Gagal memperbarui status' });
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleSaveUpdate() {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await recommendationService.updateRecommendation(selected.id, {
        status: draftStatus,
        reviewNote: draftNote,
      });
      setItems((prev) => prev.map((entry) => (entry.id === selected.id ? res.data : entry)));
      notify({
        tone: 'success',
        title:
          draftStatus === 'completed'
            ? 'Selesai & masuk penerima manfaat'
            : 'Rekomendasi diperbarui',
        description:
          draftStatus === 'completed'
            ? `${selected.businessName} otomatis ditambahkan ke daftar Penerima Manfaat dengan tahap Terpasang.`
            : `Status ${selected.businessName} diubah menjadi ${RECOMMENDATION_STATUS_LABELS[draftStatus]}.`,
      });
      closeDetail();
    } catch {
      notify({ tone: 'error', title: 'Gagal menyimpan perubahan' });
    } finally {
      setSaving(false);
    }
  }

  function openCreateModal() {
    setCreateForm(INITIAL_CREATE_FORM);
    setCreatePhotoError(null);
    setCreateError(null);
    setCreateOpen(true);
  }

  function handleCreatePhotoChange(file: File | null) {
    const imgErr = validateRecommendationImage(file);
    if (imgErr) {
      setCreatePhotoError(imgErr);
      setCreateForm((p) => ({ ...p, photoFile: null }));
      return;
    }
    setCreatePhotoError(null);
    setCreateForm((p) => ({ ...p, photoFile: file }));
  }

  async function handleCreateSubmit(event: FormEvent) {
    event.preventDefault();
    setCreateError(null);

    if (!createForm.businessName.trim()) {
      setCreateError('Nama usaha / lapak wajib diisi.');
      return;
    }
    if (!createForm.fullAddress.trim()) {
      setCreateError('Alamat lengkap usaha wajib diisi.');
      return;
    }
    if (!createForm.reason.trim()) {
      setCreateError('Alasan atau catatan kebutuhan banner wajib diisi.');
      return;
    }
    if (!createForm.recommenderName.trim()) {
      setCreateError('Nama perekomendasi wajib diisi.');
      return;
    }

    setCreating(true);
    try {
      const res = await recommendationService.createRecommendationForAdmin(createForm);
      setItems((prev) => [res.data, ...prev]);
      setCreateOpen(false);
      setCreateForm(INITIAL_CREATE_FORM);
      notify({
        tone: 'success',
        title:
          res.data.status === 'completed'
            ? 'Rekomendasi & penerima manfaat ditambahkan'
            : 'Rekomendasi ditambahkan',
        description:
          res.data.status === 'completed'
            ? `${res.data.businessName} dicatat sebagai Selesai dan otomatis masuk ke daftar Penerima Manfaat.`
            : `${res.data.businessName} berhasil dicatat (${RECOMMENDATION_SOURCE_LABELS[res.data.source ?? 'manual']}).`,
      });
    } catch (err: unknown) {
      if (err instanceof DuplicateRecommendationError || err instanceof PhotoTooLargeError) {
        setCreateError(err.message);
      } else {
        setCreateError('Gagal menyimpan rekomendasi baru. Silakan coba lagi.');
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await recommendationService.deleteRecommendation(deleteTarget.id);
      setItems((prev) => prev.filter((entry) => entry.id !== deleteTarget.id));
      if (selected?.id === deleteTarget.id) {
        closeDetail();
      }
      notify({
        tone: 'success',
        title: 'Rekomendasi dihapus',
        description: `${deleteTarget.businessName} telah dihapus dari daftar rekomendasi.`,
      });
      setDeleteTarget(null);
    } catch {
      notify({
        tone: 'error',
        title: 'Gagal menghapus rekomendasi',
        description: 'Terjadi kendala saat menghapus data. Silakan coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-8 arc-enter">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeader
          headingLevel="h1"
          kicker="Manajemen internal"
          title="Rekomendasi UMKM"
          description="Klik langsung label status pada tabel untuk mengubah status dengan cepat, atau tambahkan data manual dari Google Forms."
        />
        <ArcButton onClick={openCreateModal} className="shrink-0 self-start sm:self-auto">
          <Plus size={16} strokeWidth={2} aria-hidden="true" />
          <span>Tambah Rekomendasi</span>
        </ArcButton>
      </div>

      <ArcCallout tone="neutral" title="Privasi data internal">
        Kontak pribadi hanya terlihat di dalam panel admin ini dan tidak pernah dipublikasikan.
      </ArcCallout>

      {/* Search & Colored Status Filters */}
      <div className="flex flex-col gap-4 border-b border-border pb-6">
        <div
          role="tablist"
          aria-label="Filter status rekomendasi"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === 'all'}
            onClick={() => handleFilterChange('all')}
            className={cn(
              'inline-flex items-center gap-2 min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-[var(--radius-pill)] border transition-colors cursor-pointer whitespace-nowrap',
              statusFilter === 'all'
                ? 'bg-foreground text-inverse border-foreground'
                : 'bg-surface text-secondary border-border hover:border-border-strong hover:text-foreground',
            )}
          >
            <span>Semua</span>
            <span
              className={cn(
                'tabular-nums text-[11px] font-semibold opacity-80',
              )}
            >
              {statusCounts.all}
            </span>
          </button>

          {RECOMMENDATION_STATUS_ORDER.map((statusKey) => {
            const meta = RECOMMENDATION_STATUS_META[statusKey];
            const Icon = meta.icon;
            const active = statusFilter === statusKey;

            return (
              <button
                key={statusKey}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleFilterChange(statusKey)}
                className={cn(
                  'inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-[var(--radius-pill)] border transition-colors cursor-pointer whitespace-nowrap',
                  active
                    ? meta.tabActiveClass
                    : 'bg-surface text-secondary border-border hover:border-border-strong hover:text-foreground',
                )}
              >
                <Icon
                  size={14}
                  strokeWidth={2}
                  className={cn('shrink-0', active ? 'text-current' : meta.iconClass)}
                  aria-hidden="true"
                />
                <span>{meta.label}</span>
                <span className="tabular-nums text-[11px] font-semibold opacity-80">
                  {statusCounts[statusKey]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:max-w-[340px]">
          <Search
            size={16}
            strokeWidth={1.85}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
          />
          <ArcInput
            type="search"
            aria-label="Cari rekomendasi"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari usaha, alamat, atau kode..."
            className="pl-10 min-h-[42px] py-2 text-sm"
          />
        </div>
      </div>

      {status === 'loading' && <LoadingState label="Memuat daftar rekomendasi…" />}
      {status === 'error' && (
        <ErrorState
          title="Gagal memuat rekomendasi"
          message={error ?? 'Tidak dapat memuat daftar rekomendasi.'}
          onRetry={reload}
        />
      )}
      {status === 'success' && filtered.length === 0 && (
        <EmptyState
          title="Tidak ada rekomendasi yang sesuai"
          description="Ubah kata kunci pencarian atau pilih filter status Semua."
          action={
            <ArcButton
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery('');
                handleFilterChange('all');
              }}
            >
              Atur ulang filter
            </ArcButton>
          }
        />
      )}

      {status === 'success' && filtered.length > 0 && (
        <div className="overflow-x-auto border border-border rounded-[var(--radius-panel)] bg-surface">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-muted/60 text-xs text-muted">
                <th className="py-3.5 px-4 font-medium">Referensi</th>
                <th className="py-3.5 px-4 font-medium">Nama usaha</th>
                <th className="py-3.5 px-4 font-medium">Kategori</th>
                <th className="py-3.5 px-4 font-medium">Status</th>
                <th className="py-3.5 px-4 font-medium">Tanggal</th>
                <th className="py-3.5 px-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-surface-raised">
                  <td className="py-4 px-4 font-mono text-xs tabular-nums text-muted whitespace-nowrap">
                    <span className="block">{item.referenceCode}</span>
                    <span className="block font-sans text-[11px] text-muted mt-0.5">
                      {RECOMMENDATION_SOURCE_LABELS[item.source ?? 'web']}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-foreground">{item.businessName}</p>
                      {item.photoDataUrl && (
                        <span
                          title="Ada lampiran foto"
                          className="inline-flex items-center justify-center rounded-full bg-accent-subtle text-accent p-1 shrink-0"
                        >
                          <ImageIcon size={12} strokeWidth={2} aria-hidden="true" />
                          <span className="sr-only">Ada lampiran foto</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted mt-0.5 truncate max-w-[280px]">
                      {item.fullAddress}
                    </p>
                  </td>
                  <td className="py-4 px-4 text-secondary">
                    {BUSINESS_CATEGORY_LABELS[item.category]}
                  </td>
                  <td className="py-4 px-4 whitespace-nowrap">
                    <RecommendationStatusQuickMenu
                      value={item.status}
                      businessName={item.businessName}
                      disabled={updatingId === item.id}
                      onChange={(nextStatus) => handleQuickStatusChange(item, nextStatus)}
                    />
                  </td>
                  <td className="py-4 px-4 text-secondary tabular-nums whitespace-nowrap">
                    {formatEditorialDate(item.createdAt)}
                  </td>
                  <td className="py-4 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <ArcButton variant="outline" size="sm" onClick={() => openDetail(item)}>
                        <Eye size={14} strokeWidth={1.85} aria-hidden="true" />
                        <span>Detail</span>
                      </ArcButton>
                      <ArcButton
                        variant="ghost"
                        size="sm"
                        aria-label={`Hapus ${item.businessName}`}
                        title="Hapus rekomendasi"
                        onClick={() => setDeleteTarget(item)}
                      >
                        <Trash2 size={14} strokeWidth={1.85} className="text-danger" aria-hidden="true" />
                      </ArcButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail & Status Update Dialog */}
      <ArcDialog
        open={Boolean(selected)}
        onClose={closeDetail}
        title={selected ? selected.businessName : 'Detail rekomendasi'}
        description={
          selected
            ? `${selected.referenceCode} · Diajukan ${formatEditorialDate(selected.createdAt)}`
            : undefined
        }
        size="lg"
        footer={
          <>
            <ArcButton variant="outline" onClick={closeDetail} disabled={saving}>
              Batal
            </ArcButton>
            <ArcButton onClick={handleSaveUpdate} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 size={15} strokeWidth={1.85} className="animate-spin" aria-hidden="true" />
                  <span>Menyimpan…</span>
                </>
              ) : (
                'Simpan perubahan'
              )}
            </ArcButton>
          </>
        }
      >
        {selected && (
          <div className="space-y-6">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border-b border-border pb-5">
              <div>
                <dt className="text-xs text-muted">Nama pemilik</dt>
                <dd className="mt-1 text-foreground">{selected.ownerName || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Kategori</dt>
                <dd className="mt-1 text-foreground">
                  {BUSINESS_CATEGORY_LABELS[selected.category]}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted">Alamat lengkap</dt>
                <dd className="mt-1 text-foreground">{selected.fullAddress}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">WhatsApp usaha</dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2 text-foreground tabular-nums">
                  <span>{selected.businessWhatsapp || '—'}</span>
                  {buildWhatsAppHref(selected.businessWhatsapp) && (
                    <a
                      href={buildWhatsAppHref(selected.businessWhatsapp) ?? '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-success/35 bg-success-subtle px-2.5 py-0.5 text-[11px] font-medium text-success hover:bg-success/15 transition-colors"
                    >
                      <MessageCircle size={12} strokeWidth={2} aria-hidden="true" />
                      <span>Chat WA</span>
                    </a>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Sumber data</dt>
                <dd className="mt-1 text-foreground">
                  {RECOMMENDATION_SOURCE_LABELS[selected.source ?? 'web']}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted">Alasan rekomendasi</dt>
                <dd className="mt-1 leading-relaxed text-secondary">{selected.reason}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Perekomendasi</dt>
                <dd className="mt-1 text-foreground">{selected.recommenderName}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Kontak perekomendasi</dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2 text-foreground">
                  <span>{selected.recommenderContact || '—'}</span>
                  {buildWhatsAppHref(selected.recommenderContact) && (
                    <a
                      href={buildWhatsAppHref(selected.recommenderContact) ?? '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-success/35 bg-success-subtle px-2.5 py-0.5 text-[11px] font-medium text-success hover:bg-success/15 transition-colors"
                    >
                      <MessageCircle size={12} strokeWidth={2} aria-hidden="true" />
                      <span>Chat WA</span>
                    </a>
                  )}
                </dd>
              </div>

              <div className="sm:col-span-2 pt-1">
                <dt className="text-xs text-muted mb-2">Lampiran foto</dt>
                <dd>
                  {selected.photoDataUrl ? (
                    <div className="rounded-[var(--radius-panel)] border border-border bg-surface-raised p-3 flex flex-col sm:flex-row gap-4 sm:items-center">
                      <button
                        type="button"
                        onClick={() => setLightboxOpen(true)}
                        aria-label={`Perbesar foto ${selected.businessName}`}
                        className="group relative w-full sm:w-[220px] aspect-[16/10] shrink-0 overflow-hidden rounded-[var(--radius-control)] border border-border bg-black/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <img
                          src={selected.photoDataUrl}
                          alt={`Lampiran foto usaha ${selected.businessName}`}
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                        <span className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-colors flex items-center justify-center">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1.5 text-xs font-medium text-white opacity-0 group-hover:opacity-100 transition-opacity">
                            <Maximize2 size={13} strokeWidth={2} aria-hidden="true" />
                            <span>Lihat penuh</span>
                          </span>
                        </span>
                      </button>

                      <div className="min-w-0 flex-1 space-y-2">
                        <div>
                          <p className="text-sm font-medium text-foreground truncate">
                            {selected.photo?.fileName || 'foto-umkm.jpg'}
                          </p>
                          {selected.photo && (
                            <p className="text-xs text-muted mt-0.5 tabular-nums">
                              {formatFileSize(selected.photo.sizeBytes)} · {selected.photo.mimeType}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <ArcButton
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setLightboxOpen(true)}
                          >
                            <Maximize2 size={14} strokeWidth={1.85} aria-hidden="true" />
                            <span>Perbesar foto</span>
                          </ArcButton>
                          <a
                            href={selected.photoDataUrl}
                            download={selected.photo?.fileName || `foto-${selected.referenceCode}.jpg`}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[34px] px-3 py-1.5 text-xs font-medium rounded-[var(--radius-control)] border border-border bg-surface text-secondary hover:text-foreground hover:border-border-strong transition-colors"
                          >
                            <Download size={14} strokeWidth={1.85} aria-hidden="true" />
                            <span>Unduh</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  ) : selected.photo ? (
                    <div className="rounded-[var(--radius-panel)] border border-border bg-surface-raised px-4 py-3 space-y-1">
                      <p className="text-sm font-medium text-foreground flex items-center gap-2">
                        <ImageIcon size={15} strokeWidth={1.85} className="text-muted shrink-0" aria-hidden="true" />
                        <span className="truncate">{selected.photo.fileName}</span>
                        <span className="text-xs font-normal text-muted tabular-nums shrink-0">
                          ({formatFileSize(selected.photo.sizeBytes)})
                        </span>
                      </p>
                      <p className="text-xs text-muted leading-relaxed">
                        Pengajuan lama ini hanya menyimpan nama berkas foto. Pengajuan baru akan
                        otomatis menampilkan pratinjau foto penuh di sini.
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-muted">Tidak ada foto yang dilampirkan.</p>
                  )}
                </dd>
              </div>
            </dl>

            <div className="space-y-5">
              <div className="space-y-2.5">
                <p className="text-sm font-medium text-foreground">Status peninjauan</p>
                <RecommendationStatusPicker
                  value={draftStatus}
                  onChange={setDraftStatus}
                />
              </div>

              <ArcField
                id="rec-note"
                label="Catatan internal admin"
                hint="Catatan ini tidak terlihat oleh publik."
              >
                <ArcTextarea
                  id="rec-note"
                  rows={3}
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  placeholder="Catat hasil verifikasi, jadwal kunjungan, atau alasan keputusan..."
                />
              </ArcField>
            </div>
          </div>
        )}
      </ArcDialog>

      {/* Add Manual / Google Forms Recommendation Dialog */}
      <ArcDialog
        open={createOpen}
        onClose={() => {
          if (!creating) setCreateOpen(false);
        }}
        title="Tambah rekomendasi UMKM"
        description="Catat manual data UMKM yang masuk dari Google Forms atau jalur lainnya ke dalam daftar rekomendasi."
        size="lg"
        footer={
          <>
            <ArcButton
              type="button"
              variant="outline"
              onClick={() => setCreateOpen(false)}
              disabled={creating}
            >
              Batal
            </ArcButton>
            <ArcButton type="submit" form="admin-create-rec-form" disabled={creating}>
              {creating ? (
                <>
                  <Loader2 size={15} strokeWidth={1.85} className="animate-spin" aria-hidden="true" />
                  <span>Menyimpan…</span>
                </>
              ) : (
                'Simpan rekomendasi'
              )}
            </ArcButton>
          </>
        }
      >
        <form id="admin-create-rec-form" onSubmit={handleCreateSubmit} noValidate className="space-y-5">
          {createError && (
            <ArcCallout tone="danger" title="Periksa isian">
              {createError}
            </ArcCallout>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ArcField id="add-rec-source" label="Sumber data" required>
              <ArcSelect
                id="add-rec-source"
                value={createForm.source}
                onChange={(e) =>
                  setCreateForm((p) => ({
                    ...p,
                    source: e.target.value as RecommendationSource,
                  }))
                }
              >
                {(Object.keys(RECOMMENDATION_SOURCE_LABELS) as RecommendationSource[]).map((key) => (
                  <option key={key} value={key}>
                    {RECOMMENDATION_SOURCE_LABELS[key]}
                  </option>
                ))}
              </ArcSelect>
            </ArcField>

            <ArcField id="add-rec-category" label="Kategori usaha" required>
              <ArcSelect
                id="add-rec-category"
                value={createForm.category}
                onChange={(e) =>
                  setCreateForm((p) => ({
                    ...p,
                    category: e.target.value as BusinessCategory,
                  }))
                }
              >
                {(Object.keys(BUSINESS_CATEGORY_LABELS) as BusinessCategory[]).map((key) => (
                  <option key={key} value={key}>
                    {BUSINESS_CATEGORY_LABELS[key]}
                  </option>
                ))}
              </ArcSelect>
            </ArcField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ArcField id="add-rec-business" label="Nama usaha / lapak" required>
              <ArcInput
                id="add-rec-business"
                value={createForm.businessName}
                onChange={(e) =>
                  setCreateForm((p) => ({ ...p, businessName: e.target.value }))
                }
                placeholder="Contoh: Warung Makan Pak Joko"
              />
            </ArcField>

            <ArcField id="add-rec-owner" label="Nama pemilik (opsional)">
              <ArcInput
                id="add-rec-owner"
                value={createForm.ownerName ?? ''}
                onChange={(e) =>
                  setCreateForm((p) => ({ ...p, ownerName: e.target.value }))
                }
                placeholder="Kosongkan bila belum ada"
              />
            </ArcField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ArcField id="add-rec-wa" label="WhatsApp usaha (opsional)">
              <ArcInput
                id="add-rec-wa"
                type="tel"
                inputMode="tel"
                value={createForm.businessWhatsapp ?? ''}
                onChange={(e) =>
                  setCreateForm((p) => ({ ...p, businessWhatsapp: e.target.value }))
                }
                placeholder="Contoh: 081234567890"
              />
            </ArcField>

            <ArcField id="add-rec-recommender" label="Nama perekomendasi" required>
              <ArcInput
                id="add-rec-recommender"
                value={createForm.recommenderName}
                onChange={(e) =>
                  setCreateForm((p) => ({ ...p, recommenderName: e.target.value }))
                }
                placeholder="Nama pengisi formulir"
              />
            </ArcField>
          </div>

          <ArcField id="add-rec-contact" label="Kontak perekomendasi (opsional)">
            <ArcInput
              id="add-rec-contact"
              value={createForm.recommenderContact ?? ''}
              onChange={(e) =>
                setCreateForm((p) => ({ ...p, recommenderContact: e.target.value }))
              }
              placeholder="WhatsApp atau email"
            />
          </ArcField>

          <ArcField id="add-rec-address" label="Alamat lengkap usaha" required>
            <ArcTextarea
              id="add-rec-address"
              rows={2}
              value={createForm.fullAddress}
              onChange={(e) =>
                setCreateForm((p) => ({ ...p, fullAddress: e.target.value }))
              }
              placeholder="Jalan, patokan, kecamatan, dan kota"
              className="min-h-[76px]"
            />
          </ArcField>

          <ArcField id="add-rec-reason" label="Alasan rekomendasi / kebutuhan banner" required>
            <ArcTextarea
              id="add-rec-reason"
              rows={3}
              value={createForm.reason}
              onChange={(e) =>
                setCreateForm((p) => ({ ...p, reason: e.target.value }))
              }
              placeholder="Salin keterangan produk dan kondisi banner dari Google Forms..."
              className="min-h-[88px]"
            />
          </ArcField>

          <ArcImageUpload
            id="add-rec-photo"
            label="Foto usaha / lokasi (opsional)"
            hint="Foto akan dikompresi otomatis dan hanya dapat dilihat oleh admin."
            file={createForm.photoFile ?? null}
            onChange={handleCreatePhotoChange}
            error={createPhotoError ?? undefined}
            disabled={creating}
          />

          <div className="space-y-2.5 border-t border-border pt-4">
            <p className="text-sm font-medium text-foreground">Status awal</p>
            <RecommendationStatusPicker
              value={createForm.status}
              onChange={(nextStatus) =>
                setCreateForm((p) => ({ ...p, status: nextStatus }))
              }
            />
          </div>

          <ArcField id="add-rec-note" label="Catatan internal admin (opsional)">
            <ArcTextarea
              id="add-rec-note"
              rows={2}
              value={createForm.reviewNote ?? ''}
              onChange={(e) =>
                setCreateForm((p) => ({ ...p, reviewNote: e.target.value }))
              }
              placeholder="Catatan tambahan hasil cek lapangan atau tautan respon..."
              className="min-h-[72px]"
            />
          </ArcField>
        </form>
      </ArcDialog>

      {/* Delete Confirm Dialog */}
      <ArcDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        title="Hapus rekomendasi?"
        description={
          deleteTarget
            ? `Data "${deleteTarget.businessName}" (${deleteTarget.referenceCode}) akan dihapus permanen dari database.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <ArcButton
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Batal
            </ArcButton>
            <ArcButton
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="bg-danger hover:bg-danger/90 text-[var(--danger-foreground)]"
            >
              {deleting ? (
                <>
                  <Loader2 size={14} strokeWidth={1.85} className="animate-spin" aria-hidden="true" />
                  <span>Menghapus…</span>
                </>
              ) : (
                'Hapus'
              )}
            </ArcButton>
          </>
        }
      >
        <p className="text-sm text-secondary leading-relaxed">
          Tindakan ini tidak dapat dibatalkan.
          {deleteTarget?.status === 'completed'
            ? ' Data yang sudah tercatat di daftar Penerima Manfaat tidak ikut terhapus otomatis.'
            : ''}
        </p>
      </ArcDialog>

      <ArcLightbox
        photos={
          selected?.photoDataUrl
            ? [
                {
                  id: selected.id,
                  src: selected.photoDataUrl,
                  alt: `Lampiran foto usaha ${selected.businessName}`,
                  caption: `${selected.businessName} · ${selected.photo?.fileName || 'foto-umkm.jpg'}`,
                  aspect: '4/3',
                },
              ]
            : []
        }
        activeIndex={lightboxOpen && selected?.photoDataUrl ? 0 : null}
        onClose={() => setLightboxOpen(false)}
        onSelect={() => {}}
      />
    </div>
  );
}
