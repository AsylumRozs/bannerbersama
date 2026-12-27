import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { CAMPAIGN_STEPS } from '@/src/data/campaignData';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import type { SiteContent } from '@/src/types/siteContent';

const CONTENT_COLLECTION = 'site_content';
const CONTENT_DOC_ID = 'home';
const SITE_CONTENT_CACHE_KEY = 'bannerbersama_site_content_v1';
export const SITE_CONTENT_UPDATED_EVENT = 'bannerbersama:content-updated';

let memoryCache: SiteContent | null = null;
let listenerStarted = false;
let unsubscribeFn: Unsubscribe | null = null;

export const DEFAULT_SITE_CONTENT: SiteContent = {
  hero: {
    kicker: 'Inisiatif Sosial Independen · Gratis Untuk UMKM',
    titleLine1: 'Satu Banner,',
    titleLine2: 'Banyak Harapan.',
    description:
      '#BannerBersama menyediakan banner promosi gratis bagi UMKM, pedagang kaki lima, warung, dan toko tradisional — langsung dirancang, dicetak, dan diserahkan oleh penyelenggara.',
    primaryCtaLabel: 'Rekomendasikan UMKM',
    secondaryCtaLabel: 'Lihat Dokumentasi',
    faviconUrl: '',
    slides: [
      {
        id: 'slide-1',
        src: '/src/assets/images/hero_banner_campaign_1798036595780.jpg',
        alt: 'Pemilik warung makan memasang banner promosi baru di bawah atap kayu saat pagi hari',
        caption: 'Warung Makan Lokal',
        positionClass: 'object-center',
      },
      {
        id: 'slide-2',
        src: '/src/assets/images/hero_warung_banner_1798037405292.jpg',
        alt: 'Pelaku usaha kecil merapikan kain banner bersih di depan lapak kayu',
        caption: 'Kedai Makan Pagi',
        positionClass: 'object-center',
      },
      {
        id: 'slide-3',
        src: '/src/assets/images/doc_warung_kopi_1798036598783.jpg',
        alt: 'Pemilik warung kopi melayani pelanggan tetap di bawah naungan banner usaha',
        caption: 'Warung Kopi Warga',
        positionClass: 'object-[center_35%]',
      },
      {
        id: 'slide-4',
        src: '/src/assets/images/doc_penjahit_lokal_1798036598502.jpg',
        alt: 'Penjahit lokal bekerja di mesin jahit dengan rak kain warna-warni',
        caption: 'Jasa Jahit Tradisional',
        positionClass: 'object-[center_30%]',
      },
    ],
  },
  about: {
    kicker: 'Tentang #BannerBersama',
    title: 'Hadir nyata membantu usaha kecil lebih terlihat.',
    description:
      'Banner yang jelas membantu pelanggan mengenali sebuah warung atau lapak dari kejauhan. #BannerBersama merancang, mencetak, dan memasangkan banner promosi secara gratis bagi UMKM terpilih—langsung dari penyelenggara hingga ke lokasi usaha.',
    quote:
      'Langkah kecil yang rapi dan konsisten bisa membuka lebih banyak peluang bagi pelaku usaha di sekitar kita.',
    imageSrc: '/src/assets/images/about_umkm_banner_installed_1798272212169.jpg',
    imageAlt:
      'Banner promosi baru berwarna krem dan oranye terpasang rapi di depan warung kopi lokal bersama pemilik usaha yang tersenyum',
    imageCaption: 'Gbr. 01 — Contoh pemasangan banner rapi dan mudah dibaca di depan warung warga.',
  },
  pillars: {
    kicker: 'Arah inisiatif',
    tabs: [
      {
        key: 'tujuan',
        label: 'Tujuan',
        summary: 'Empat sasaran utama yang ingin dicapai #BannerBersama.',
        items: [
          {
            number: '01',
            title: 'Banner yang jelas dan layak pakai',
            description: 'Membantu UMKM, warung, dan pedagang kecil punya media promosi yang rapi.',
          },
          {
            number: '02',
            title: 'Ruang partisipasi publik',
            description: 'Siapa saja bisa merekomendasikan usaha di sekitar yang membutuhkan banner.',
          },
          {
            number: '03',
            title: 'Arsip dokumentasi jujur',
            description: 'Setiap penyerahan dicatat terbuka dengan foto lapangan yang apa adanya.',
          },
          {
            number: '04',
            title: 'Proses terbuka & gratis',
            description:
              'Membangun kepercayaan publik lewat alur yang jelas, rapi, dan tanpa biaya apa pun.',
          },
        ],
      },
      {
        key: 'misi',
        label: 'Misi',
        summary: 'Langkah sederhana agar bantuan tepat sasaran.',
        items: [
          {
            number: '01',
            title: 'Produksi gratis & terbaca jelas',
            description: 'Merancang dan mencetak banner sesuai kebutuhan ruang usaha penerima.',
          },
          {
            number: '02',
            title: 'Rekomendasi mudah & aman',
            description: 'Jalur pengajuan cepat yang tetap menjaga privasi data pemilik usaha.',
          },
          {
            number: '03',
            title: 'Proses langsung tanpa perantara',
            description: 'Verifikasi hingga penyerahan dilakukan langsung tanpa pungutan biaya.',
          },
          {
            number: '04',
            title: 'Keterbukaan kegiatan',
            description: 'Mempublikasikan hasil kegiatan setelah mendapat izin pemilik usaha.',
          },
        ],
      },
      {
        key: 'nilai',
        label: 'Nilai Utama',
        summary: 'Prinsip kerja yang dipegang di setiap rekomendasi dan penyerahan.',
        items: [
          {
            number: '01',
            title: 'Gratis sepenuhnya',
            description: 'Tidak ada biaya desain, cetak, maupun pemasangan bagi UMKM penerima manfaat.',
          },
          {
            number: '02',
            title: 'Rapi dan bermartabat',
            description: 'Usaha kecil pantas memiliki media promosi yang bersih dan mudah dilihat.',
          },
          {
            number: '03',
            title: 'Jujur dalam dokumentasi',
            description: 'Tanpa angka statistik rekaan maupun testimoni buatan.',
          },
          {
            number: '04',
            title: 'Berpihak pada warga lokal',
            description: 'Rekomendasi berasal dari orang sekitar yang mengenal usaha tersebut.',
          },
        ],
      },
    ],
  },
  howItWorks: {
    kicker: 'Cara kerja',
    title: 'Enam langkah singkat.',
    description: 'Alur dari rekomendasi masyarakat sampai dokumentasi penyerahan.',
    steps: CAMPAIGN_STEPS.map((step) => ({
      number: step.number,
      title: step.title,
      description: step.description,
    })),
  },
  documentationHeading: {
    kicker: 'Dokumentasi kegiatan',
    title: 'Dokumentasi penyerahan.',
    description:
      'Catatan penyerahan banner kepada UMKM penerima manfaat, lengkap dengan cerita singkat dan foto setelah banner terpasang.',
  },
  recommendHeading: {
    kicker: 'Rekomendasi publik',
    title: 'Rekomendasikan UMKM.',
    description:
      'Isi singkat data usaha yang membutuhkan banner promosi gratis. Seluruh proses hingga pemasangan tidak dipungut biaya.',
  },
  contactHeading: {
    kicker: 'Kontak',
    title: 'Hubungi penyelenggara.',
    description:
      'Silakan hubungi penyelenggara melalui kanal resmi di bawah atau kirimkan pesan singkat.',
  },
  footer: {
    description:
      'Inisiatif sosial independen penyedia banner promosi gratis untuk UMKM, warung, dan pedagang kecil di lingkungan sekitar.',
    copyrightText: '#BannerBersama.',
    note: 'Arsip kegiatan dan statistik diperbarui secara berkala.',
  },
};

