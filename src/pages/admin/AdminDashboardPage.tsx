import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Copy,
  Flag,
  Image as ImageIcon,
  Inbox,
  Loader2,
  Mail,
  MessageSquare,
  Plus,
  Trash2,
} from 'lucide-react';
import { ArcButton, ArcDialog, useArcToast } from '@/src/components/arc';
import {
  RECOMMENDATION_STATUS_META,
  RECOMMENDATION_STATUS_ORDER,
  RecommendationStatusBadge,
} from '@/src/components/admin/RecommendationStatusUI';
import { SectionHeader } from '@/src/components/common/SectionHeader';
import { ErrorState, LoadingState } from '@/src/components/common/StateViews';
import { useAsyncData } from '@/src/hooks/useAsyncData';
import { useCampaignSettings } from '@/src/hooks/useCampaignSettings';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { cn } from '@/src/lib/cn';
import { beneficiaryService } from '@/src/services/beneficiaryService';
import {
  deleteContactInquiry,
  listContactInquiriesForAdmin,
} from '@/src/services/campaignService';
import { recommendationService } from '@/src/services/recommendationService';
import type { ContactInquiry, RecommendationStatus } from '@/src/types';
import { formatEditorialDate } from '@/src/utils/format';

const TOPIC_LABELS: Record<ContactInquiry['topic'], string> = {
  general: 'Pertanyaan umum',
  'recommendation-followup': 'Tindak lanjut',
  'press-media': 'Media / liputan',
  'local-collaboration': 'Kolaborasi',
};

