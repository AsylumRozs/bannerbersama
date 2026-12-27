import { useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, Loader2, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  ArcButton,
  ArcCallout,
  ArcDialog,
  ArcField,
  ArcImageUpload,
  ArcInput,
  ArcSelect,
  ArcTextarea,
  useArcToast,
} from '@/src/components/arc';
import { SectionHeader } from '@/src/components/common/SectionHeader';
import { EmptyState, ErrorState, LoadingState } from '@/src/components/common/StateViews';
import { useAsyncData } from '@/src/hooks/useAsyncData';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { beneficiaryService } from '@/src/services/beneficiaryService';
import {
  BENEFICIARY_STAGE_LABELS,
  BUSINESS_CATEGORY_LABELS,
  type Beneficiary,
  type BeneficiaryStage,
  type BusinessCategory,
  type UpsertBeneficiaryInput,
} from '@/src/types';
import { compressImageToDataUrl } from '@/src/utils/image';
import { validateRecommendationImage } from '@/src/utils/validation';

const EMPTY_FORM: UpsertBeneficiaryInput = {
  businessName: '',
  ownerName: '',
  category: 'street-food',
  area: '',
  city: '',
  operatingHours: '',
  businessSummary: '',
  stage: 'verified',
  material: 'Kanvas matte luar ruang',
  dimensions: '150 × 60 cm',
  mountingType: 'Tali gantung dengan mata ayam',
  distributionDate: '',
  beforeImageUrl: '',
  afterImageUrl: '',
  published: false,
  notes: '',
};