function mergeContent(parsed: Partial<SiteContent> | undefined): SiteContent {
  if (!parsed) return DEFAULT_SITE_CONTENT;
  return {
    hero: {
      kicker: parsed.hero?.kicker ?? DEFAULT_SITE_CONTENT.hero.kicker,
      titleLine1: parsed.hero?.titleLine1 ?? DEFAULT_SITE_CONTENT.hero.titleLine1,
      titleLine2: parsed.hero?.titleLine2 ?? DEFAULT_SITE_CONTENT.hero.titleLine2,
      description: parsed.hero?.description ?? DEFAULT_SITE_CONTENT.hero.description,
      primaryCtaLabel: parsed.hero?.primaryCtaLabel ?? DEFAULT_SITE_CONTENT.hero.primaryCtaLabel,
      secondaryCtaLabel:
        parsed.hero?.secondaryCtaLabel ?? DEFAULT_SITE_CONTENT.hero.secondaryCtaLabel,
      faviconUrl: parsed.hero?.faviconUrl ?? '',
      slides:
        parsed.hero?.slides && parsed.hero.slides.length > 0
          ? parsed.hero.slides.slice(0, 10)
          : DEFAULT_SITE_CONTENT.hero.slides,
    },
    about: {
      ...DEFAULT_SITE_CONTENT.about,
      ...parsed.about,
    },
    pillars: {
      kicker: parsed.pillars?.kicker ?? DEFAULT_SITE_CONTENT.pillars.kicker,
      tabs:
        parsed.pillars?.tabs && parsed.pillars.tabs.length > 0
          ? parsed.pillars.tabs.slice(0, 6)
          : DEFAULT_SITE_CONTENT.pillars.tabs,
    },
    howItWorks: {
      kicker: parsed.howItWorks?.kicker ?? DEFAULT_SITE_CONTENT.howItWorks.kicker,
      title: parsed.howItWorks?.title ?? DEFAULT_SITE_CONTENT.howItWorks.title,
      description: parsed.howItWorks?.description ?? DEFAULT_SITE_CONTENT.howItWorks.description,
      steps:
        parsed.howItWorks?.steps && parsed.howItWorks.steps.length > 0
          ? parsed.howItWorks.steps.slice(0, 12)
          : DEFAULT_SITE_CONTENT.howItWorks.steps,
    },
    documentationHeading: {
      ...DEFAULT_SITE_CONTENT.documentationHeading,
      ...parsed.documentationHeading,
    },
    recommendHeading: {
      ...DEFAULT_SITE_CONTENT.recommendHeading,
      ...parsed.recommendHeading,
    },
    contactHeading: {
      ...DEFAULT_SITE_CONTENT.contactHeading,
      ...parsed.contactHeading,
    },
    footer: {
      ...DEFAULT_SITE_CONTENT.footer,
      ...parsed.footer,
    },
  };
}

