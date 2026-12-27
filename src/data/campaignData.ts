import type {
  CampaignPrinciple,
  CampaignSettings,
  CampaignStatPlaceholder,
  CampaignStep,
} from '@/src/types';

export const CAMPAIGN_IMAGES = {
  heroWarung: '/src/assets/images/hero_warung_banner_1798037405292.jpg',
  bakeryInstall: '/src/assets/images/doc_bakery_install_1798037401701.jpg',
  coffeeStall: '/src/assets/images/doc_coffee_stall_1798037400850.jpg',
  tailorShop: '/src/assets/images/doc_tailor_shop_1798037401325.jpg',
  aboutWorkshop: '/src/assets/images/about_banner_workshop_1798037404347.jpg',
} as const;

/**
 * Six-step #BannerBersama workflow displayed on Home and How It Works pages.
 */
export const CAMPAIGN_STEPS: CampaignStep[] = [
  {
    number: '01',
    title: 'Publik merekomendasikan UMKM',
    description:
      'Masyarakat, pelanggan tetap, tetangga, atau pemilik usaha sendiri mengirimkan rekomendasi singkat mengenai lokasi usaha, jenis dagangan, dan kondisi media promosi saat ini.',
    note: 'Terbuka untuk pedagang kaki lima, warung, toko tradisional, dan pelaku usaha mikro.',
  },
  {
    number: '02',
    title: 'Penyelenggara meninjau rekomendasi',
    description:
      'Tim penyelenggara membaca setiap rekomendasi yang masuk untuk memastikan kejelasan informasi lokasi, kelayakan usaha, serta kesesuaian dengan kapasitas produksi saat ini.',
    note: 'Peninjauan dilakukan secara bertahap tanpa biaya apa pun.',
  },
  {
    number: '03',
    title: 'Kandidat diverifikasi',
    description:
      'Kandidat terpilih dihubungi atau dikunjungi langsung guna mengonfirmasi aktivitas usaha, kebutuhan teks pada banner, ukuran ruang pasang, dan persetujuan dokumentasi.',
    note: 'Prioritas diberikan pada usaha yang belum memiliki banner atau kondisinya sudah rusak.',
  },
  {
    number: '04',
    title: 'Banner diproduksi',
    description:
      'Desain banner disusun secara rapi dan mudah dibaca dari jarak jalan, kemudian dicetak langsung oleh penyelenggara dengan bahan luar ruang yang layak.',
    note: 'Seluruh biaya desain dan cetak ditanggung penuh oleh penyelenggara.',
  },
  {
    number: '05',
    title: 'Banner diserahkan',
    description:
      'Banner jadi diserahkan langsung kepada pemilik usaha dan, bila memungkinkan, dibantu pemasangannya agar rapi, kuat, dan mudah terlihat calon pelanggan.',
    note: 'Tidak ada pungutan, imbalan, maupun kewajiban komersial apa pun.',
  },
  {
    number: '06',
    title: 'Kegiatan didokumentasikan',
    description:
      'Setiap penyerahan yang telah disetujui pemilik usaha dicatat secara terbuka dalam arsip dokumentasi bersama foto lapangan dan spesifikasi singkat banner.',
    note: 'Transparansi dibangun dari catatan nyata, bukan angka promosi yang dibesar-besarkan.',
  },
];

/**
 * Empty / placeholder statistics slots — intentionally showing no fabricated figures
 * until real campaign records are connected via backend / Firestore.
 */
export const CAMPAIGN_STAT_PLACEHOLDERS: CampaignStatPlaceholder[] = [
  {
    id: 'banners-delivered',
    label: 'Banner diserahkan',
    valuePlaceholder: '—',
    note: 'Menunggu pencatatan data resmi',
  },
  {
    id: 'businesses-supported',
    label: 'UMKM terbantu',
    valuePlaceholder: '—',
    note: 'Diperbarui setelah verifikasi lapangan',
  },
  {
    id: 'recommendations-received',
    label: 'Rekomendasi masuk',
    valuePlaceholder: '—',
    note: 'Belum terhubung ke basis data',
  },
  {
    id: 'active-queue',
    label: 'Dalam antrean',
    valuePlaceholder: '—',
    note: 'Rekomendasi menunggu & ditinjau',
  },
];

