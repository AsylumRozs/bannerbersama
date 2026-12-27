import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import {
  ArcButton,
  ArcDialog,
  ArcInput,
  ArcLightbox,
  ArcSelect,
} from '@/src/components/arc';
import { EditorialImage } from '@/src/components/common/EditorialImage';
import { SectionHeader } from '@/src/components/common/SectionHeader';
import { EmptyState, ErrorState, LoadingState } from '@/src/components/common/StateViews';
import { useAsyncData } from '@/src/hooks/useAsyncData';
import { useSiteContent } from '@/src/hooks/useSiteContent';
import { beneficiaryService } from '@/src/services/beneficiaryService';
import {
  documentationService,
  type DocumentationSort,
} from '@/src/services/documentationService';
import {
  BUSINESS_CATEGORY_LABELS,
  type Beneficiary,
  type DocumentationEntry,
  type DocumentationPhoto,
} from '@/src/types';
import { formatEditorialDate } from '@/src/utils/format';

export function DocumentationSection() {
  const { documentationHeading } = useSiteContent();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<DocumentationSort>('latest');
  const [activeDoc, setActiveDoc] = useState<DocumentationEntry | null>(null);
  const [activeBeneficiary, setActiveBeneficiary] = useState<Beneficiary | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const { data, status, error, reload } = useAsyncData(
    () => documentationService.listDocumentation({ query, sort }),
    [query, sort],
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

  const entries = useMemo(() => data?.data ?? [], [data]);
  const hasActiveFilter = query.trim().length > 0;

  const lightboxPhotos: DocumentationPhoto[] = useMemo(() => {
    if (!activeDoc) return [];
    return [activeDoc.afterPhoto];
  }, [activeDoc]);

  async function openDetail(entry: DocumentationEntry) {
    setActiveDoc(entry);
    setActiveBeneficiary(null);
    const result = await beneficiaryService.getBeneficiaryById(entry.beneficiaryId);
    setActiveBeneficiary(result.data);
  }

  function openPhoto(photoId: string) {
    const idx = lightboxPhotos.findIndex((p) => p.id === photoId);
    if (idx >= 0) {
      setLightboxIndex(idx);
    }
  }

  return (
    <section
      id="dokumentasi"
      className="scroll-mt-[84px] mx-auto max-w-[1200px] px-6 md:px-10 py-14 md:py-20 border-t border-border"
    >
      <SectionHeader
        kicker={documentationHeading.kicker}
        title={documentationHeading.title}
        description={documentationHeading.description}
      />

      <div className="mt-8 border-b border-border pb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-[320px]">
            <Search
              size={16}
              strokeWidth={1.85}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            />
            <ArcInput
              type="search"
              aria-label="Cari dokumentasi berdasarkan nama usaha"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama usaha..."
              className="pl-10 min-h-[40px] py-2 text-sm"
            />
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <label htmlFor="sp-doc-sort" className="text-xs text-muted whitespace-nowrap">
              Urutkan
            </label>
            <ArcSelect
              id="sp-doc-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as DocumentationSort)}
              className="min-h-[40px] py-2 text-sm w-[150px]"
            >
              <option value="latest">Terbaru</option>
              <option value="oldest">Terlama</option>
            </ArcSelect>
          </div>
        </div>
      </div>

      <div className="mt-8">
        {status === 'loading' && <LoadingState label="Memuat arsip dokumentasi…" />}
        {status === 'error' && (
          <ErrorState
            title="Gagal memuat dokumentasi"
            message={error ?? 'Tidak dapat memuat arsip.'}
            onRetry={reload}
          />
        )}
        {status === 'success' && entries.length === 0 && (
          <EmptyState
            title={
              hasActiveFilter
                ? 'Tidak ada dokumentasi yang cocok'
                : 'Belum ada dokumentasi penyerahan'
            }
            description={
              hasActiveFilter
                ? 'Ubah atau hapus kata kunci pencarian untuk melihat seluruh dokumentasi.'
                : 'Dokumentasi akan tampil di sini setelah penyerahan banner pertama dipublikasikan.'
            }
            action={
              hasActiveFilter ? (
                <ArcButton
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setQuery('');
                    setSort('latest');
                  }}
                >
                  Atur ulang pencarian
                </ArcButton>
              ) : undefined
            }
          />
        )}

        {status === 'success' && entries.length > 0 && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {entries.map((entry) => (
              <article
                key={entry.id}
                className="flex flex-col gap-4 border-b border-border pb-8 group"
              >
                <button
                  type="button"
                  onClick={() => openDetail(entry)}
                  className="block w-full text-left cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <EditorialImage
                      src={entry.afterPhoto.src}
                      alt={entry.afterPhoto.alt}
                      aspectClassName="aspect-[16/10]"
                      imgClassName="transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.02]"
                    />
                    <p className="text-[11px] text-muted">Sesudah banner terpasang</p>
                  </div>
                </button>

                <div className="space-y-2">
                  <p className="text-xs text-muted flex flex-wrap items-center gap-2">
                    <span className="font-mono tabular-nums">{entry.accessionNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{BUSINESS_CATEGORY_LABELS[entry.category]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatEditorialDate(entry.distributionDate)}</span>
                  </p>
                  <h3 className="font-serif text-xl font-medium text-foreground">
                    <button
                      type="button"
                      onClick={() => openDetail(entry)}
                      className="text-left hover:text-accent transition-colors cursor-pointer"
                    >
                      {entry.businessName}
                    </button>
                  </h3>
                  <p className="text-sm leading-relaxed text-secondary">
                    {entry.shortDescription}
                  </p>
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="text-xs text-muted">
                      {entry.area}, {entry.city}
                    </span>
                    <button
                      type="button"
                      onClick={() => openDetail(entry)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-strong cursor-pointer shrink-0"
                    >
                      <span>Lihat detail</span>
                      <ArrowUpRight size={14} strokeWidth={1.85} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Inline Detail Modal (stays on the same single page) */}
      <ArcDialog
        open={Boolean(activeDoc)}
        onClose={() => setActiveDoc(null)}
        title={activeDoc ? activeDoc.businessName : 'Detail Dokumentasi'}
        description={
          activeDoc
            ? `${activeDoc.accessionNumber} · ${BUSINESS_CATEGORY_LABELS[activeDoc.category]} · ${activeDoc.area}, ${activeDoc.city} · ${formatEditorialDate(activeDoc.distributionDate)}`
            : undefined
        }
        size="lg"
        footer={
          <ArcButton variant="outline" onClick={() => setActiveDoc(null)}>
            Tutup
          </ArcButton>
        }
      >
        {activeDoc && (
          <div className="space-y-6">
            <button
              type="button"
              onClick={() => openPhoto(activeDoc.afterPhoto.id)}
              className="w-full text-left cursor-pointer group"
            >
              <EditorialImage
                src={activeDoc.afterPhoto.src}
                alt={activeDoc.afterPhoto.alt}
                caption="Sesudah banner terpasang · Klik foto untuk memperbesar"
                aspectClassName="aspect-[16/9]"
                imgClassName="transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.015]"
              />
            </button>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-b border-border py-4 text-sm">
              <div>
                <dt className="text-xs text-muted">Lokasi</dt>
                <dd className="mt-0.5 text-foreground">
                  {activeDoc.area}, {activeDoc.city}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Tanggal penyerahan</dt>
                <dd className="mt-0.5 text-foreground tabular-nums">
                  {formatEditorialDate(activeDoc.distributionDate)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Ukuran &amp; bahan</dt>
                <dd className="mt-0.5 text-foreground">
                  {activeDoc.bannerSpecs.size} · {activeDoc.bannerSpecs.material}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Profil usaha</dt>
                <dd className="mt-0.5 text-secondary">
                  {activeBeneficiary?.businessSummary ?? activeDoc.shortDescription}
                </dd>
              </div>
            </dl>

            <div className="space-y-3 text-[15px] leading-relaxed text-secondary">
              <h3 className="font-serif text-lg font-medium text-foreground">
                Cerita penerima manfaat
              </h3>
              {activeDoc.beneficiaryStory.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
        )}
      </ArcDialog>

      <ArcLightbox
        photos={lightboxPhotos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onSelect={setLightboxIndex}
      />
    </section>
  );
}
