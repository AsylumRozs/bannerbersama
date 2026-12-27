import { useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import {
  ArcButton,
  ArcCallout,
  ArcField,
  ArcImageUpload,
  ArcInput,
  ArcSelect,
  ArcTextarea,
} from '@/src/components/arc';
import { SectionHeader } from '@/src/components/common/SectionHeader';
import { useSiteContent } from '@/src/hooks/useSiteContent';
import {
  DuplicateRecommendationError,
  PhotoTooLargeError,
  recommendationService,
} from '@/src/services/recommendationService';
import {
  BUSINESS_CATEGORY_LABELS,
  type BusinessCategory,
  type CreateRecommendationInput,
  type RecommendationSubmissionResult,
} from '@/src/types';
import {
  validateRecommendationImage,
  validateRecommendationInput,
  type ValidationErrors,
} from '@/src/utils/validation';

const SUCCESS_MESSAGE =
  'Terima kasih telah menjadi bagian dari #BannerBersama. Rekomendasi kamu telah diterima dan akan ditinjau oleh penyelenggara.';

const INITIAL_FORM: CreateRecommendationInput = {
  businessName: '',
  ownerName: '',
  category: 'street-food',
  fullAddress: '',
  businessWhatsapp: '',
  reason: '',
  photoFile: null,
  recommenderName: '',
  recommenderContact: '',
};

export function RecommendFormSection() {
  const { recommendHeading } = useSiteContent();
  const [form, setForm] = useState<CreateRecommendationInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<ValidationErrors<CreateRecommendationInput>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<RecommendationSubmissionResult | null>(null);
  const isSubmittingRef = useRef(false);

  function updateField<K extends keyof CreateRecommendationInput>(
    field: K,
    value: CreateRecommendationInput[K],
  ) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (submitError) {
      setSubmitError(null);
    }
  }

  function handlePhotoChange(file: File | null) {
    const imageError = validateRecommendationImage(file);
    if (imageError) {
      setForm((prev) => ({ ...prev, photoFile: null }));
      setErrors((prev) => ({ ...prev, photoFile: imageError }));
      return;
    }
    setForm((prev) => ({ ...prev, photoFile: file }));
    setErrors((prev) => ({ ...prev, photoFile: undefined }));
    if (submitError) {
      setSubmitError(null);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (isSubmittingRef.current) return;
    setSubmitError(null);

    const validation = validateRecommendationInput(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      const firstInvalidField = Object.keys(validation)[0];
      if (firstInvalidField) {
        document.getElementById(`sp-${firstInvalidField}`)?.focus();
      }
      return;
    }

    isSubmittingRef.current = true;
    setSubmitting(true);
    try {
      const result = await recommendationService.submitRecommendation(form);
      setReceipt(result.data);
      setForm(INITIAL_FORM);
      setErrors({});
    } catch (err: unknown) {
      if (err instanceof DuplicateRecommendationError || err instanceof PhotoTooLargeError) {
        setSubmitError(err.message);
      } else {
        setSubmitError(
          'Maaf, rekomendasi belum dapat disimpan saat ini. Silakan periksa isian kamu dan coba lagi.',
        );
      }
    } finally {
      isSubmittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <section
      id="rekomendasi"
      className="scroll-mt-[84px] mx-auto max-w-[1200px] px-6 md:px-10 py-14 md:py-20 border-t border-border"
    >
      <SectionHeader
        kicker={recommendHeading.kicker}
        title={recommendHeading.title}
        description={recommendHeading.description}
      />

      <div className="mt-10 border-t border-border pt-8">
        {receipt ? (
          <div
            role="status"
            aria-live="polite"
            className="border border-success/30 bg-success-subtle rounded-[var(--radius-panel)] p-7 md:p-8 space-y-5 max-w-[720px]"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2
                size={22}
                strokeWidth={1.85}
                className="text-success shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-2">
                <h3 className="font-serif text-2xl font-medium text-foreground">
                  Rekomendasi diterima
                </h3>
                <p className="text-[15px] leading-relaxed text-secondary">{SUCCESS_MESSAGE}</p>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-success/20 pt-4 text-sm">
              <div>
                <dt className="text-xs text-muted">Kode referensi</dt>
                <dd className="mt-0.5 font-mono font-medium tabular-nums text-foreground">
                  {receipt.referenceCode}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Lampiran foto</dt>
                <dd className="mt-0.5 text-foreground">
                  {receipt.hasPhoto ? 'Foto tervalidasi' : 'Tanpa foto'}
                </dd>
              </div>
            </dl>

            <ArcButton variant="outline" onClick={() => setReceipt(null)}>
              Kirim rekomendasi lain
            </ArcButton>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-7">
            {submitError && (
              <ArcCallout tone="danger" title="Rekomendasi tidak dapat dikirim">
                {submitError}
              </ArcCallout>
            )}

            <fieldset disabled={submitting} className="space-y-6 disabled:opacity-75">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <ArcField
                  id="sp-businessName"
                  label="Nama usaha / lapak"
                  required
                  error={errors.businessName}
                >
                  <ArcInput
                    id="sp-businessName"
                    value={form.businessName}
                    onChange={(e) => updateField('businessName', e.target.value)}
                    placeholder="Contoh: Warung Makan Bu Siti"
                    hasError={Boolean(errors.businessName)}
                  />
                </ArcField>

                <ArcField id="sp-ownerName" label="Nama pemilik (opsional)">
                  <ArcInput
                    id="sp-ownerName"
                    value={form.ownerName ?? ''}
                    onChange={(e) => updateField('ownerName', e.target.value)}
                    placeholder="Kosongkan bila belum tahu"
                  />
                </ArcField>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <ArcField
                  id="sp-category"
                  label="Kategori usaha"
                  required
                  error={errors.category}
                >
                  <ArcSelect
                    id="sp-category"
                    value={form.category}
                    onChange={(e) => updateField('category', e.target.value as BusinessCategory)}
                    hasError={Boolean(errors.category)}
                  >
                    {(Object.keys(BUSINESS_CATEGORY_LABELS) as BusinessCategory[]).map((key) => (
                      <option key={key} value={key}>
                        {BUSINESS_CATEGORY_LABELS[key]}
                      </option>
                    ))}
                  </ArcSelect>
                </ArcField>

                <ArcField
                  id="sp-businessWhatsapp"
                  label="WhatsApp usaha (opsional)"
                  error={errors.businessWhatsapp}
                >
                  <ArcInput
                    id="sp-businessWhatsapp"
                    type="tel"
                    inputMode="tel"
                    value={form.businessWhatsapp ?? ''}
                    onChange={(e) => updateField('businessWhatsapp', e.target.value)}
                    placeholder="Contoh: 081234567890"
                    hasError={Boolean(errors.businessWhatsapp)}
                  />
                </ArcField>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <ArcField
                  id="sp-fullAddress"
                  label="Alamat lengkap usaha"
                  required
                  error={errors.fullAddress}
                >
                  <ArcTextarea
                    id="sp-fullAddress"
                    rows={3}
                    value={form.fullAddress}
                    onChange={(e) => updateField('fullAddress', e.target.value)}
                    placeholder="Jalan, patokan, kecamatan, dan kota"
                    hasError={Boolean(errors.fullAddress)}
                    className="min-h-[104px]"
                  />
                </ArcField>

                <ArcField
                  id="sp-reason"
                  label="Alasan rekomendasi"
                  required
                  error={errors.reason}
                >
                  <ArcTextarea
                    id="sp-reason"
                    rows={3}
                    value={form.reason}
                    onChange={(e) => updateField('reason', e.target.value)}
                    placeholder="Ceritakan singkat produk usaha dan kondisi banner saat ini (min. 20 karakter)"
                    hasError={Boolean(errors.reason)}
                    className="min-h-[104px]"
                  />
                </ArcField>
              </div>

              <ArcImageUpload
                id="sp-photoFile"
                label="Foto usaha / lokasi (opsional)"
                file={form.photoFile ?? null}
                onChange={handlePhotoChange}
                error={errors.photoFile}
                disabled={submitting}
              />

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 border-t border-border-subtle pt-6">
                <ArcField
                  id="sp-recommenderName"
                  label="Nama kamu"
                  required
                  error={errors.recommenderName}
                >
                  <ArcInput
                    id="sp-recommenderName"
                    value={form.recommenderName}
                    onChange={(e) => updateField('recommenderName', e.target.value)}
                    placeholder="Nama lengkap atau panggilan"
                    hasError={Boolean(errors.recommenderName)}
                  />
                </ArcField>

                <ArcField
                  id="sp-recommenderContact"
                  label="Kontak kamu (opsional)"
                  error={errors.recommenderContact}
                >
                  <ArcInput
                    id="sp-recommenderContact"
                    value={form.recommenderContact ?? ''}
                    onChange={(e) => updateField('recommenderContact', e.target.value)}
                    placeholder="WhatsApp atau email"
                    hasError={Boolean(errors.recommenderContact)}
                  />
                </ArcField>
              </div>
            </fieldset>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-border pt-6">
              <p className="text-xs text-muted">
                Sepenuhnya gratis · Data pribadi hanya diakses penyelenggara dan tidak pernah
                ditampilkan ke publik.
              </p>
              <ArcButton type="submit" size="lg" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2
                      size={16}
                      strokeWidth={1.85}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                    <span>Mengirim…</span>
                  </>
                ) : (
                  'Kirim Rekomendasi'
                )}
              </ArcButton>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
