import { Component, useEffect, type ErrorInfo, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ArcToastProvider } from '@/src/components/arc';
import { AdminAuthProvider } from '@/src/hooks/useAdminAuth';
import { useSiteContent } from '@/src/hooks/useSiteContent';
import { ThemeProvider } from '@/src/hooks/useTheme';
import { PublicLayout } from '@/src/layouts/PublicLayout';
import { AdminLayout } from '@/src/layouts/AdminLayout';
import { startCampaignSettingsSync } from '@/src/services/campaignService';
import { startSiteContentSync } from '@/src/services/siteContentService';
import { applySiteFavicon } from '@/src/utils/favicon';
import { SinglePage } from '@/src/pages/public/SinglePage';
import { AdminLoginPage } from '@/src/pages/admin/AdminLoginPage';
import { AdminDashboardPage } from '@/src/pages/admin/AdminDashboardPage';
import { AdminRecommendationsPage } from '@/src/pages/admin/AdminRecommendationsPage';
import { AdminBeneficiariesPage } from '@/src/pages/admin/AdminBeneficiariesPage';
import { AdminDocumentationPage } from '@/src/pages/admin/AdminDocumentationPage';
import { AdminContentPage } from '@/src/pages/admin/AdminContentPage';
import { AdminSettingsPage } from '@/src/pages/admin/AdminSettingsPage';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
          <div className="max-w-md space-y-3 text-center">
            <h1 className="font-serif text-2xl font-medium">Terjadi kendala saat memuat</h1>
            <p className="text-sm text-secondary">
              Mohon muat ulang halaman ini. Jika kendala berlanjut, periksa koneksi internet atau
              masuk kembali sebagai administrator.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-foreground px-5 text-sm font-medium text-inverse cursor-pointer"
            >
              Muat ulang halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function FirestoreSyncBootstrap() {
  useEffect(() => {
    startCampaignSettingsSync();
    startSiteContentSync();
  }, []);
  return null;
}

function SiteFaviconSync() {
  const { hero } = useSiteContent();
  useEffect(() => {
    applySiteFavicon(hero.faviconUrl);
  }, [hero.faviconUrl]);
  return null;
}

export default function App() {
  return (
    <AppErrorBoundary>
      <ThemeProvider>
        <ArcToastProvider>
          <AdminAuthProvider>
            <FirestoreSyncBootstrap />
            <SiteFaviconSync />
            <BrowserRouter>
              <Routes>
                {/* Single-page Public Website */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<SinglePage />} />
                  <Route path="/about" element={<Navigate to="/#tentang" replace />} />
                  <Route path="/how-it-works" element={<Navigate to="/#cara-kerja" replace />} />
                  <Route path="/recommend" element={<Navigate to="/#rekomendasi" replace />} />
                  <Route path="/documentation" element={<Navigate to="/#dokumentasi" replace />} />
                  <Route
                    path="/documentation/:id"
                    element={<Navigate to="/#dokumentasi" replace />}
                  />
                  <Route path="/contact" element={<Navigate to="/#kontak" replace />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>

                {/* Admin Auth Route (Firebase Google Sign-In) */}
                <Route path="/admin/login" element={<AdminLoginPage />} />

                {/* Protected Admin Dashboard Routes */}
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Navigate to="/admin/dashboard" replace />} />
                  <Route path="dashboard" element={<AdminDashboardPage />} />
                  <Route path="content" element={<AdminContentPage />} />
                  <Route path="recommendations" element={<AdminRecommendationsPage />} />
                  <Route path="beneficiaries" element={<AdminBeneficiariesPage />} />
                  <Route path="documentation" element={<AdminDocumentationPage />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </AdminAuthProvider>
        </ArcToastProvider>
      </ThemeProvider>
    </AppErrorBoundary>
  );
}
