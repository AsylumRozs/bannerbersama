import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Eye, EyeOff, Loader2, Pencil, Plus, Search, Trash2 } from 'lucide-react';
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
  documentationService,
  type UpsertDocumentationInput,
} from '@/src/services/documentationService';
import {
  BUSINESS_CATEGORY_LABELS,
  type BusinessCategory,
  type DocumentationEntry,
} from '@/src/types';
import { formatEditorialDate } from '@/src/utils/format';
import { compressImageToDataUrl } from '@/src/utils/image';
import { validateRecommendationImage } from '@/src/utils/validation';

const EMPTY_FORM: UpsertDocumentationInput = {
  businessName: '',
  title: '',
  category: 'street-food',
  area: '',
  city: '',
  distributionDate: new Date().toISOString().slice(0, 10),
  shortDescription: '',
  storyText: '',
  size: '150 × 60 cm',
  material: 'Kanvas matte',
  finish: 'Mata ayam kuningan',
  mountedBy: 'Penyelenggara',
  beneficiaryId: '',
  coverImageUrl: '',
  beforeImageUrl: '',
  afterImageUrl: '',
  published: false,
};

export function AdminDocumentationPage() {
  useDocumentTitle('Kelola Dokumentasi');
  const { notify } = useArcToast();

  const [query, setQuery] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<DocumentationEntry | null>(null);
  const [form, setForm] = useState<UpsertDocumentationInput>(EMPTY_FORM);
  const [afterFile, setAfterFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DocumentationEntry | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { data, status, error, reload } = useAsyncData(async () => {
    const [docs, bens] = await Promise.all([
      documentationService.listAllDocumentationForAdmin(),
      beneficiaryService.listBeneficiaries(),
    ]);
    return { docs: docs.data, beneficiaries: bens.data };
  }, []);

  const beneficiaries = data?.beneficiaries ?? [];

  const filtered = useMemo(() => {
    const list = data?.docs ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) =>
      `${item.businessName} ${item.title} ${item.accessionNumber} ${item.area} ${item.city}`
        .toLowerCase()
        .includes(q),
    );
  }, [data, query]);

  function openCreate() {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      beneficiaryId: beneficiaries[0]?.id ?? '',
    });
    setAfterFile(null);
    setFormError(null);
    setDialogOpen(true);
  }

  function openEdit(item: DocumentationEntry) {
    setEditing(item);
    setForm({
      businessName: item.businessName,
      title: item.title,
      category: item.category,
      area: item.area,
      city: item.city,
      distributionDate: item.distributionDate.slice(0, 10),
      shortDescription: item.shortDescription,
      storyText: item.beneficiaryStory.join('\n\n'),
      size: item.bannerSpecs.size,
      material: item.bannerSpecs.material,
      finish: item.bannerSpecs.finish,
      mountedBy: item.bannerSpecs.mountedBy,
      beneficiaryId: item.beneficiaryId,
      coverImageUrl: item.coverImage,
      beforeImageUrl: item.beforePhoto.src,
      afterImageUrl: item.afterPhoto.src,
      published: item.published,
    });
    setAfterFile(null);
    setFormError(null);
    setDialogOpen(true);
  }

  async function handleSave() {
    if (!form.businessName.trim() || !form.title.trim() || !form.area.trim() || !form.city.trim()) {
      setFormError('Judul, nama usaha, area, dan kota wajib diisi.');
      return;
    }

    const fileErr = validateRecommendationImage(afterFile);
    if (fileErr) {
      setFormError(fileErr);
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const afterUrl = afterFile
        ? await compressImageToDataUrl(afterFile, 1024, 0.72)
        : form.afterImageUrl;

      const payload: UpsertDocumentationInput = {
        ...form,
        coverImageUrl: afterUrl || undefined,
        beforeImageUrl: afterUrl || undefined,
        afterImageUrl: afterUrl || undefined,
        distributionDate: new Date(form.distributionDate).toISOString(),
      };

      if (editing) {
        await documentationService.updateDocumentation(editing.id, payload);
        notify({ tone: 'success', title: 'Dokumentasi diperbarui' });
      } else {
        await documentationService.createDocumentation(payload);
        notify({ tone: 'success', title: 'Dokumentasi ditambahkan' });
      }
      setDialogOpen(false);
      reload();
    } catch {
      setFormError('Gagal menyimpan dokumentasi.');
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(item: DocumentationEntry) {
    try {
      await documentationService.updateDocumentation(item.id, { published: !item.published });
      notify({
        tone: 'success',
        title: !item.published ? 'Dokumentasi diterbitkan' : 'Dokumentasi disembunyikan (draf)',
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
      await documentationService.deleteDocumentation(deleteTarget.id);
      notify({ tone: 'success', title: 'Dokumentasi dihapus' });
      setDeleteTarget(null);
      reload();
    } catch {
      notify({ tone: 'error', title: 'Gagal menghapus dokumentasi' });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-8 arc-enter">
      <SectionHeader
        headingLevel="h1"
        kicker="Manajemen internal"
        title="Dokumentasi"
        description="Buat, sunting, hapus entri arsip, unggah foto lapangan, serta atur status terbit atau draf."
        action={
          <ArcButton onClick={openCreate}>
            <Plus size={16} strokeWidth={1.85} aria-hidden="true" />
            <span>Tambah dokumentasi</span>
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
          aria-label="Cari dokumentasi"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama usaha, judul, atau kode..."
          className="pl-10 min-h-[42px] py-2 text-sm"
        />
      </div>

      {status === 'loading' && <LoadingState label="Memuat daftar dokumentasi…" />}
      {status === 'error' && (
        <ErrorState
          title="Gagal memuat dokumentasi"
          message={error ?? 'Tidak dapat memuat daftar dokumentasi.'}
          onRetry={reload}
        />
      )}
      {status === 'success' && filtered.length === 0 && (
        <EmptyState
          title="Belum ada entri dokumentasi"
          description="Buat entri dokumentasi pertama atau sesuaikan pencarian."
          action={
            <ArcButton variant="outline" size="sm" onClick={openCreate}>
              Tambah dokumentasi
            </ArcButton>
          }
        />
      )}

      {status === 'success' && filtered.length > 0 && (
        <div className="border-t border-border divide-y divide-border">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="py-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
            >
              <div className="flex items-start gap-4 min-w-0">
                <div className="w-[88px] aspect-[4/3] shrink-0 overflow-hidden rounded-[var(--radius-control)] bg-surface-muted border border-border-subtle">
                  <img
                    src={item.coverImage}
                    alt={item.coverAlt}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-xs text-muted flex flex-wrap items-center gap-2">
                    <span className="font-mono tabular-nums">{item.accessionNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatEditorialDate(item.distributionDate)}</span>
                  </p>
                  <h2 className="font-serif text-lg font-medium text-foreground truncate">
                    {item.businessName}
                  </h2>
                  <p className="text-xs text-secondary truncate">{item.title}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <ArcButton
                  variant="outline"
                  size="sm"
                  onClick={() => handleTogglePublish(item)}
                >
                  {item.published ? (
                    <>
                      <Eye size={14} strokeWidth={1.85} className="text-success" aria-hidden="true" />
                      <span>Terbit</span>
                    </>
                  ) : (
                    <>
                      <EyeOff size={14} strokeWidth={1.85} className="text-muted" aria-hidden="true" />
                      <span>Draf</span>
                    </>
                  )}
                </ArcButton>

                <Link
                  to={`/documentation/${item.id}`}
                  aria-label={`Lihat halaman publik ${item.businessName}`}
                  className="inline-flex min-h-[38px] items-center gap-1 px-3 text-xs font-medium text-secondary hover:text-foreground border border-border rounded-[var(--radius-control)] bg-surface hover:bg-surface-muted"
                >
                  <span>Pratinjau</span>
                  <ArrowUpRight size={13} strokeWidth={1.85} aria-hidden="true" />
                </Link>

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
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <ArcDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={editing ? 'Edit dokumentasi' : 'Tambah dokumentasi'}
        description="Entri baru disimpan ke Firebase."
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
                'Simpan dokumentasi'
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
            <ArcField id="doc-business" label="Nama usaha" required>
              <ArcInput
                id="doc-business"
                value={form.businessName}
                onChange={(e) => setForm((p) => ({ ...p, businessName: e.target.value }))}
              />
            </ArcField>
            <ArcField id="doc-title" label="Judul dokumentasi" required>
              <ArcInput
                id="doc-title"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
            </ArcField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <ArcField id="doc-cat" label="Kategori">
              <ArcSelect
                id="doc-cat"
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
            <ArcField id="doc-date" label="Tanggal penyerahan">
              <ArcInput
                id="doc-date"
                type="date"
                value={form.distributionDate}
                onChange={(e) => setForm((p) => ({ ...p, distributionDate: e.target.value }))}
              />
            </ArcField>
            <ArcField id="doc-ben" label="Profil penerima">
              <ArcSelect
                id="doc-ben"
                value={form.beneficiaryId}
                onChange={(e) => setForm((p) => ({ ...p, beneficiaryId: e.target.value }))}
              >
                <option value="">— Belum terhubung —</option>
                {beneficiaries.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.businessName}
                  </option>
                ))}
              </ArcSelect>
            </ArcField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ArcField id="doc-area" label="Area / lingkungan" required>
              <ArcInput
                id="doc-area"
                value={form.area}
                onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))}
              />
            </ArcField>
            <ArcField id="doc-city" label="Kota" required>
              <ArcInput
                id="doc-city"
                value={form.city}
                onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
              />
            </ArcField>
          </div>

          <ArcField id="doc-desc" label="Deskripsi singkat">
            <ArcTextarea
              id="doc-desc"
              rows={2}
              value={form.shortDescription}
              onChange={(e) => setForm((p) => ({ ...p, shortDescription: e.target.value }))}
              className="min-h-[76px]"
            />
          </ArcField>

          <ArcField
            id="doc-story"
            label="Cerita penerima manfaat"
            hint="Pisahkan paragraf dengan baris baru."
          >
            <ArcTextarea
              id="doc-story"
              rows={4}
              value={form.storyText}
              onChange={(e) => setForm((p) => ({ ...p, storyText: e.target.value }))}
            />
          </ArcField>

          <ArcImageUpload
            id="doc-after"
            label="Foto sesudah dipasang banner"
            file={afterFile}
            onChange={setAfterFile}
          />

          <label className="flex items-center gap-3 text-sm text-foreground cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm((p) => ({ ...p, published: e.target.checked }))}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            <span>Terbitkan ke halaman publik Dokumentasi</span>
          </label>
        </div>
      </ArcDialog>

      {/* Delete Confirm Dialog */}
      <ArcDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus dokumentasi?"
        description={
          deleteTarget
            ? `Entri "${deleteTarget.businessName}" akan dihapus permanen dari database.`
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
