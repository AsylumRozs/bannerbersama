import { useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Instagram,
  Mail,
  MessageCircle,
  UserRound,
} from 'lucide-react';
import {
  ArcButton,
  ArcExternalLinkButton,
  ArcField,
  ArcInput,
  ArcTextarea,
} from '@/src/components/arc';
import { SectionHeader } from '@/src/components/common/SectionHeader';
import { useCampaignSettings } from '@/src/hooks/useCampaignSettings';
import { useSiteContent } from '@/src/hooks/useSiteContent';
import { submitContactInquiry } from '@/src/services/campaignService';
import type { ContactInquiryInput } from '@/src/types';
import { validateContactInquiry, type ValidationErrors } from '@/src/utils/validation';

const INITIAL_FORM: ContactInquiryInput = {
  name: '',
  email: '',
  topic: 'general',
  message: '',
};

type CopyTarget = 'whatsapp' | 'instagram' | 'email';

export function ContactSection() {
  const settings = useCampaignSettings();
  const { contactHeading } = useSiteContent();
  const cleanWaDigits = settings.whatsappNumber.replace(/\D/g, '');
  const whatsappUrl = cleanWaDigits ? `https://wa.me/${cleanWaDigits}` : '#';

  const [form, setForm] = useState<ContactInquiryInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<ValidationErrors<ContactInquiryInput>>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState<CopyTarget | null>(null);

  async function handleCopy(target: CopyTarget, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(target);
      window.setTimeout(() => setCopied((c) => (c === target ? null : c)), 1800);
    } catch {
      // Ignore if clipboard unavailable
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const validation = validateContactInquiry(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setSubmitting(true);
    try {
      await submitContactInquiry(form);
      setSent(true);
      setForm(INITIAL_FORM);
      setErrors({});
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="kontak"
      className="scroll-mt-[84px] mx-auto max-w-[1200px] px-6 md:px-10 py-14 md:py-20 border-t border-border"
    >
      <SectionHeader
        kicker={contactHeading.kicker}
        title={contactHeading.title}
        description={contactHeading.description}
      />

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 border-t border-border divide-y divide-border text-sm">
          <div className="py-4 flex items-start gap-3">
            <UserRound size={17} strokeWidth={1.85} className="text-muted mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-xs text-muted">Penyelenggara</p>
              <p className="font-medium text-foreground">{settings.organizerName}</p>
            </div>
          </div>

          <div className="py-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <MessageCircle size={17} strokeWidth={1.85} className="text-muted mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs text-muted">WhatsApp</p>
                <p className="font-medium text-foreground tabular-nums truncate">
                  {settings.whatsappDisplay}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <ArcExternalLinkButton href={whatsappUrl} target="_blank" rel="noreferrer" variant="outline" size="sm">
                <ExternalLink size={13} strokeWidth={1.85} aria-hidden="true" />
              </ArcExternalLinkButton>
              <ArcButton variant="ghost" size="sm" onClick={() => handleCopy('whatsapp', `+${cleanWaDigits || settings.whatsappNumber}`)}>
                {copied === 'whatsapp' ? <Check size={14} strokeWidth={1.85} /> : <Copy size={14} strokeWidth={1.85} />}
              </ArcButton>
            </div>
          </div>

          <div className="py-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <Instagram size={17} strokeWidth={1.85} className="text-muted mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs text-muted">Instagram</p>
                <p className="font-medium text-foreground truncate">{settings.instagramHandle}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <ArcExternalLinkButton href={settings.instagramUrl} target="_blank" rel="noreferrer" variant="outline" size="sm">
                <ExternalLink size={13} strokeWidth={1.85} aria-hidden="true" />
              </ArcExternalLinkButton>
              <ArcButton variant="ghost" size="sm" onClick={() => handleCopy('instagram', settings.instagramHandle)}>
                {copied === 'instagram' ? <Check size={14} strokeWidth={1.85} /> : <Copy size={14} strokeWidth={1.85} />}
              </ArcButton>
            </div>
          </div>

          <div className="py-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <Mail size={17} strokeWidth={1.85} className="text-muted mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs text-muted">Email</p>
                <p className="font-medium text-foreground truncate">{settings.contactEmail}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <ArcExternalLinkButton href={`mailto:${settings.contactEmail}`} variant="outline" size="sm">
                <Mail size={13} strokeWidth={1.85} aria-hidden="true" />
              </ArcExternalLinkButton>
              <ArcButton variant="ghost" size="sm" onClick={() => handleCopy('email', settings.contactEmail)}>
                {copied === 'email' ? <Check size={14} strokeWidth={1.85} /> : <Copy size={14} strokeWidth={1.85} />}
              </ArcButton>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {sent ? (
            <div className="border border-success/30 bg-success-subtle rounded-[var(--radius-panel)] p-6 space-y-3">
              <div className="flex items-start gap-3">
                <CheckCircle2 size={20} strokeWidth={1.85} className="text-success shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="font-serif text-lg font-medium text-foreground">Pesan terkirim</h3>
                  <p className="text-sm text-secondary mt-1">
                    Terima kasih telah menghubungi kami. Pesan kamu sudah tersimpan untuk ditinjau
                    oleh penyelenggara #BannerBersama.
                  </p>
                </div>
              </div>
              <ArcButton variant="outline" size="sm" onClick={() => setSent(false)}>
                Tulis pesan lain
              </ArcButton>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <ArcField id="sp-contact-name" label="Nama" required error={errors.name}>
                  <ArcInput
                    id="sp-contact-name"
                    value={form.name}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, name: e.target.value }));
                      if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                    }}
                    placeholder="Nama lengkap"
                    hasError={Boolean(errors.name)}
                  />
                </ArcField>
                <ArcField id="sp-contact-email" label="Email" required error={errors.email}>
                  <ArcInput
                    id="sp-contact-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, email: e.target.value }));
                      if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                    }}
                    placeholder="nama@contoh.com"
                    hasError={Boolean(errors.email)}
                  />
                </ArcField>
              </div>
              <ArcField id="sp-contact-msg" label="Pesan singkat" required error={errors.message}>
                <ArcTextarea
                  id="sp-contact-msg"
                  rows={3}
                  value={form.message}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, message: e.target.value }));
                    if (errors.message) setErrors((p) => ({ ...p, message: undefined }));
                  }}
                  placeholder="Tuliskan pertanyaan atau kebutuhan kamu..."
                  hasError={Boolean(errors.message)}
                  className="min-h-[96px]"
                />
              </ArcField>
              <div className="flex justify-end">
                <ArcButton type="submit" disabled={submitting}>
                  {submitting ? 'Menyimpan…' : 'Kirim Pesan'}
                </ArcButton>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
