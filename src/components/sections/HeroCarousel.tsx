import { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useSiteContent } from '@/src/hooks/useSiteContent';
import { cn } from '@/src/lib/cn';

const AUTOPLAY_INTERVAL_MS = 6000;

/**
 * Full-bleed documentary hero carousel with smooth crossfade + gentle Ken Burns zoom,
 * left/right navigation arrows, bottom scroll cue, and numeric slide indicator.
 */
export function HeroCarousel() {
  const { hero } = useSiteContent();
  const slides = hero.slides;
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;

  useEffect(() => {
    if (activeIndex >= slides.length && slides.length > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, slides.length]);

  const goTo = useCallback(
    (index: number) => {
      if (slides.length === 0) return;
      setActiveIndex((index + slides.length) % slides.length);
    },
    [slides.length],
  );

  const goNext = useCallback(() => {
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const goPrev = useCallback(() => {
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = window.setInterval(goNext, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused, safeIndex, slides.length, goNext]);

  function scrollToSection(id: string) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <section
      id="beranda"
      aria-roledescription="carousel"
      aria-label="Sorotan kampanye #BannerBersama"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') goNext();
        if (e.key === 'ArrowLeft') goPrev();
      }}
      className="relative scroll-mt-[80px] w-full min-h-[calc(100svh-80px)] max-h-[840px] flex items-center justify-center overflow-hidden bg-[#171512]"
    >
      {/* Animated full-bleed background slides */}
      {slides.map((slide, index) => {
        const isActive = index === safeIndex;
        return (
          <div
            key={slide.id || `${slide.src}-${index}`}
            aria-hidden={!isActive}
            className={cn(
              'absolute inset-0 transition-opacity duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]',
              isActive ? 'opacity-100 z-0' : 'opacity-0 z-0 pointer-events-none',
            )}
          >
            <img
              src={slide.src}
              alt={slide.alt}
              referrerPolicy="no-referrer"
              loading={index === 0 ? 'eager' : 'lazy'}
              className={cn(
                'h-full w-full object-cover will-change-transform transition-transform duration-[6500ms] ease-out',
                slide.positionClass || 'object-center',
                isActive ? 'scale-[1.06]' : 'scale-100',
              )}
            />
          </div>
        );
      })}

      {/* Measured contrast scrim for crisp WCAG AA readability over every slide */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[1] bg-gradient-to-b from-black/60 via-black/48 to-black/72"
      />

      {/* Centered editorial headline & dual pill CTAs */}
      <div className="relative z-10 mx-auto max-w-[920px] px-14 sm:px-20 md:px-24 text-center flex flex-col items-center">
        <p className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-[0.16em] text-[#F5B08B] mb-4">
          {hero.kicker}
        </p>

        <h1 className="font-display text-[clamp(3rem,7.2vw,6.2rem)] font-extrabold uppercase leading-[0.94] tracking-[0.005em] text-white">
          {hero.titleLine1}
          {hero.titleLine2 && (
            <>
              <br />
              {hero.titleLine2}
            </>
          )}
        </h1>

        <span aria-hidden="true" className="my-6 h-[2px] w-14 rounded-full bg-emblem" />

        <p className="text-[14px] sm:text-[16px] leading-[1.68] text-white/90 max-w-[54ch]">
          {hero.description}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
          <a
            href="#rekomendasi"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('rekomendasi');
            }}
            className="inline-flex min-h-[50px] sm:min-h-[54px] items-center justify-center gap-2 rounded-full bg-emblem px-7 sm:px-8 text-[12px] sm:text-[13px] font-semibold uppercase tracking-[0.08em] text-[#141210] transition-colors duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[#FF8561] whitespace-nowrap shrink-0"
          >
            <span>{hero.primaryCtaLabel}</span>
            <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" />
          </a>

          <a
            href="#dokumentasi"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('dokumentasi');
            }}
            className="inline-flex min-h-[50px] sm:min-h-[54px] items-center justify-center rounded-full border border-white/55 bg-black/15 px-7 sm:px-8 text-[12px] sm:text-[13px] font-semibold uppercase tracking-[0.08em] text-white transition-colors duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-white hover:text-[#141210] whitespace-nowrap shrink-0"
          >
            {hero.secondaryCtaLabel}
          </a>
        </div>
      </div>

      {/* Left / Right circular arrow navigation */}
      <button
        type="button"
        onClick={goPrev}
        aria-label="Gambar sebelumnya"
        className="absolute left-3 sm:left-6 md:left-8 top-1/2 -translate-y-1/2 z-10 min-h-[42px] min-w-[42px] sm:min-h-[46px] sm:min-w-[46px] flex items-center justify-center rounded-full border border-white/35 bg-black/25 text-white transition-colors duration-150 hover:bg-white/20 hover:border-white/70 cursor-pointer"
      >
        <ChevronLeft size={20} strokeWidth={1.75} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={goNext}
        aria-label="Gambar berikutnya"
        className="absolute right-3 sm:right-6 md:right-8 top-1/2 -translate-y-1/2 z-10 min-h-[42px] min-w-[42px] sm:min-h-[46px] sm:min-w-[46px] flex items-center justify-center rounded-full border border-white/35 bg-black/25 text-white transition-colors duration-150 hover:bg-white/20 hover:border-white/70 cursor-pointer"
      >
        <ChevronRight size={20} strokeWidth={1.75} aria-hidden="true" />
      </button>

      {/* Bottom centered scroll indicator */}
      <button
        type="button"
        onClick={() => scrollToSection('tentang')}
        aria-label="Gulir ke bagian Tentang"
        className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 min-h-[40px] min-w-[40px] flex items-center justify-center text-white/80 hover:text-white transition-transform duration-200 hover:translate-y-0.5 cursor-pointer"
      >
        <ChevronDown size={22} strokeWidth={1.75} aria-hidden="true" />
      </button>

      {/* Bottom-left subtle slide caption */}
      <p className="hidden md:block absolute bottom-6 left-8 z-10 text-[11px] tracking-[0.04em] text-white/65">
        {slides[safeIndex]?.caption}
      </p>

      {/* Bottom-right slide counter & clickable bar indicators */}
      <div className="absolute bottom-6 right-5 sm:right-8 z-10 flex items-center gap-3">
        <span className="font-mono text-[11px] tabular-nums tracking-[0.08em] text-white/85">
          {String(safeIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
        </span>

        <div className="flex items-center gap-1.5" role="tablist" aria-label="Pilih slide hero">
          {slides.map((slide, index) => {
            const isActive = index === safeIndex;
            return (
              <button
                key={slide.id || `${slide.src}-${index}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Tampilkan gambar ${index + 1}`}
                onClick={() => goTo(index)}
                className={cn(
                  'relative h-[2.5px] rounded-full overflow-hidden transition-all duration-300 cursor-pointer',
                  isActive ? 'w-7 bg-white/35' : 'w-3.5 bg-white/35 hover:bg-white/65',
                )}
              >
                {isActive && slides.length > 1 && (
                  <span
                    key={safeIndex}
                    style={{
                      animationDuration: `${AUTOPLAY_INTERVAL_MS}ms`,
                      animationPlayState: paused ? 'paused' : 'running',
                    }}
                    className="hero-slide-progress absolute inset-y-0 left-0 w-full origin-left rounded-full bg-emblem"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
