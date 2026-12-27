import { Link } from 'react-router-dom';
import { BrandMark } from '@/src/components/common/BrandMark';
import { useSiteContent } from '@/src/hooks/useSiteContent';

export function PublicFooter() {
  const { footer } = useSiteContent();

  return (
    <footer className="border-t border-border bg-surface-muted/45 mt-12">
      <div className="mx-auto max-w-[1280px] px-6 md:px-10 py-12">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2 max-w-[46ch]">
            <a href="/#beranda" className="inline-flex items-center">
              <BrandMark />
            </a>
            <p className="text-[13px] leading-relaxed text-secondary">{footer.description}</p>
          </div>

          <nav
            aria-label="Tautan footer"
            className="flex flex-wrap items-center gap-x-7 gap-y-2 text-[12px] font-medium uppercase tracking-[0.08em] text-secondary"
          >
            <a href="/#tentang" className="hover:text-foreground transition-colors">
              Tentang
            </a>
            <a href="/#cara-kerja" className="hover:text-foreground transition-colors">
              Cara Kerja
            </a>
            <a href="/#dokumentasi" className="hover:text-foreground transition-colors">
              Dokumentasi
            </a>
            <a href="/#rekomendasi" className="hover:text-foreground transition-colors">
              Rekomendasi
            </a>
            <a href="/#kontak" className="hover:text-foreground transition-colors">
              Kontak
            </a>
            <Link to="/admin/login" className="hover:text-foreground transition-colors">
              Admin
            </Link>
          </nav>
        </div>

        <div className="mt-8 pt-5 border-t border-border flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-muted">
          <p>
            © {new Date().getFullYear()} {footer.copyrightText}
          </p>
          <p>{footer.note}</p>
        </div>
      </div>
    </footer>
  );
}