export function AdminDashboardPage() {
  useDocumentTitle('Ringkasan Dashboard');
  const { notify } = useArcToast();
  const settings = useCampaignSettings();

  const [inquiriesOverride, setInquiriesOverride] = useState<ContactInquiry[] | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContactInquiry | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { data, status, error, reload } = useAsyncData(async () => {
    const [recs, bens, inqs] = await Promise.all([
      recommendationService.listRecommendationsForAdmin(),
      beneficiaryService.listBeneficiaries(),
      listContactInquiriesForAdmin(),
    ]);
    setInquiriesOverride(null);
    return {
      recommendations: recs.data,
      beneficiaries: bens.data,
      inquiries: inqs.data,
    };
  }, []);

  const recommendations = data?.recommendations ?? [];
  const beneficiaries = data?.beneficiaries ?? [];
  const inquiries = inquiriesOverride ?? data?.inquiries ?? [];

  const statusCounts: Record<RecommendationStatus, number> = {
    pending: 0,
    reviewing: 0,
    approved: 0,
    rejected: 0,
    completed: 0,
  };
  for (const item of recommendations) {
    statusCounts[item.status] += 1;
  }

  const queueCount = statusCounts.pending + statusCounts.reviewing;
  const bannersDistributed = beneficiaries.filter((item) => item.stage === 'installed').length;
  const recentRecommendations = recommendations.slice(0, 6);

  async function handleCopyFormLink() {
    try {
      await navigator.clipboard.writeText(settings.googleFormUrl);
      notify({
        tone: 'success',
        title: 'Link Google Forms disalin',
        description: settings.googleFormUrl,
      });
    } catch {
      notify({
        tone: 'error',
        title: 'Gagal menyalin link',
        description: settings.googleFormUrl,
      });
    }
  }

  async function handleConfirmDeleteInquiry() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteContactInquiry(deleteTarget.id);
      setInquiriesOverride((prev) =>
        (prev ?? data?.inquiries ?? []).filter((entry) => entry.id !== deleteTarget.id),
      );
      notify({
        tone: 'success',
        title: 'Pesan dihapus',
        description: `Pesan dari ${deleteTarget.name} telah dihapus.`,
      });
      setDeleteTarget(null);
    } catch {
      notify({
        tone: 'error',
        title: 'Gagal menghapus pesan',
        description: 'Silakan coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-8 arc-enter">
      {/* Header + Quick Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeader
          headingLevel="h1"
          kicker="Ringkasan admin"
          title="Dashboard #BannerBersama"
          description="Pantau rekomendasi masuk, antrean verifikasi, pemasangan banner, dan pesan pengunjung dalam satu tampilan."
        />
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <ArcButton variant="outline" size="sm" onClick={handleCopyFormLink}>
            <Copy size={14} strokeWidth={1.85} aria-hidden="true" />
            <span>Salin Link Form</span>
          </ArcButton>
          <Link
            to="/admin/recommendations?new=1"
            className="inline-flex items-center justify-center gap-2 min-h-[38px] px-4 py-2 text-xs font-medium rounded-[var(--radius-pill)] bg-accent text-[var(--accent-foreground)] hover:bg-accent-strong transition-colors whitespace-nowrap"
          >
            <Plus size={15} strokeWidth={2} aria-hidden="true" />
            <span>Tambah Rekomendasi</span>
          </Link>
        </div>
      </div>

      {status === 'loading' && <LoadingState label="Menghitung ringkasan data…" />}
      {status === 'error' && (
        <ErrorState
          title="Gagal memuat ringkasan"
          message={error ?? 'Tidak dapat memuat data dashboard.'}
          onRetry={reload}
        />
      )}

      {status === 'success' && (
        <>
          {/* Compact 4-Metric Row + Slim Status Strip */}
          <div className="space-y-3">
            <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <Link
                to="/admin/recommendations"
                className="arc-panel p-5 flex items-start justify-between gap-3 hover:border-border-strong transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <dt className="text-xs font-medium text-muted">Total rekomendasi</dt>
                  <dd className="font-serif text-3xl font-medium tabular-nums text-foreground leading-none pt-1">
                    {recommendations.length}
                  </dd>
                  <p className="text-[11px] text-secondary truncate">Semua pengajuan masuk</p>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface-muted text-foreground">
                  <Inbox size={16} strokeWidth={1.85} aria-hidden="true" />
                </span>
              </Link>

              <Link
                to="/admin/recommendations?status=pending"
                className={cn(
                  'arc-panel p-5 flex items-start justify-between gap-3 transition-colors',
                  queueCount > 0
                    ? 'border-warning/35 hover:border-warning/60'
                    : 'hover:border-border-strong',
                )}
              >
                <div className="space-y-1 min-w-0">
                  <dt className="text-xs font-medium text-muted">Perlu ditinjau</dt>
                  <dd
                    className={cn(
                      'font-serif text-3xl font-medium tabular-nums leading-none pt-1',
                      queueCount > 0 ? 'text-warning' : 'text-foreground',
                    )}
                  >
                    {queueCount}
                  </dd>
                  <p className="text-[11px] text-secondary truncate">
                    {statusCounts.pending} menunggu · {statusCounts.reviewing} ditinjau
                  </p>
                </div>
                <span
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border',
                    queueCount > 0
                      ? 'border-warning/35 bg-warning-subtle text-warning'
                      : 'border-border bg-surface-muted text-muted',
                  )}
                >
                  <Clock size={16} strokeWidth={1.85} aria-hidden="true" />
                </span>
              </Link>

              <Link
                to="/admin/beneficiaries"
                className="arc-panel p-5 flex items-start justify-between gap-3 hover:border-border-strong transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <dt className="text-xs font-medium text-muted">Banner terpasang</dt>
                  <dd className="font-serif text-3xl font-medium tabular-nums text-foreground leading-none pt-1">
                    {bannersDistributed}
                  </dd>
                  <p className="text-[11px] text-secondary truncate">
                    Dari {beneficiaries.length} penerima manfaat
                  </p>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-accent/25 bg-accent-subtle text-accent">
                  <Flag size={16} strokeWidth={1.85} aria-hidden="true" />
                </span>
              </Link>

              <a
                href="#pesan-masuk"
                className="arc-panel p-5 flex items-start justify-between gap-3 hover:border-border-strong transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <dt className="text-xs font-medium text-muted">Pesan kontak</dt>
                  <dd className="font-serif text-3xl font-medium tabular-nums text-foreground leading-none pt-1">
                    {inquiries.length}
                  </dd>
                  <p className="text-[11px] text-secondary truncate">Dari halaman Hubungi Kami</p>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface-muted text-foreground">
                  <MessageSquare size={16} strokeWidth={1.85} aria-hidden="true" />
                </span>
              </a>
            </dl>

            {/* Slim 5-Status Breakdown Bar */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {RECOMMENDATION_STATUS_ORDER.map((statusKey) => {
                const meta = RECOMMENDATION_STATUS_META[statusKey];
                const Icon = meta.icon;

                return (
                  <Link
                    key={statusKey}
                    to={`/admin/recommendations?status=${statusKey}`}
                    className="inline-flex items-center gap-2 min-h-[36px] px-3 py-1.5 rounded-[var(--radius-pill)] border border-border bg-surface hover:border-border-strong text-xs transition-colors"
                  >
                    <Icon size={13} strokeWidth={2} className={meta.iconClass} aria-hidden="true" />
                    <span className="text-secondary">{meta.label}</span>
                    <span className="font-semibold tabular-nums text-foreground">
                      {statusCounts[statusKey]}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* 2-Column Workspace: Recent Recommendations + Contact Messages */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Recent Recommendations */}
            <section className="lg:col-span-7 space-y-3.5 min-w-0">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-serif text-xl font-medium text-foreground">
                  Rekomendasi terbaru
                </h2>
                <Link
                  to="/admin/recommendations"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-accent-strong"
                >
                  <span>Kelola semua</span>
                  <ArrowRight size={15} strokeWidth={1.85} aria-hidden="true" />
                </Link>
              </div>

              <div className="overflow-x-auto border border-border rounded-[var(--radius-panel)] bg-surface">
                <table className="w-full min-w-[460px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-surface-muted/60 text-xs text-muted">
                      <th className="py-3 px-4 font-medium">Usaha</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium text-right">Tanggal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {recentRecommendations.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-10 px-4 text-center text-sm text-muted">
                          Belum ada rekomendasi masuk. Data baru dari formulir web maupun input
                          manual akan muncul di sini.
                        </td>
                      </tr>
                    ) : (
                      recentRecommendations.map((item) => (
                        <tr key={item.id} className="hover:bg-surface-raised transition-colors">
                          <td className="py-3.5 px-4">
                            <Link
                              to={`/admin/recommendations?detail=${item.id}`}
                              className="group block space-y-0.5"
                            >
                              <div className="flex items-center gap-1.5">
                                <span className="font-medium text-foreground group-hover:text-accent transition-colors truncate max-w-[230px]">
                                  {item.businessName}
                                </span>
                                {item.photoDataUrl && (
                                  <span
                                    title="Ada lampiran foto"
                                    className="inline-flex items-center justify-center rounded-full bg-accent-subtle text-accent p-1 shrink-0"
                                  >
                                    <ImageIcon size={11} strokeWidth={2} aria-hidden="true" />
                                    <span className="sr-only">Ada lampiran foto</span>
                                  </span>
                                )}
                              </div>
                              <span className="block font-mono text-[11px] tabular-nums text-muted">
                                {item.referenceCode}
                              </span>
                            </Link>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <RecommendationStatusBadge status={item.status} />
                          </td>
                          <td className="py-3.5 px-4 text-right text-xs text-secondary tabular-nums whitespace-nowrap">
                            {formatEditorialDate(item.createdAt)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {recentRecommendations.length > 0 && (
                <p className="text-[11px] text-muted">
                  Klik nama usaha untuk langsung membuka detail dan lampiran fotonya.
                </p>
              )}
            </section>

            {/* Contact Inquiries Inbox */}
            <section id="pesan-masuk" className="lg:col-span-5 space-y-3.5 scroll-mt-24 min-w-0">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-serif text-xl font-medium text-foreground">
                  Pesan kontak masuk
                </h2>
                <span className="text-xs text-muted tabular-nums">
                  {inquiries.length} pesan
                </span>
              </div>

              <div className="border border-border rounded-[var(--radius-panel)] bg-surface divide-y divide-border overflow-hidden">
                {inquiries.length === 0 ? (
                  <div className="py-10 px-5 text-center space-y-1.5">
                    <Mail size={20} strokeWidth={1.7} className="mx-auto text-muted" aria-hidden="true" />
                    <p className="text-sm text-secondary">Belum ada pesan masuk.</p>
                    <p className="text-xs text-muted">
                      Pesan dari formulir Hubungi Kami akan tampil di sini.
                    </p>
                  </div>
                ) : (
                  inquiries.map((inq) => (
                    <article key={inq.id} className="p-4 space-y-2.5 hover:bg-surface-raised/60 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-medium text-foreground truncate">
                              {inq.name}
                            </p>
                            <span className="inline-flex items-center rounded-full border border-border bg-surface-muted px-2 py-0.5 text-[10px] font-medium text-secondary">
                              {TOPIC_LABELS[inq.topic]}
                            </span>
                          </div>
                          <p className="text-xs text-muted truncate">{inq.email}</p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Hapus pesan dari ${inq.name}`}
                          title="Hapus pesan"
                          onClick={() => setDeleteTarget(inq)}
                          className="shrink-0 inline-flex items-center justify-center h-8 w-8 rounded-[var(--radius-control)] text-muted hover:text-danger hover:bg-danger-subtle/60 transition-colors cursor-pointer"
                        >
                          <Trash2 size={14} strokeWidth={1.85} aria-hidden="true" />
                        </button>
                      </div>

                      <p className="text-xs leading-relaxed text-secondary whitespace-pre-line break-words">
                        {inq.message}
                      </p>

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span className="text-[11px] text-muted tabular-nums">
                          {formatEditorialDate(inq.submittedAt)}
                        </span>
                        <a
                          href={`mailto:${encodeURIComponent(inq.email)}?subject=${encodeURIComponent(`Balasan #BannerBersama — ${inq.name}`)}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-strong transition-colors"
                        >
                          <Mail size={12} strokeWidth={1.85} aria-hidden="true" />
                          <span>Balas email</span>
                        </a>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          </div>
        </>
      )}

      {/* Delete Inquiry Confirm Dialog */}
      <ArcDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        title="Hapus pesan kontak?"
        description={
          deleteTarget
            ? `Pesan dari "${deleteTarget.name}" (${deleteTarget.email}) akan dihapus permanen.`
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
              onClick={handleConfirmDeleteInquiry}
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
        <p className="text-sm text-secondary">Tindakan ini tidak dapat dibatalkan.</p>
      </ArcDialog>
    </div>
  );
}