export const CAMPAIGN_OBJECTIVES: string[] = [
  'Membantu pelaku usaha mikro, warung, pedagang kaki lima, dan toko tradisional memperoleh banner promosi yang jelas dan layak pakai.',
  'Memberi ruang partisipasi sederhana bagi masyarakat untuk merekomendasikan UMKM di sekitar mereka yang membutuhkan bantuan media promosi.',
  'Mendokumentasikan setiap penyerahan banner secara jujur melalui arsip publik yang dapat dilihat siapa saja.',
  'Membangun kepercayaan publik lewat transparansi proses dan dokumentasi yang apa adanya.',
];

export const CAMPAIGN_VISION =
  'Menjadi inisiatif sosial yang sederhana, jujur, dan berkelanjutan dalam membantu pelaku usaha kecil tampil lebih jelas serta lebih mudah dikenal di lingkungannya.';

export const CAMPAIGN_MISSION: string[] = [
  'Menyediakan banner promosi gratis yang dirancang dengan rapi, mudah dibaca, dan sesuai kebutuhan ruang usaha penerima.',
  'Membuka jalur rekomendasi publik yang mudah diakses, jelas, dan menghargai privasi pemilik usaha.',
  'Menjaga proses verifikasi hingga penyerahan berlangsung langsung, tanpa perantara biaya maupun pungutan.',
  'Menerbitkan dokumentasi kegiatan apa adanya sebagai bentuk tanggung jawab dan keterbukaan informasi.',
];

export const CAMPAIGN_PRINCIPLES: CampaignPrinciple[] = [
  {
    number: '01',
    title: 'Gratis sepenuhnya',
    description:
      'Seluruh biaya perancangan, pencetakan, hingga penyerahan banner ditanggung penyelenggara tanpa dipungut biaya apa pun.',
  },
  {
    number: '02',
    title: 'Rapi dan bermartabat',
    description:
      'Usaha kecil pantas memiliki media promosi yang bersih dan terbaca dengan baik. Setiap banner dikerjakan dengan perhatian pada kejelasan informasi, bukan sekadar asal cetak.',
  },
  {
    number: '03',
    title: 'Jujur dalam dokumentasi',
    description:
      'Kami menolak angka statistik rekaan maupun testimoni buatan. Kepercayaan publik dijaga melalui catatan lapangan nyata yang diperbarui setelah kegiatan benar-benar terlaksana.',
  },
  {
    number: '04',
    title: 'Berpihak pada kedekatan lokal',
    description:
      'Rekomendasi datang dari pelanggan dan warga yang mengenal langsung keseharian usaha di sekitarnya, sehingga bantuan tepat sasaran.',
  },
];

/**
 * Default campaign & organizer contact configuration.
 * Editable anytime from Admin -> Pengaturan.
 */
export const INITIAL_CAMPAIGN_SETTINGS: CampaignSettings = {
  campaignName: '#BannerBersama',
  organizerName: 'Tim Penyelenggara #BannerBersama',
  tagline: 'Banner promosi gratis untuk UMKM, pedagang kecil, dan usaha mikro.',
  acceptingRecommendations: true,
  serviceAreas: ['Wilayah Pusat', 'Area Pasar & Sekitarnya'],
  contactEmail: 'bannerbersama@gmail.com',
  whatsappNumber: '6288225130362',
  whatsappDisplay: '+62 882-2513-0362',
  instagramHandle: '@bannerbersama.id',
  instagramUrl: 'https://instagram.com/bannerbersama.id',
  googleFormUrl: 'https://bit.ly/4jXZ66v',
  socialHandle: '@bannerbersama.id',
  transparencyNote:
    'Seluruh proses desain, cetak, dan pemasangan banner ditanggung penuh oleh penyelenggara tanpa biaya apa pun.',
};
