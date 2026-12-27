import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandMark } from '@/src/components/common/BrandMark';
import { ThemeToggle } from '@/src/components/common/ThemeToggle';
import { readCampaignSettings } from '@/src/services/campaignService';
import { cn } from '@/src/lib/cn';

const SECTION_LINKS = [
  { id: 'tentang', label: 'Tentang' },
  { id: 'cara-kerja', label: 'Cara Kerja' },
  { id: 'dokumentasi', label: 'Dokumentasi' },
  { id: 'kontak', label: 'Kontak' },
] as const;

/**
 * Editorial 3-zone top bar honoring the reference layout:
 * striped coral emblem + condensed wordmark | centered uppercase nav | theme icon + hairline pill CTA.
 */
export function PublicHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>('beranda');
  const [scrolled, setScrolled] = useState(false);
  const [googleFormUrl, setGoogleFormUrl] = useState(() => readCampaignSettings().googleFormUrl);

  useEffect(() => {
    const syncUrl = () => setGoogleFormUrl(readCampaignSettings().googleFormUrl);
    window.addEventListener('bannerbersama:settings-updated', syncUrl);
    window.addEventListener('storage', syncUrl);
    return () => {
      window.removeEventListener('bannerbersama:settings-updated', syncUrl);
      window.removeEventListener('storage', syncUrl);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const ids = ['beranda', ...SECTION_LINKS.map((l) => l.id), 'rekomendasi'];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  function scrollToSection(id: string) {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <header
      className={cn(
        'sticky top-0 z-40 bg-background/95 transition-colors duration-200 border-b',
        scrolled ? 'border-border' : 'border-transparent',
      )}
    >
      <div className="mx-auto flex h-[80px] max-w-[1280px] items-center justify-between gap-8 px-6 md:px-10">
        {/* Zone 1: Emblem + condensed uppercase wordmark */}
        <a
          href="/#beranda"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection('beranda');
          }}
          className="inline-flex items-center whitespace-nowrap shrink-0"
        >
          <BrandMark />
        </a>

        {/* Zone 2: Centered uppercase micro-tracked links */}
        <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-8">
          {SECTION_LINKS.map((link) => {
            const isActive = activeId === link.id;
            return (
              <a
                key={link.id}
                href={`/#${link.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(link.id);
                }}
                data-active={isActive || undefined}
                className={cn(
                  'editorial-link text-[12px] font-medium uppercase tracking-[0.08em] whitespace-nowrap shrink-0 transition-colors',
                  isActive ? 'text-foreground' : 'text-secondary hover:text-foreground',
                )}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Minimal theme icon + crisp hairline pill CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <ThemeToggle className="md:min-h-[38px] md:min-w-[38px] min-h-[44px] min-w-[44px] border-transparent bg-transparent hover:bg-surface-muted rounded-full" />
          <a
            href={googleFormUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline-flex min-h-[40px] items-center justify-center rounded-full border border-foreground bg-transparent px-6 text-[11px] font-semibold uppercase tracking-[0.09em] text-foreground transition-colors duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-foreground hover:text-inverse whitespace-nowrap shrink-0"
          >
            Rekomendasikan UMKM
          </a>

          <button
            type="button"
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex md:hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-border text-foreground hover:bg-surface-muted cursor-pointer"
          >
            {mobileOpen ? (
              <X size={20} strokeWidth={1.85} aria-hidden="true" />
            ) : (
              <Menu size={20} strokeWidth={1.85} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Navigasi seluler"
          className="md:hidden border-t border-border bg-background px-6 py-5 space-y-1 arc-enter"
        >
          <a
            href="/#beranda"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('beranda');
            }}
            className="block py-3 text-[13px] font-semibold uppercase tracking-[0.08em] text-secondary hover:text-foreground border-b border-border-subtle"
          >
            Beranda
          </a>
          {SECTION_LINKS.map((link) => (
            <a
              key={link.id}
              href={`/#${link.id}`}
              onClick={(e) => {
                e.preventDefault();
                scrollToSection(link.id);
              }}
              className="block py-3 text-[13px] font-semibold uppercase tracking-[0.08em] text-secondary hover:text-foreground border-b border-border-subtle"
            >
              {link.label}
            </a>
          ))}
          <div className="pt-4">
            <a
              href={googleFormUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="inline-flex w-full min-h-[48px] items-center justify-center rounded-full bg-accent px-6 text-[12px] font-semibold uppercase tracking-[0.09em] text-accent-foreground hover:bg-accent-strong transition-colors"
            >
              Rekomendasikan UMKM
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
