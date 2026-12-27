import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { collection, getCountFromServer, query, where } from 'firebase/firestore';
import {
  Camera,
  ChevronLeft,
  FilePenLine,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useArcToast } from '@/src/components/arc';
import { LoadingState } from '@/src/components/common/StateViews';
import { ThemeToggle } from '@/src/components/common/ThemeToggle';
import { useAdminAuth } from '@/src/hooks/useAdminAuth';
import { cn } from '@/src/lib/cn';
import { db } from '@/src/lib/firebase';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Ringkasan', icon: LayoutDashboard },
  { to: '/admin/content', label: 'Konten Beranda', icon: FilePenLine },
  { to: '/admin/recommendations', label: 'Rekomendasi', icon: Inbox },
  { to: '/admin/beneficiaries', label: 'Penerima Manfaat', icon: Users },
  { to: '/admin/documentation', label: 'Dokumentasi', icon: Camera },
  { to: '/admin/settings', label: 'Pengaturan', icon: Settings },
] as const;

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const { user, isAuthenticated, authReady, signOut } = useAdminAuth();
  const { notify } = useArcToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authReady || !isAuthenticated) {
      setPendingCount(0);
      return;
    }

    let active = true;

    async function loadPendingCount() {
      try {
        const q = query(
          collection(db, 'recommendations'),
          where('status', '==', 'pending'),
        );
        const snap = await getCountFromServer(q);
        if (active) {
          setPendingCount(snap.data().count);
        }
      } catch {
        // Silently keep previous badge value if unavailable
      }
    }

    void loadPendingCount();
    window.addEventListener('bannerbersama:data-updated', loadPendingCount);
    return () => {
      active = false;
      window.removeEventListener('bannerbersama:data-updated', loadPendingCount);
    };
  }, [authReady, isAuthenticated]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <LoadingState label="Memeriksa sesi administrator…" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  async function handleSignOut() {
    await signOut();
    notify({ tone: 'info', title: 'Sesi admin ditutup' });
    navigate('/admin/login', { replace: true });
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Tutup menu samping"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-[var(--scrim)] lg:hidden cursor-pointer"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-[264px] bg-surface border-r border-border flex flex-col transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-[72px] items-center justify-between px-6 border-b border-border shrink-0">
          <Link
            to="/admin/dashboard"
            className="font-serif text-lg font-semibold tracking-[-0.02em] text-foreground whitespace-nowrap"
          >
            #BannerBersama
          </Link>
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden min-h-[38px] min-w-[38px] flex items-center justify-center rounded-[var(--radius-control)] text-secondary hover:bg-surface-muted cursor-pointer"
          >
            <X size={18} strokeWidth={1.85} aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Navigasi administrator" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-[var(--radius-control)] transition-colors whitespace-nowrap',
                    isActive
                      ? 'bg-accent-subtle text-accent-strong'
                      : 'text-secondary hover:text-foreground hover:bg-surface-muted',
                  )
                }
              >
                <Icon size={17} strokeWidth={1.85} aria-hidden="true" />
                <span className="flex-1">{item.label}</span>
                {item.to === '/admin/recommendations' && pendingCount > 0 && (
                  <span
                    className="inline-flex min-w-[20px] h-5 items-center justify-center rounded-full bg-warning-subtle border border-warning/35 px-1.5 text-[11px] font-semibold tabular-nums text-warning"
                    aria-label={`${pendingCount} menunggu ditinjau`}
                  >
                    {pendingCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border space-y-3 shrink-0">
          <div className="px-2 space-y-0.5">
            <p className="text-xs font-medium text-foreground truncate">
              {user?.displayName ?? 'Administrator'}
            </p>
            <p className="text-[11px] text-muted truncate">{user?.email}</p>
          </div>

          <div className="space-y-1 border-t border-border-subtle pt-3">
            <Link
              to="/"
              className="flex items-center gap-2.5 px-2 py-2 text-sm font-medium text-secondary hover:text-foreground rounded-[var(--radius-control)] hover:bg-surface-muted transition-colors"
            >
              <ChevronLeft size={16} strokeWidth={1.85} aria-hidden="true" />
              <span>Halaman publik</span>
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 px-2 py-2 text-sm font-medium text-secondary hover:text-danger rounded-[var(--radius-control)] hover:bg-danger-subtle/60 transition-colors cursor-pointer"
            >
              <LogOut size={16} strokeWidth={1.85} aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex h-[72px] items-center justify-between gap-4 border-b border-border bg-background px-6 md:px-10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Buka menu administrator"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-[var(--radius-control)] border border-border text-foreground hover:bg-surface-muted cursor-pointer"
            >
              <Menu size={18} strokeWidth={1.85} aria-hidden="true" />
            </button>
            <p className="text-sm font-medium text-secondary truncate">
              Panel Administrator #BannerBersama
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <ThemeToggle />
            <Link
              to="/"
              className="hidden sm:inline text-sm font-medium text-secondary hover:text-foreground whitespace-nowrap shrink-0 transition-colors"
            >
              Lihat situs
            </Link>
          </div>
        </header>

        <main className="flex-1 px-6 md:px-10 py-9 max-w-[1160px] w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