export function AdminBeneficiariesPage() {
  useDocumentTitle('Kelola Penerima Manfaat');
  const { notify } = useArcToast();

  const [query, setQuery] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Beneficiary | null>(null);
  const [form, setForm] = useState<UpsertBeneficiaryInput>(EMPTY_FORM);
  const [beforeFile, setBeforeFile] = useState<File | null>(null);
  const [afterFile, setAfterFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Beneficiary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { data, status, error, reload } = useAsyncData(
    () => beneficiaryService.listBeneficiaries(),
    [],
  );

  useEffect(() => {
    const sync = () => reload();
    window.addEventListener('bannerbersama:data-updated', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('bannerbersama:data-updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, [reload]);

  const filtered = useMemo(() => {
    const items = data?.data ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      `${item.businessName} ${item.ownerName} ${item.area} ${item.city} ${item.recordNumber}`
        .toLowerCase()
        .includes(q),
    );
  }, [data, query]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setBeforeFile(null);
    setAfterFile(null);
    setFormError(null);
    setDialogOpen(true);
  }

  function openEdit(item: Beneficiary) {
    setEditing(item);
    setForm({
      businessName: item.businessName,
      ownerName: item.ownerName,
      category: item.category,
      area: item.area,
      city: item.city,
      operatingHours: item.operatingHours ?? '',
      businessSummary: item.businessSummary,
      stage: item.stage,
      material: item.bannerSpec.material,
      dimensions: item.bannerSpec.dimensions,
      mountingType: item.bannerSpec.mountingType,
      distributionDate: item.distributionDate ? item.distributionDate.slice(0, 10) : '',
      beforeImageUrl: item.beforeImageUrl ?? '',
      afterImageUrl: item.afterImageUrl ?? '',
      published: item.published,
      notes: item.notes ?? '',
    });
    setBeforeFile(null);
    setAfterFile(null);
    setFormError(null);
    setDialogOpen(true);
  }

  async function handleSave() {
    if (!form.businessName.trim() || !form.ownerName.trim() || !form.area.trim() || !form.city.trim()) {
      setFormError('Nama usaha, nama pemilik, area, dan kota wajib diisi.');
      return;
    }

    const beforeErr = validateRecommendationImage(beforeFile);
    const afterErr = validateRecommendationImage(afterFile);
    if (beforeErr || afterErr) {
      setFormError(beforeErr || afterErr);
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const beforeUrl = beforeFile
        ? await compressImageToDataUrl(beforeFile, 1024, 0.72)
        : form.beforeImageUrl;
      const afterUrl = afterFile
        ? await compressImageToDataUrl(afterFile, 1024, 0.72)
        : form.afterImageUrl;

      const payload: UpsertBeneficiaryInput = {
        ...form,
        beforeImageUrl: beforeUrl || undefined,
        afterImageUrl: afterUrl || undefined,
        distributionDate: form.distributionDate
          ? new Date(form.distributionDate).toISOString()
          : undefined,
      };

      if (editing) {
        await beneficiaryService.updateBeneficiary(editing.id, payload);
        notify({ tone: 'success', title: 'Penerima manfaat diperbarui' });
      } else {
        await beneficiaryService.createBeneficiary(payload);
        notify({ tone: 'success', title: 'Penerima manfaat ditambahkan' });
      }
      setDialogOpen(false);
      reload();
    } catch {
      setFormError('Gagal menyimpan data penerima manfaat.');
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublished(item: Beneficiary) {
    try {
      await beneficiaryService.updateBeneficiary(item.id, { published: !item.published });
      notify({
        tone: 'success',
        title: !item.published ? 'Status diubah ke Publik' : 'Status diubah ke Draf',
      });
      reload();
    } catch {
      notify({ tone: 'error', title: 'Gagal mengubah status publikasi' });
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await beneficiaryService.deleteBeneficiary(deleteTarget.id);
      notify({ tone: 'success', title: 'Data penerima manfaat dihapus' });
      setDeleteTarget(null);
      reload();
    } catch {
      notify({ tone: 'error', title: 'Gagal menghapus data' });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-8 arc-enter">
      <SectionHeader
        headingLevel="h1"
        kicker="Manajemen internal"
        title="Penerima manfaat"
        description="Tambah, perbarui, hapus data usaha penerima, unggah foto sebelum/sesudah, dan atur status publikasi."
        action={
          <ArcButton onClick={openCreate}>
            <Plus size={16} strokeWidth={1.85} aria-hidden="true" />
            <span>Tambah penerima</span>
          </ArcButton>
        }
      />

      <div className="relative w-full sm:max-w-[340px]">
        <Search
          size={16}
          strokeWidth={1.85}
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
        />
        <ArcInput
          type="search"
          aria-label="Cari penerima manfaat"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama usaha, pemilik, atau kota..."
          className="pl-10 min-h-[42px] py-2 text-sm"
        />
      </div>

      {status === 'loading' && <LoadingState label="Memuat data penerima manfaat…" />}
      {status === 'error' && (
        <ErrorState
          title="Gagal memuat data"
          message={error ?? 'Tidak dapat memuat daftar penerima manfaat.'}
          onRetry={reload}
        />
      )}
      {status === 'success' && filtered.length === 0 && (
        <EmptyState
          title="Belum ada data penerima manfaat"
          description="Tambahkan penerima manfaat baru atau ubah kata kunci pencarian."
          action={
            <ArcButton variant="outline" size="sm" onClick={openCreate}>
              Tambah penerima
            </ArcButton>
          }
        />
      )}

      {status === 'success' && filtered.length > 0 && (
        <div className="overflow-x-auto border border-border rounded-[var(--radius-panel)] bg-surface">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-muted/60 text-xs text-muted">
                <th className="py-3.5 px-4 font-medium">Kode</th>
                <th className="py-3.5 px-4 font-medium">Usaha</th>
                <th className="py-3.5 px-4 font-medium">Kategori</th>
                <th className="py-3.5 px-4 font-medium">Tahap</th>
                <th className="py-3.5 px-4 font-medium">Publikasi</th>
                <th className="py-3.5 px-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-surface-raised">
                  <td className="py-4 px-4 font-mono text-xs tabular-nums text-muted whitespace-nowrap">
                    <span className="block">{item.recordNumber}</span>
                    {item.recommendationId && (
                      <span className="block font-sans text-[11px] text-completed mt-0.5">
                        Dari rekomendasi
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-4">
                    <p className="font-medium text-foreground">{item.businessName}</p>
                    <p className="text-xs text-muted mt-0.5">
                      {item.area}, {item.city}
                    </p>
                  </td>
                  <td className="py-4 px-4 text-secondary">
                    {BUSINESS_CATEGORY_LABELS[item.category]}
                  </td>
                  <td className="py-4 px-4 text-secondary whitespace-nowrap">
                    {BENEFICIARY_STAGE_LABELS[item.stage]}
                  </td>
                  <td className="py-4 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleTogglePublished(item)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground hover:text-accent cursor-pointer"
                    >
                      {item.published ? (
                        <>
                          <Eye size={14} strokeWidth={1.85} className="text-success" aria-hidden="true" />
                          <span>Publik</span>
                        </>
                      ) : (
                        <>
                          <EyeOff size={14} strokeWidth={1.85} className="text-muted" aria-hidden="true" />
                          <span>Draf</span>
                        </>
                      )}
                    </button>
                  </td>
                  <td className="py-4 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <ArcButton variant="outline" size="sm" onClick={() => openEdit(item)}>
                        <Pencil size={14} strokeWidth={1.85} aria-hidden="true" />
                        <span>Edit</span>
                      </ArcButton>
                      <ArcButton
                        variant="ghost"
                        size="sm"
                        aria-label={`Hapus ${item.businessName}`}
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

      {/* Create / Edit Dialog */}
      <ArcDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={editing ? 'Edit penerima manfaat' : 'Tambah penerima manfaat'}
        description="Perubahan disimpan ke Firebase."
        size="lg"
        footer={
          <>
            <ArcButton variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Batal
            </ArcButton>
            <ArcButton onClick={handleSave} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 size={15} strokeWidth={1.85} className="animate-spin" aria-hidden="true" />
                  <span>Menyimpan…</span>
                </>
              ) : (
                'Simpan data'
              )}
            </ArcButton>
          </>
        }
      >
        <div className="space-y-5">
          {formError && (
            <ArcCallout tone="danger" title="Periksa formulir">
              {formError}
            </ArcCallout>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ArcField id="ben-name" label="Nama usaha" required>
              <ArcInput
                id="ben-name"
                value={form.businessName}
                onChange={(e) => setForm((p) => ({ ...p, businessName: e.target.value }))}
              />
            </ArcField>
            <ArcField id="ben-owner" label="Nama pemilik" required>
              <ArcInput
                id="ben-owner"
                value={form.ownerName}
                onChange={(e) => setForm((p) => ({ ...p, ownerName: e.target.value }))}
              />
            </ArcField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ArcField id="ben-cat" label="Kategori">
              <ArcSelect
                id="ben-cat"
                value={form.category}
                onChange={(e) =>
                  setForm((p) => ({ ...p, category: e.target.value as BusinessCategory }))
                }
              >
                {(Object.keys(BUSINESS_CATEGORY_LABELS) as BusinessCategory[]).map((key) => (
                  <option key={key} value={key}>
                    {BUSINESS_CATEGORY_LABELS[key]}
                  </option>
                ))}
              </ArcSelect>
            </ArcField>
            <ArcField id="ben-stage" label="Tahap pelaksanaan">
              <ArcSelect
                id="ben-stage"
                value={form.stage}
                onChange={(e) =>
                  setForm((p) => ({ ...p, stage: e.target.value as BeneficiaryStage }))
                }
              >
                {(Object.keys(BENEFICIARY_STAGE_LABELS) as BeneficiaryStage[]).map((key) => (
                  <option key={key} value={key}>
                    {BENEFICIARY_STAGE_LABELS[key]}
                  </option>
                ))}
              </ArcSelect>
            </ArcField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ArcField id="ben-area" label="Area / lingkungan" required>
              <ArcInput
                id="ben-area"
                value={form.area}
                onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))}
              />
            </ArcField>
            <ArcField id="ben-city" label="Kota / kabupaten" required>
              <ArcInput
                id="ben-city"
                value={form.city}
                onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
              />
            </ArcField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <ArcField id="ben-dim" label="Ukuran banner">
              <ArcInput
                id="ben-dim"
                value={form.dimensions}
                onChange={(e) => setForm((p) => ({ ...p, dimensions: e.target.value }))}
              />
            </ArcField>
            <ArcField id="ben-mat" label="Bahan">
              <ArcInput
                id="ben-mat"
                value={form.material}
                onChange={(e) => setForm((p) => ({ ...p, material: e.target.value }))}
              />
            </ArcField>
            <ArcField id="ben-date" label="Tanggal serah terima">
              <ArcInput
                id="ben-date"
                type="date"
                value={form.distributionDate ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, distributionDate: e.target.value }))}
              />
            </ArcField>
          </div>

          <ArcField id="ben-summary" label="Ringkasan usaha">
            <ArcTextarea
              id="ben-summary"
              rows={3}
              value={form.businessSummary}
              onChange={(e) => setForm((p) => ({ ...p, businessSummary: e.target.value }))}
            />
          </ArcField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ArcImageUpload
              id="ben-before"
              label="Foto sebelum (opsional)"
              file={beforeFile}
              onChange={setBeforeFile}
            />
            <ArcImageUpload
              id="ben-after"
              label="Foto sesudah (opsional)"
              file={afterFile}
              onChange={setAfterFile}
            />
          </div>

          <label className="flex items-center gap-3 text-sm text-foreground cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm((p) => ({ ...p, published: e.target.checked }))}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            <span>Tandai siap dipublikasikan</span>
          </label>
        </div>
      </ArcDialog>

      {/* Delete Confirm Dialog */}
      <ArcDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus penerima manfaat?"
        description={
          deleteTarget
            ? `Data "${deleteTarget.businessName}" akan dihapus permanen dari database.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <ArcButton variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Batal
            </ArcButton>
            <ArcButton
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="bg-danger hover:bg-danger/90 text-[var(--danger-foreground)]"
            >
              {deleting ? 'Menghapus…' : 'Hapus'}
            </ArcButton>
          </>
        }
      >
        <p className="text-sm text-secondary">
          Tindakan ini tidak dapat dibatalkan.
        </p>
      </ArcDialog>
    </div>
  );
}
