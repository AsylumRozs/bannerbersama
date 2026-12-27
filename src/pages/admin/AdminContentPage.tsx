import { useState, type ChangeEvent } from 'react';
import { ImagePlus, Loader2, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import {
  ArcButton,
  ArcCallout,
  ArcDialog,
  ArcField,
  ArcInput,
  ArcTextarea,
  useArcToast,
} from '@/src/components/arc';
import { SectionHeader } from '@/src/components/common/SectionHeader';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { cn } from '@/src/lib/cn';
import {
  readSiteContent,
  resetSiteContent,
  saveSiteContent,
} from '@/src/services/siteContentService';
import type { PillarKey, SiteContent } from '@/src/types/siteContent';
import { DEFAULT_FAVICON_DATA_URL } from '@/src/utils/favicon';
import { compressImageToDataUrl, processFaviconToDataUrl } from '@/src/utils/image';
import { validateFaviconImage, validateRecommendationImage } from '@/src/utils/validation';

type ContentTab = 'hero' | 'about' | 'workflow' | 'sections';

const CONTENT_TABS: Array<{ key: ContentTab; label: string }> = [
  { key: 'hero', label: 'Hero & Slide' },
  { key: 'about', label: 'Tentang & Pilar' },
  { key: 'workflow', label: 'Cara Kerja' },
  { key: 'sections', label: 'Judul & Footer' },
];

export function AdminContentPage() {
  useDocumentTitle('Konten Beranda');
  const { notify } = useArcToast();

  const [tab, setTab] = useState<ContentTab>('hero');
  const [activePillarKey, setActivePillarKey] = useState<PillarKey>('tujuan');
  const [content, setContent] = useState<SiteContent>(() => readSiteContent());
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  async function handleImagePick(
    event: ChangeEvent<HTMLInputElement>,
    key: string,
    onDone: (dataUrl: string) => void,
  ) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';
    if (!file) return;

    const validationError = validateRecommendationImage(file);
    if (validationError) {
      setError(validationError);
      notify({ tone: 'error', title: 'Gambar tidak valid', description: validationError });
      return;
    }

    setUploadingKey(key);
    setError(null);
    try {
      const dataUrl = await compressImageToDataUrl(file, 1024, 0.65);
      onDone(dataUrl);
      notify({
        tone: 'info',
        title: 'Gambar dimuat',
        description: 'Klik "Simpan perubahan" untuk menerapkan ke halaman utama.',
      });
    } catch {
      notify({ tone: 'error', title: 'Gagal memproses gambar' });
    } finally {
      setUploadingKey(null);
    }
  }

  async function handleFaviconPick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';
    if (!file) return;

    const validationError = validateFaviconImage(file);
    if (validationError) {
      setError(validationError);
      notify({ tone: 'error', title: 'Ikon tidak valid', description: validationError });
      return;
    }

    setUploadingKey('hero-favicon');
    setError(null);
    try {
      const dataUrl = await processFaviconToDataUrl(file, 128);
      setContent((prev) => ({
        ...prev,
        hero: { ...prev.hero, faviconUrl: dataUrl },
      }));
      notify({
        tone: 'info',
        title: 'Ikon website dimuat',
        description: 'Klik "Simpan perubahan" untuk menerapkan ke tab browser.',
      });
    } catch {
      notify({ tone: 'error', title: 'Gagal memproses ikon website' });
    } finally {
      setUploadingKey(null);
    }
  }

  async function handleSave() {
    setError(null);
    if (content.hero.slides.length === 0) {
      setError('Minimal harus ada 1 slide hero.');
      return;
    }
    setSaving(true);
    try {
      const result = await saveSiteContent(content);
      if (!result.ok) {
        setError(result.error ?? 'Gagal menyimpan konten beranda.');
        notify({ tone: 'error', title: 'Gagal menyimpan', description: result.error });
        return;
      }
      notify({
        tone: 'success',
        title: 'Konten beranda disimpan',
        description: 'Seluruh perubahan teks dan gambar langsung diterapkan di semua perangkat.',
      });
    } catch {
      const msg = 'Gagal menyimpan ke Firebase. Pastikan sesi admin aktif lalu coba lagi.';
      setError(msg);
      notify({ tone: 'error', title: 'Gagal menyimpan', description: msg });
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setSaving(true);
    try {
      const fresh = await resetSiteContent();
      setContent(fresh);
      setConfirmReset(false);
      setError(null);
      notify({ tone: 'info', title: 'Konten dikembalikan ke bawaan' });
    } catch {
      notify({ tone: 'error', title: 'Gagal mereset konten beranda' });
    } finally {
      setSaving(false);
    }
  }

  function addSlide() {
    const nextNum = content.hero.slides.length + 1;
    setContent((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        slides: [
          ...prev.hero.slides,
          {
            id: `slide-${Date.now()}`,
            src: prev.about.imageSrc,
            alt: `Slide kegiatan ${nextNum}`,
            caption: `Kegiatan ${nextNum}`,
            positionClass: 'object-center',
          },
        ],
      },
    }));
  }

  function removeSlide(index: number) {
    if (content.hero.slides.length <= 1) return;
    setContent((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        slides: prev.hero.slides.filter((_, i) => i !== index),
      },
    }));
  }

  function addStep() {
    const nextNumber = String(content.howItWorks.steps.length + 1).padStart(2, '0');
    setContent((prev) => ({
      ...prev,
      howItWorks: {
        ...prev.howItWorks,
        steps: [
          ...prev.howItWorks.steps,
          {
            number: nextNumber,
            title: 'Langkah baru',
            description: 'Tuliskan penjelasan singkat langkah ini.',
          },
        ],
      },
    }));
  }

  function removeStep(index: number) {
    if (content.howItWorks.steps.length <= 1) return;
    setContent((prev) => ({
      ...prev,
      howItWorks: {
        ...prev.howItWorks,
        steps: prev.howItWorks.steps
          .filter((_, i) => i !== index)
          .map((step, i) => ({
            ...step,
            number: String(i + 1).padStart(2, '0'),
          })),
      },
    }));
  }

  const activePillarIndex = content.pillars.tabs.findIndex((t) => t.key === activePillarKey);
  const activePillar =
    content.pillars.tabs[activePillarIndex >= 0 ? activePillarIndex : 0];

  return (
    <div className="space-y-8 arc-enter max-w-[920px]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeader
          headingLevel="h1"
          kicker="Manajemen tampilan"
          title="Konten beranda"
          description="Ubah semua teks, judul, tombol, foto hero, gambar Tentang, pilar Tujuan/Misi/Nilai, langkah Cara Kerja, hingga footer langsung dari sini."
        />
        <div className="flex items-center gap-2 shrink-0">
          <ArcButton
            type="button"
            variant="outline"
            onClick={() => setConfirmReset(true)}
            disabled={saving}
          >
            <RotateCcw size={15} strokeWidth={1.85} aria-hidden="true" />
            <span>Reset</span>
          </ArcButton>
          <ArcButton type="button" onClick={handleSave} disabled={saving}>
            {saving ? (
              <Loader2 size={15} strokeWidth={1.85} className="animate-spin" aria-hidden="true" />
            ) : (
              <Save size={15} strokeWidth={1.85} aria-hidden="true" />
            )}
            <span>Simpan perubahan</span>
          </ArcButton>
        </div>
      </div>

      {error && (
        <ArcCallout tone="danger" title="Periksa perubahan">
          {error}
        </ArcCallout>
      )}

      {/* Section Tabs */}
      <div
        role="tablist"
        aria-label="Pilih bagian konten beranda"
        className="flex flex-wrap items-center gap-2 border-b border-border pb-4"
      >
        {CONTENT_TABS.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.key)}
              className={cn(
                'min-h-[38px] rounded-[var(--radius-pill)] border px-4 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                active
                  ? 'bg-foreground text-inverse border-foreground'
                  : 'bg-surface text-secondary border-border hover:border-border-strong hover:text-foreground',
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: HERO & SLIDES */}
      {tab === 'hero' && (
        <div className="space-y-8">
          <div className="arc-panel p-6 space-y-5">
            <div className="flex flex-col gap-1">
              <h2 className="font-serif text-xl font-medium text-foreground">
                Ikon website (Favicon)
              </h2>
              <p className="text-xs text-muted">
                Gambar kecil yang tampil di sebelah judul pada tab browser. Gunakan rasio persegi
                1:1 (PNG, SVG, WebP, JPG, atau ICO, maks. 2 MB).
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="flex items-center gap-4 shrink-0">
                <div className="h-14 w-14 overflow-hidden rounded-[var(--radius-control)] border border-border bg-surface-muted flex items-center justify-center p-1.5">
                  <img
                    src={content.hero.faviconUrl?.trim() || DEFAULT_FAVICON_DATA_URL}
                    alt="Pratinjau ikon website"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="rounded-t-xl border border-border bg-surface-raised px-3.5 py-2 flex items-center gap-2.5 max-w-[230px] shadow-xs">
                  <img
                    src={content.hero.faviconUrl?.trim() || DEFAULT_FAVICON_DATA_URL}
                    alt=""
                    aria-hidden="true"
                    className="h-4 w-4 rounded-[3px] object-contain shrink-0"
                  />
                  <span className="text-xs font-medium text-foreground truncate">
                    #BannerBersama
                  </span>
                  <X size={12} strokeWidth={2} className="text-muted shrink-0" aria-hidden="true" />
                </div>
              </div>

              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="hero-favicon-upload"
                    className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-[var(--radius-control)] border border-border bg-surface px-3.5 text-xs font-medium text-foreground hover:bg-surface-raised transition-colors cursor-pointer"
                  >
                    {uploadingKey === 'hero-favicon' ? (
                      <Loader2 size={14} strokeWidth={1.85} className="animate-spin" />
                    ) : (
                      <ImagePlus size={14} strokeWidth={1.85} />
                    )}
                    <span>
                      {uploadingKey === 'hero-favicon' ? 'Memproses…' : 'Unggah ikon'}
                    </span>
                    <input
                      id="hero-favicon-upload"
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon,.ico"
                      className="sr-only"
                      onChange={handleFaviconPick}
                    />
                  </label>

                  {content.hero.faviconUrl && (
                    <ArcButton
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setContent((p) => ({
                          ...p,
                          hero: { ...p.hero, faviconUrl: '' },
                        }))
                      }
                    >
                      <Trash2 size={14} strokeWidth={1.85} className="text-danger" />
                      <span className="text-xs text-danger">Pakai ikon bawaan</span>
                    </ArcButton>
                  )}
                </div>

                <ArcField id="hero-favicon-url" label="Atau tempel tautan ikon">
                  <ArcInput
                    id="hero-favicon-url"
                    placeholder="https://.../favicon.png"
                    value={
                      content.hero.faviconUrl?.startsWith('data:')
                        ? '(Ikon hasil unggahan)'
                        : (content.hero.faviconUrl ?? '')
                    }
                    disabled={Boolean(content.hero.faviconUrl?.startsWith('data:'))}
                    onChange={(e) =>
                      setContent((p) => ({
                        ...p,
                        hero: { ...p.hero, faviconUrl: e.target.value },
                      }))
                    }
                  />
                </ArcField>
              </div>
            </div>
          </div>

          <div className="arc-panel p-6 space-y-5">
            <h2 className="font-serif text-xl font-medium text-foreground">Teks utama hero</h2>

            <ArcField id="hero-kicker" label="Label kecil di atas judul">
              <ArcInput
                id="hero-kicker"
                value={content.hero.kicker}
                onChange={(e) =>
                  setContent((p) => ({ ...p, hero: { ...p.hero, kicker: e.target.value } }))
                }
              />
            </ArcField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ArcField id="hero-t1" label="Judul baris 1">
                <ArcInput
                  id="hero-t1"
                  value={content.hero.titleLine1}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      hero: { ...p.hero, titleLine1: e.target.value },
                    }))
                  }
                />
              </ArcField>
              <ArcField id="hero-t2" label="Judul baris 2">
                <ArcInput
                  id="hero-t2"
                  value={content.hero.titleLine2}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      hero: { ...p.hero, titleLine2: e.target.value },
                    }))
                  }
                />
              </ArcField>
            </div>

            <ArcField id="hero-desc" label="Deskripsi singkat">
              <ArcTextarea
                id="hero-desc"
                rows={3}
                value={content.hero.description}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    hero: { ...p.hero, description: e.target.value },
                  }))
                }
              />
            </ArcField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ArcField id="hero-cta1" label="Teks tombol utama">
                <ArcInput
                  id="hero-cta1"
                  value={content.hero.primaryCtaLabel}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      hero: { ...p.hero, primaryCtaLabel: e.target.value },
                    }))
                  }
                />
              </ArcField>
              <ArcField id="hero-cta2" label="Teks tombol kedua">
                <ArcInput
                  id="hero-cta2"
                  value={content.hero.secondaryCtaLabel}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      hero: { ...p.hero, secondaryCtaLabel: e.target.value },
                    }))
                  }
                />
              </ArcField>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl font-medium text-foreground">
                  Gambar slide hero ({content.hero.slides.length})
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Unggah foto dari perangkat (otomatis dikompres) atau tempel tautan gambar.
                </p>
              </div>
              <ArcButton type="button" variant="outline" size="sm" onClick={addSlide}>
                <Plus size={15} strokeWidth={2} aria-hidden="true" />
                <span>Tambah slide</span>
              </ArcButton>
            </div>

            <div className="space-y-4">
              {content.hero.slides.map((slide, idx) => {
                const uploadId = `hero-slide-file-${idx}`;
                const isUploading = uploadingKey === uploadId;
                return (
                  <div
                    key={slide.id}
                    className="arc-panel p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-start"
                  >
                    <div className="md:col-span-4 space-y-2.5">
                      <div className="aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-control)] border border-border bg-surface-muted">
                        <img
                          src={slide.src}
                          alt={slide.alt}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <label
                        htmlFor={uploadId}
                        className="inline-flex w-full min-h-[38px] items-center justify-center gap-2 rounded-[var(--radius-control)] border border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-raised transition-colors cursor-pointer"
                      >
                        {isUploading ? (
                          <Loader2 size={14} strokeWidth={1.85} className="animate-spin" />
                        ) : (
                          <ImagePlus size={14} strokeWidth={1.85} />
                        )}
                        <span>{isUploading ? 'Memproses…' : 'Ganti foto'}</span>
                        <input
                          id={uploadId}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="sr-only"
                          onChange={(e) =>
                            handleImagePick(e, uploadId, (dataUrl) => {
                              setContent((p) => {
                                const slides = [...p.hero.slides];
                                slides[idx] = { ...slides[idx], src: dataUrl };
                                return { ...p, hero: { ...p.hero, slides } };
                              });
                            })
                          }
                        />
                      </label>
                    </div>

                    <div className="md:col-span-8 space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-muted">
                          Slide {String(idx + 1).padStart(2, '0')}
                        </span>
                        <ArcButton
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={content.hero.slides.length <= 1}
                          onClick={() => removeSlide(idx)}
                          aria-label={`Hapus slide ${idx + 1}`}
                        >
                          <Trash2 size={14} strokeWidth={1.85} className="text-danger" />
                          <span className="text-xs text-danger">Hapus</span>
                        </ArcButton>
                      </div>

                      <ArcField id={`slide-cap-${idx}`} label="Caption singkat">
                        <ArcInput
                          id={`slide-cap-${idx}`}
                          value={slide.caption}
                          onChange={(e) =>
                            setContent((p) => {
                              const slides = [...p.hero.slides];
                              slides[idx] = { ...slides[idx], caption: e.target.value };
                              return { ...p, hero: { ...p.hero, slides } };
                            })
                          }
                        />
                      </ArcField>

                      <ArcField id={`slide-alt-${idx}`} label="Deskripsi gambar (alt text)">
                        <ArcInput
                          id={`slide-alt-${idx}`}
                          value={slide.alt}
                          onChange={(e) =>
                            setContent((p) => {
                              const slides = [...p.hero.slides];
                              slides[idx] = { ...slides[idx], alt: e.target.value };
                              return { ...p, hero: { ...p.hero, slides } };
                            })
                          }
                        />
                      </ArcField>

                      <ArcField id={`slide-url-${idx}`} label="Tautan / sumber gambar">
                        <ArcInput
                          id={`slide-url-${idx}`}
                          value={slide.src.startsWith('data:') ? '(Foto hasil unggahan)' : slide.src}
                          disabled={slide.src.startsWith('data:')}
                          onChange={(e) =>
                            setContent((p) => {
                              const slides = [...p.hero.slides];
                              slides[idx] = { ...slides[idx], src: e.target.value };
                              return { ...p, hero: { ...p.hero, slides } };
                            })
                          }
                        />
                      </ArcField>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TENTANG & PILAR */}
      {tab === 'about' && (
        <div className="space-y-8">
          <div className="arc-panel p-6 space-y-5">
            <h2 className="font-serif text-xl font-medium text-foreground">Bagian Tentang</h2>

            <ArcField id="about-kicker" label="Label kecil">
              <ArcInput
                id="about-kicker"
                value={content.about.kicker}
                onChange={(e) =>
                  setContent((p) => ({ ...p, about: { ...p.about, kicker: e.target.value } }))
                }
              />
            </ArcField>

            <ArcField id="about-title" label="Judul bagian">
              <ArcInput
                id="about-title"
                value={content.about.title}
                onChange={(e) =>
                  setContent((p) => ({ ...p, about: { ...p.about, title: e.target.value } }))
                }
              />
            </ArcField>

            <ArcField id="about-desc" label="Paragraf penjelasan">
              <ArcTextarea
                id="about-desc"
                rows={4}
                value={content.about.description}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    about: { ...p.about, description: e.target.value },
                  }))
                }
              />
            </ArcField>

            <ArcField id="about-quote" label="Kutipan visi">
              <ArcTextarea
                id="about-quote"
                rows={2}
                value={content.about.quote}
                onChange={(e) =>
                  setContent((p) => ({ ...p, about: { ...p.about, quote: e.target.value } }))
                }
              />
            </ArcField>

            <div className="border-t border-border pt-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              <div className="md:col-span-5 space-y-2.5">
                <div className="aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-control)] border border-border bg-surface-muted">
                  <img
                    src={content.about.imageSrc}
                    alt={content.about.imageAlt}
                    className="h-full w-full object-cover"
                  />
                </div>
                <label
                  htmlFor="about-img-upload"
                  className="inline-flex w-full min-h-[38px] items-center justify-center gap-2 rounded-[var(--radius-control)] border border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-raised transition-colors cursor-pointer"
                >
                  {uploadingKey === 'about-img' ? (
                    <Loader2 size={14} strokeWidth={1.85} className="animate-spin" />
                  ) : (
                    <ImagePlus size={14} strokeWidth={1.85} />
                  )}
                  <span>
                    {uploadingKey === 'about-img' ? 'Memproses…' : 'Ganti foto Tentang'}
                  </span>
                  <input
                    id="about-img-upload"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) =>
                      handleImagePick(e, 'about-img', (dataUrl) =>
                        setContent((p) => ({
                          ...p,
                          about: { ...p.about, imageSrc: dataUrl },
                        })),
                      )
                    }
                  />
                </label>
              </div>
              <div className="md:col-span-7 space-y-3.5">
                <ArcField id="about-img-cap" label="Keterangan foto (caption)">
                  <ArcInput
                    id="about-img-cap"
                    value={content.about.imageCaption}
                    onChange={(e) =>
                      setContent((p) => ({
                        ...p,
                        about: { ...p.about, imageCaption: e.target.value },
                      }))
                    }
                  />
                </ArcField>
                <ArcField id="about-img-alt" label="Deskripsi gambar (alt text)">
                  <ArcInput
                    id="about-img-alt"
                    value={content.about.imageAlt}
                    onChange={(e) =>
                      setContent((p) => ({
                        ...p,
                        about: { ...p.about, imageAlt: e.target.value },
                      }))
                    }
                  />
                </ArcField>
                <ArcField id="about-img-url" label="Tautan / sumber gambar">
                  <ArcInput
                    id="about-img-url"
                    value={
                      content.about.imageSrc.startsWith('data:')
                        ? '(Foto hasil unggahan)'
                        : content.about.imageSrc
                    }
                    disabled={content.about.imageSrc.startsWith('data:')}
                    onChange={(e) =>
                      setContent((p) => ({
                        ...p,
                        about: { ...p.about, imageSrc: e.target.value },
                      }))
                    }
                  />
                </ArcField>
              </div>
            </div>
          </div>

          <div className="arc-panel p-6 space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-serif text-xl font-medium text-foreground">
                Tujuan, Misi & Nilai Utama
              </h2>
              <div className="inline-flex items-center gap-1 rounded-full bg-surface-muted p-1">
                {content.pillars.tabs.map((pillar) => {
                  const active = pillar.key === activePillar.key;
                  return (
                    <button
                      key={pillar.key}
                      type="button"
                      onClick={() => setActivePillarKey(pillar.key)}
                      className={cn(
                        'min-h-[34px] rounded-full px-3.5 text-xs font-medium cursor-pointer transition-colors',
                        active
                          ? 'bg-foreground text-inverse'
                          : 'text-secondary hover:text-foreground',
                      )}
                    >
                      {pillar.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <ArcField id="pillars-kicker" label="Label kecil bagian pilar">
              <ArcInput
                id="pillars-kicker"
                value={content.pillars.kicker}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    pillars: { ...p.pillars, kicker: e.target.value },
                  }))
                }
              />
            </ArcField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ArcField id="pillar-label" label="Nama tab">
                <ArcInput
                  id="pillar-label"
                  value={activePillar.label}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      pillars: {
                        ...p.pillars,
                        tabs: p.pillars.tabs.map((t) =>
                          t.key === activePillar.key ? { ...t, label: e.target.value } : t,
                        ),
                      },
                    }))
                  }
                />
              </ArcField>
              <ArcField id="pillar-summary" label="Kalimat ringkas">
                <ArcInput
                  id="pillar-summary"
                  value={activePillar.summary}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      pillars: {
                        ...p.pillars,
                        tabs: p.pillars.tabs.map((t) =>
                          t.key === activePillar.key ? { ...t, summary: e.target.value } : t,
                        ),
                      },
                    }))
                  }
                />
              </ArcField>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border">
              {activePillar.items.map((item, idx) => (
                <div
                  key={`${activePillar.key}-${idx}`}
                  className="rounded-[var(--radius-control)] border border-border bg-surface-raised p-4 space-y-3"
                >
                  <p className="font-mono text-xs text-accent">{item.number}</p>
                  <ArcField id={`pillar-item-t-${idx}`} label="Judul poin">
                    <ArcInput
                      id={`pillar-item-t-${idx}`}
                      value={item.title}
                      onChange={(e) =>
                        setContent((p) => ({
                          ...p,
                          pillars: {
                            ...p.pillars,
                            tabs: p.pillars.tabs.map((t) =>
                              t.key === activePillar.key
                                ? {
                                    ...t,
                                    items: t.items.map((it, i) =>
                                      i === idx ? { ...it, title: e.target.value } : it,
                                    ),
                                  }
                                : t,
                            ),
                          },
                        }))
                      }
                    />
                  </ArcField>
                  <ArcField id={`pillar-item-d-${idx}`} label="Deskripsi">
                    <ArcTextarea
                      id={`pillar-item-d-${idx}`}
                      rows={2}
                      value={item.description}
                      onChange={(e) =>
                        setContent((p) => ({
                          ...p,
                          pillars: {
                            ...p.pillars,
                            tabs: p.pillars.tabs.map((t) =>
                              t.key === activePillar.key
                                ? {
                                    ...t,
                                    items: t.items.map((it, i) =>
                                      i === idx ? { ...it, description: e.target.value } : it,
                                    ),
                                  }
                                : t,
                            ),
                          },
                        }))
                      }
                      className="min-h-[68px]"
                    />
                  </ArcField>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CARA KERJA */}
      {tab === 'workflow' && (
        <div className="space-y-6">
          <div className="arc-panel p-6 space-y-4">
            <h2 className="font-serif text-xl font-medium text-foreground">Judul Cara Kerja</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ArcField id="wf-kicker" label="Label kecil">
                <ArcInput
                  id="wf-kicker"
                  value={content.howItWorks.kicker}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      howItWorks: { ...p.howItWorks, kicker: e.target.value },
                    }))
                  }
                />
              </ArcField>
              <ArcField id="wf-title" label="Judul bagian">
                <ArcInput
                  id="wf-title"
                  value={content.howItWorks.title}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      howItWorks: { ...p.howItWorks, title: e.target.value },
                    }))
                  }
                />
              </ArcField>
            </div>
            <ArcField id="wf-desc" label="Deskripsi singkat">
              <ArcInput
                id="wf-desc"
                value={content.howItWorks.description}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    howItWorks: { ...p.howItWorks, description: e.target.value },
                  }))
                }
              />
            </ArcField>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-serif text-xl font-medium text-foreground">
                Daftar langkah ({content.howItWorks.steps.length})
              </h2>
              <ArcButton type="button" variant="outline" size="sm" onClick={addStep}>
                <Plus size={15} strokeWidth={2} aria-hidden="true" />
                <span>Tambah langkah</span>
              </ArcButton>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {content.howItWorks.steps.map((step, idx) => (
                <div key={`${step.number}-${idx}`} className="arc-panel p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-accent">{step.number}</span>
                    <ArcButton
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={content.howItWorks.steps.length <= 1}
                      onClick={() => removeStep(idx)}
                      aria-label={`Hapus langkah ${step.number}`}
                    >
                      <Trash2 size={14} strokeWidth={1.85} className="text-danger" />
                    </ArcButton>
                  </div>
                  <ArcField id={`wf-step-t-${idx}`} label="Judul langkah">
                    <ArcInput
                      id={`wf-step-t-${idx}`}
                      value={step.title}
                      onChange={(e) =>
                        setContent((p) => {
                          const steps = [...p.howItWorks.steps];
                          steps[idx] = { ...steps[idx], title: e.target.value };
                          return { ...p, howItWorks: { ...p.howItWorks, steps } };
                        })
                      }
                    />
                  </ArcField>
                  <ArcField id={`wf-step-d-${idx}`} label="Penjelasan">
                    <ArcTextarea
                      id={`wf-step-d-${idx}`}
                      rows={3}
                      value={step.description}
                      onChange={(e) =>
                        setContent((p) => {
                          const steps = [...p.howItWorks.steps];
                          steps[idx] = { ...steps[idx], description: e.target.value };
                          return { ...p, howItWorks: { ...p.howItWorks, steps } };
                        })
                      }
                      className="min-h-[82px]"
                    />
                  </ArcField>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: JUDUL BAGIAN & FOOTER */}
      {tab === 'sections' && (
        <div className="space-y-6">
          <div className="arc-panel p-6 space-y-4">
            <h2 className="font-serif text-xl font-medium text-foreground">
              Judul Dokumentasi Penyerahan
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ArcField id="doc-h-kicker" label="Label kecil">
                <ArcInput
                  id="doc-h-kicker"
                  value={content.documentationHeading.kicker}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      documentationHeading: { ...p.documentationHeading, kicker: e.target.value },
                    }))
                  }
                />
              </ArcField>
              <ArcField id="doc-h-title" label="Judul bagian">
                <ArcInput
                  id="doc-h-title"
                  value={content.documentationHeading.title}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      documentationHeading: { ...p.documentationHeading, title: e.target.value },
                    }))
                  }
                />
              </ArcField>
            </div>
            <ArcField id="doc-h-desc" label="Deskripsi">
              <ArcTextarea
                id="doc-h-desc"
                rows={2}
                value={content.documentationHeading.description}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    documentationHeading: {
                      ...p.documentationHeading,
                      description: e.target.value,
                    },
                  }))
                }
                className="min-h-[72px]"
              />
            </ArcField>
          </div>

          <div className="arc-panel p-6 space-y-4">
            <h2 className="font-serif text-xl font-medium text-foreground">
              Judul Rekomendasikan UMKM
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ArcField id="rec-h-kicker" label="Label kecil">
                <ArcInput
                  id="rec-h-kicker"
                  value={content.recommendHeading.kicker}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      recommendHeading: { ...p.recommendHeading, kicker: e.target.value },
                    }))
                  }
                />
              </ArcField>
              <ArcField id="rec-h-title" label="Judul bagian">
                <ArcInput
                  id="rec-h-title"
                  value={content.recommendHeading.title}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      recommendHeading: { ...p.recommendHeading, title: e.target.value },
                    }))
                  }
                />
              </ArcField>
            </div>
            <ArcField id="rec-h-desc" label="Deskripsi">
              <ArcTextarea
                id="rec-h-desc"
                rows={2}
                value={content.recommendHeading.description}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    recommendHeading: { ...p.recommendHeading, description: e.target.value },
                  }))
                }
                className="min-h-[72px]"
              />
            </ArcField>
          </div>

          <div className="arc-panel p-6 space-y-4">
            <h2 className="font-serif text-xl font-medium text-foreground">
              Judul Hubungi Penyelenggara
            </h2>
            <p className="text-xs text-muted">
              Untuk mengubah nama penyelenggara, nomor WhatsApp, Instagram, Email, dan tautan Google
              Forms, buka menu <strong>Pengaturan</strong>.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ArcField id="con-h-kicker" label="Label kecil">
                <ArcInput
                  id="con-h-kicker"
                  value={content.contactHeading.kicker}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      contactHeading: { ...p.contactHeading, kicker: e.target.value },
                    }))
                  }
                />
              </ArcField>
              <ArcField id="con-h-title" label="Judul bagian">
                <ArcInput
                  id="con-h-title"
                  value={content.contactHeading.title}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      contactHeading: { ...p.contactHeading, title: e.target.value },
                    }))
                  }
                />
              </ArcField>
            </div>
            <ArcField id="con-h-desc" label="Deskripsi">
              <ArcTextarea
                id="con-h-desc"
                rows={2}
                value={content.contactHeading.description}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    contactHeading: { ...p.contactHeading, description: e.target.value },
                  }))
                }
                className="min-h-[72px]"
              />
            </ArcField>
          </div>

          <div className="arc-panel p-6 space-y-4">
            <h2 className="font-serif text-xl font-medium text-foreground">Footer situs</h2>
            <ArcField id="ft-desc" label="Deskripsi di bawah logo footer">
              <ArcTextarea
                id="ft-desc"
                rows={2}
                value={content.footer.description}
                onChange={(e) =>
                  setContent((p) => ({
                    ...p,
                    footer: { ...p.footer, description: e.target.value },
                  }))
                }
                className="min-h-[72px]"
              />
            </ArcField>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ArcField id="ft-copy" label="Nama hak cipta">
                <ArcInput
                  id="ft-copy"
                  value={content.footer.copyrightText}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      footer: { ...p.footer, copyrightText: e.target.value },
                    }))
                  }
                />
              </ArcField>
              <ArcField id="ft-note" label="Catatan kanan bawah footer">
                <ArcInput
                  id="ft-note"
                  value={content.footer.note}
                  onChange={(e) =>
                    setContent((p) => ({
                      ...p,
                      footer: { ...p.footer, note: e.target.value },
                    }))
                  }
                />
              </ArcField>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Save Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
        <ArcButton
          type="button"
          variant="outline"
          onClick={() => setConfirmReset(true)}
          disabled={saving}
        >
          Kembalikan bawaan
        </ArcButton>
        <ArcButton type="button" onClick={handleSave} disabled={saving}>
          {saving ? (
            <Loader2 size={15} strokeWidth={1.85} className="animate-spin" aria-hidden="true" />
          ) : (
            <Save size={15} strokeWidth={1.85} aria-hidden="true" />
          )}
          <span>Simpan perubahan</span>
        </ArcButton>
      </div>

      <ArcDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Kembalikan konten beranda bawaan?"
        description="Seluruh teks, slide, dan foto yang diubah akan kembali ke pengaturan awal."
        size="sm"
        footer={
          <>
            <ArcButton variant="outline" onClick={() => setConfirmReset(false)}>
              Batal
            </ArcButton>
            <ArcButton onClick={handleReset}>Reset konten</ArcButton>
          </>
        }
      >
        <p className="text-sm text-secondary">
          Tindakan ini tidak menghapus data Rekomendasi, Penerima Manfaat, atau Dokumentasi.
        </p>
      </ArcDialog>
    </div>
  );
}
