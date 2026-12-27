import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import { ArcButton, ArcCallout, useArcToast } from '@/src/components/arc';
import { ThemeToggle } from '@/src/components/common/ThemeToggle';
import { useAdminAuth } from '@/src/hooks/useAdminAuth';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';

export function AdminLoginPage() {
  useDocumentTitle('Masuk Administrator');
  const { isAuthenticated, authReady, signInWithGoogle } = useAdminAuth();
  const { notify } = useArcToast();
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (authReady && isAuthenticated) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  async function handleGoogleLogin() {
    setError(null);
    setSubmitting(true);
    try {
      const result = await signInWithGoogle();
      if (!result.ok) {
        setError(result.error ?? 'Gagal masuk dengan Google.');
        return;
      }
      notify({
        tone: 'success',
        title: 'Berhasil masuk',
        description: 'Selamat datang di dashboard administrator #BannerBersama.',
      });
      navigate('/admin/dashboard', { replace: true });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col justify-between px-6 py-10 arc-enter">
      <div className="mx-auto w-full max-w-[1200px] flex items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-secondary hover:text-foreground transition-colors"
        >
          <ArrowLeft size={16} strokeWidth={1.85} aria-hidden="true" />
          <span>Kembali ke #BannerBersama</span>
        </Link>
        <ThemeToggle />
      </div>

      <div className="mx-auto w-full max-w-[460px] py-10">
        <div className="space-y-2 mb-8">
          <p className="font-serif text-xl font-semibold text-foreground">#BannerBersama</p>
          <h1 className="font-serif text-3xl font-medium tracking-[-0.015em] text-foreground">
            Masuk administrator
          </h1>
          <p className="text-sm leading-relaxed text-secondary">
            Gunakan akun Google penyelenggara yang terdaftar untuk mengelola rekomendasi, penerima
            manfaat, dokumentasi, konten beranda, dan pengaturan situs.
          </p>
        </div>

        <div className="arc-panel p-7 space-y-5">
          {error && (
            <ArcCallout tone="danger" title="Tidak dapat masuk">
              {error}
            </ArcCallout>
          )}

          <div className="flex items-start gap-3 rounded-[var(--radius-control)] border border-border-subtle bg-surface-raised p-4 text-xs leading-relaxed text-secondary">
            <ShieldCheck size={16} strokeWidth={1.85} className="text-accent shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Autentikasi dilindungi oleh Firebase Authentication. Hanya akun Google administrator
              yang terverifikasi yang dapat mengakses panel ini.
            </span>
          </div>

          <ArcButton
            type="button"
            className="w-full justify-center min-h-[44px]"
            disabled={submitting || !authReady}
            onClick={handleGoogleLogin}
          >
            {submitting || !authReady ? (
              <>
                <Loader2 size={16} strokeWidth={1.85} className="animate-spin" aria-hidden="true" />
                <span>{authReady ? 'Menghubungkan ke Google…' : 'Memeriksa sesi…'}</span>
              </>
            ) : (
              <>
                <svg
                  className="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                <span>Masuk dengan Google</span>
              </>
            )}
          </ArcButton>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1200px] text-xs text-muted">
        #BannerBersama · Portal Administrator
      </div>
    </div>
  );
}
