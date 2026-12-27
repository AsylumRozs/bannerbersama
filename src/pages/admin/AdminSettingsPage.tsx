import { useEffect, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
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
import { LoadingState } from '@/src/components/common/StateViews';
import {
  getCampaignSettings,
  resetCampaignSettings,
  updateCampaignSettings,
} from '@/src/services/campaignService';
import type { CampaignSettings } from '@/src/types';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { isValidEmail } from '@/src/utils/validation';

export function AdminSettingsPage() {
  useDocumentTitle('Pengaturan & Kontak');
  const { notify } = useArcToast();

  const [form, setForm] = useState<CampaignSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getCampaignSettings().then((res) => setForm(res.data));
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form) return;

    if (!form.campaignName.trim() || !form.organizerName.trim()) {
      setError('Judul kampanye dan identitas penyelenggara wajib diisi.');
      return;
    }

    if (!isValidEmail(form.contactEmail)) {
      setError('Mohon masukkan alamat email yang valid.');
      return;
    }

    const trimmedFormUrl = form.googleFormUrl.trim();
    if (!trimmedFormUrl || !/^https?:\/\//i.test(trimmedFormUrl)) {
      setError('Tautan Google Forms wajib diawali dengan https:// atau http://.');
      return;
    }

    const trimmedIgUrl = form.instagramUrl.trim();
    if (trimmedIgUrl && !/^https?:\/\//i.test(trimmedIgUrl)) {
      setError('Tautan profil Instagram wajib diawali dengan https:// atau http://.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const result = await updateCampaignSettings({
        ...form,
        whatsappNumber: form.whatsappNumber.replace(/\D/g, ''),
        instagramUrl: trimmedIgUrl || 'https://instagram.com/',
        googleFormUrl: trimmedFormUrl,
        socialHandle: form.instagramHandle,
      });
      setForm(result.data);
      notify({
        tone: 'success',
        title: 'Pengaturan & kontak disimpan',
        description: 'Perubahan langsung tampil pada bagian Hubungi penyelenggara dan tombol navbar.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    const result = await resetCampaignSettings();
    setForm(result.data);
    setConfirmReset(false);
    notify({ tone: 'info', title: 'Pengaturan dikembalikan ke bawaan' });
  }

  if (!form) {
    return <LoadingState label="Memuat pengaturan situs…" />;
  }

  return (
    <div className="space-y-8 arc-enter max-w-[780px]">
      <SectionHeader
        headingLevel="h1"
        kicker="Konfigurasi & kontak"
        title="Pengaturan & hubungi penyelenggara"
        description="Semua perubahan nama penyelenggara, nomor WhatsApp, Instagram, email, serta tautan Google Forms langsung diterapkan pada halaman publik."
      />

      {error && (
        <ArcCallout tone="danger" title="Periksa isian">
          {error}
        </ArcCallout>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6 border-t border-border pt-6">
        <ArcField id="set-title" label="Judul kampanye" required>
          <ArcInput
            id="set-title"
            value={form.campaignName}
            onChange={(e) => setForm((p) => (p ? { ...p, campaignName: e.target.value } : p))}
          />
        </ArcField>

        <ArcField id="set-desc" label="Deskripsi singkat kampanye">
          <ArcTextarea
            id="set-desc"
            rows={3}
            value={form.tagline}
            onChange={(e) => setForm((p) => (p ? { ...p, tagline: e.target.value } : p))}
            className="min-h-[84px]"
          />
        </ArcField>

        <ArcField id="set-org" label="Nama penyelenggara" required>
          <ArcInput
            id="set-org"
            value={form.organizerName}
            onChange={(e) => setForm((p) => (p ? { ...p, organizerName: e.target.value } : p))}
            placeholder="Contoh: Komunitas #BannerBersama"
          />
        </ArcField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ArcField id="set-wa-display" label="Nomor WhatsApp (tampilan)">
            <ArcInput
              id="set-wa-display"
              value={form.whatsappDisplay}
              onChange={(e) => setForm((p) => (p ? { ...p, whatsappDisplay: e.target.value } : p))}
              placeholder="+62 812-3456-7890"
            />
          </ArcField>

          <ArcField
            id="set-wa-num"
            label="Nomor WhatsApp (tautan wa.me)"
            hint="Gunakan kode negara tanpa +, contoh: 6281234567890"
          >
            <ArcInput
              id="set-wa-num"
              inputMode="tel"
              value={form.whatsappNumber}
              onChange={(e) => setForm((p) => (p ? { ...p, whatsappNumber: e.target.value } : p))}
              placeholder="6281234567890"
            />
          </ArcField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ArcField id="set-ig" label="Username Instagram">
            <ArcInput
              id="set-ig"
              value={form.instagramHandle}
              onChange={(e) => setForm((p) => (p ? { ...p, instagramHandle: e.target.value } : p))}
              placeholder="@bannerbersama.id"
            />
          </ArcField>

          <ArcField id="set-ig-url" label="Tautan profil Instagram">
            <ArcInput
              id="set-ig-url"
              type="url"
              value={form.instagramUrl}
              onChange={(e) => setForm((p) => (p ? { ...p, instagramUrl: e.target.value } : p))}
              placeholder="https://instagram.com/bannerbersama.id"
            />
          </ArcField>
        </div>

        <ArcField id="set-email" label="Email penyelenggara" required>
          <ArcInput
            id="set-email"
            type="email"
            value={form.contactEmail}
            onChange={(e) => setForm((p) => (p ? { ...p, contactEmail: e.target.value } : p))}
            placeholder="bannerbersama@gmail.com"
          />
        </ArcField>

        <ArcField
          id="set-gform"
          label="Tautan Google Forms (tombol navbar)"
          required
          hint="Tombol Rekomendasikan UMKM di navbar akan membuka tautan ini. Formulir langsung di halaman utama tetap menyimpan data ke database web."
        >
          <ArcInput
            id="set-gform"
            type="url"
            placeholder="https://docs.google.com/forms/d/e/.../viewform"
            value={form.googleFormUrl}
            onChange={(e) => setForm((p) => (p ? { ...p, googleFormUrl: e.target.value } : p))}
          />
        </ArcField>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
          <ArcButton
            type="button"
            variant="outline"
            onClick={() => setConfirmReset(true)}
            disabled={saving}
          >
            Kembalikan bawaan
          </ArcButton>
          <ArcButton type="submit" disabled={saving}>
            {saving ? (
              <>
                <Loader2 size={15} strokeWidth={1.85} className="animate-spin" aria-hidden="true" />
                <span>Menyimpan…</span>
              </>
            ) : (
              'Simpan pengaturan'
            )}
          </ArcButton>
        </div>
      </form>

      <ArcDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Kembalikan pengaturan bawaan?"
        description="Seluruh perubahan pengaturan kontak akan direset ke nilai awal."
        size="sm"
        footer={
          <>
            <ArcButton variant="outline" onClick={() => setConfirmReset(false)}>
              Batal
            </ArcButton>
            <ArcButton onClick={handleReset}>Reset sekarang</ArcButton>
          </>
        }
      >
        <p className="text-sm text-secondary">
          Nilai penyelenggara, WhatsApp, Instagram, email, dan tautan Google Forms akan kembali ke
          bawaan.
        </p>
      </ArcDialog>
    </div>
  );
}