function writeCache(next: SiteContent): void {
  memoryCache = next;
  try {
    window.localStorage.setItem(SITE_CONTENT_CACHE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors for cache
  }
  window.dispatchEvent(new Event(SITE_CONTENT_UPDATED_EVENT));
}

export function startSiteContentSync(): void {
  if (listenerStarted || typeof window === 'undefined') return;
  listenerStarted = true;

  const path = `${CONTENT_COLLECTION}/${CONTENT_DOC_ID}`;
  unsubscribeFn = onSnapshot(
    doc(db, CONTENT_COLLECTION, CONTENT_DOC_ID),
    (snapshot) => {
      if (!snapshot.exists()) {
        writeCache(DEFAULT_SITE_CONTENT);
        return;
      }
      writeCache(mergeContent(snapshot.data() as Partial<SiteContent>));
    },
    (error) => {
      listenerStarted = false;
      unsubscribeFn = null;
      handleFirestoreError(error, OperationType.GET, path);
    },
  );
  void unsubscribeFn;
}

export function readSiteContent(): SiteContent {
  if (memoryCache) {
    return memoryCache;
  }
  try {
    const raw = window.localStorage.getItem(SITE_CONTENT_CACHE_KEY);
    if (raw) {
      const parsed = mergeContent(JSON.parse(raw) as Partial<SiteContent>);
      memoryCache = parsed;
      return parsed;
    }
  } catch {
    // Fall back to defaults
  }
  return DEFAULT_SITE_CONTENT;
}

export async function saveSiteContent(
  next: SiteContent,
): Promise<{ ok: boolean; error?: string }> {
  const path = `${CONTENT_COLLECTION}/${CONTENT_DOC_ID}`;
  const clean = mergeContent(next);

  const approxBytes = new Blob([JSON.stringify(clean)]).size;
  if (approxBytes > 900_000) {
    return {
      ok: false,
      error:
        'Total ukuran gambar dan teks melebihi batas penyimpanan Firebase (1 MB per dokumen). Gunakan foto yang lebih kecil atau tautan gambar eksternal.',
    };
  }

  try {
    await setDoc(doc(db, CONTENT_COLLECTION, CONTENT_DOC_ID), {
      hero: {
        kicker: clean.hero.kicker.slice(0, 160),
        titleLine1: clean.hero.titleLine1.slice(0, 120),
        titleLine2: clean.hero.titleLine2.slice(0, 120),
        description: clean.hero.description.slice(0, 600),
        primaryCtaLabel: clean.hero.primaryCtaLabel.slice(0, 80),
        secondaryCtaLabel: clean.hero.secondaryCtaLabel.slice(0, 80),
        faviconUrl: (clean.hero.faviconUrl ?? '').slice(0, 200000),
        slides: clean.hero.slides.slice(0, 10),
      },
      about: {
        kicker: clean.about.kicker.slice(0, 120),
        title: clean.about.title.slice(0, 200),
        description: clean.about.description.slice(0, 1000),
        quote: clean.about.quote.slice(0, 500),
        imageSrc: clean.about.imageSrc.slice(0, 250000),
        imageAlt: clean.about.imageAlt.slice(0, 240),
        imageCaption: clean.about.imageCaption.slice(0, 240),
      },
      pillars: {
        kicker: clean.pillars.kicker.slice(0, 120),
        tabs: clean.pillars.tabs.slice(0, 6),
      },
      howItWorks: {
        kicker: clean.howItWorks.kicker.slice(0, 120),
        title: clean.howItWorks.title.slice(0, 200),
        description: clean.howItWorks.description.slice(0, 500),
        steps: clean.howItWorks.steps.slice(0, 12),
      },
      documentationHeading: {
        kicker: clean.documentationHeading.kicker.slice(0, 120),
        title: clean.documentationHeading.title.slice(0, 200),
        description: clean.documentationHeading.description.slice(0, 600),
      },
      recommendHeading: {
        kicker: clean.recommendHeading.kicker.slice(0, 120),
        title: clean.recommendHeading.title.slice(0, 200),
        description: clean.recommendHeading.description.slice(0, 600),
      },
      contactHeading: {
        kicker: clean.contactHeading.kicker.slice(0, 120),
        title: clean.contactHeading.title.slice(0, 200),
        description: clean.contactHeading.description.slice(0, 600),
      },
      footer: {
        description: clean.footer.description.slice(0, 500),
        copyrightText: clean.footer.copyrightText.slice(0, 160),
        note: clean.footer.note.slice(0, 240),
      },
      updatedAt: serverTimestamp(),
    });
    writeCache(clean);
    return { ok: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resetSiteContent(): Promise<SiteContent> {
  const result = await saveSiteContent(DEFAULT_SITE_CONTENT);
  if (!result.ok) {
    throw new Error(result.error ?? 'Gagal mereset konten beranda.');
  }
  return DEFAULT_SITE_CONTENT;
}
