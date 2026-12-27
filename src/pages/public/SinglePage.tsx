import { EditorialImage } from '@/src/components/common/EditorialImage';
import { SectionHeader } from '@/src/components/common/SectionHeader';
import { HeroCarousel } from '@/src/components/sections/HeroCarousel';
import { CampaignPillars } from '@/src/components/sections/CampaignPillars';
import { CampaignStats } from '@/src/components/sections/CampaignStats';
import { DocumentationSection } from '@/src/components/sections/DocumentationSection';
import { RecommendFormSection } from '@/src/components/sections/RecommendFormSection';
import { ContactSection } from '@/src/components/sections/ContactSection';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';
import { useSiteContent } from '@/src/hooks/useSiteContent';

export function SinglePage() {
  useDocumentTitle('#BannerBersama — Satu Banner, Banyak Harapan');
  const { about, howItWorks } = useSiteContent();

  return (
    <div className="arc-enter">
      {/* 1. Full-bleed Animated Documentary Hero Carousel (#beranda) */}
      <HeroCarousel />

      {/* 2. Tentang & Statistik (#tentang) */}
      <section
        id="tentang"
        className="scroll-mt-[84px] mx-auto max-w-[1200px] px-6 md:px-10 py-16 md:py-22 border-t border-border space-y-12"
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
              {about.kicker}
            </p>
            <h2 className="font-display text-[clamp(2rem,3.4vw,2.9rem)] font-extrabold uppercase leading-[1.02] tracking-[-0.005em] text-foreground">
              {about.title}
            </h2>
            <p className="text-[15px] leading-[1.72] text-secondary">{about.description}</p>
            {about.quote && (
              <blockquote className="font-display text-2xl font-semibold leading-[1.18] text-foreground border-t border-border pt-5">
                “{about.quote}”
              </blockquote>
            )}
          </div>

          <div className="lg:col-span-6 space-y-5">
            <EditorialImage
              src={about.imageSrc}
              alt={about.imageAlt}
              caption={about.imageCaption}
              aspectClassName="aspect-[4/3]"
            />
          </div>
        </div>

        {/* Ringkas Tujuan, Misi & Nilai */}
        <CampaignPillars />

        {/* Statistik Tersinkronisasi dengan Data Program */}
        <CampaignStats />
      </section>

      {/* 3. Cara Kerja — 6 Langkah (#cara-kerja) */}
      <section
        id="cara-kerja"
        className="scroll-mt-[84px] mx-auto max-w-[1200px] px-6 md:px-10 py-16 md:py-22 border-t border-border space-y-12"
      >
        <SectionHeader
          kicker={howItWorks.kicker}
          title={howItWorks.title}
          description={howItWorks.description}
        />

        <ol className="grid grid-cols-1 gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 border-t border-border pt-8">
          {howItWorks.steps.map((step, index) => (
            <li
              key={`${step.number}-${index}`}
              className="space-y-1.5 border-b border-border-subtle pb-5"
            >
              <span className="font-mono text-xs tabular-nums text-accent">{step.number}</span>
              <h3 className="font-display text-2xl font-bold uppercase leading-tight text-foreground">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-secondary">{step.description}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 4. Dokumentasi (#dokumentasi) */}
      <DocumentationSection />

      {/* 5. Rekomendasikan UMKM (#rekomendasi) */}
      <RecommendFormSection />

      {/* 6. Kontak (#kontak) */}
      <ContactSection />
    </div>
  );
}
