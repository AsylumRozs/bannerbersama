import { useEffect, useState } from 'react';
import { getPublicStats } from '@/src/services/statsService';

interface StatItem {
  id: string;
  label: string;
  value: number;
  note: string;
}

const DATA_UPDATED_EVENT = 'bannerbersama:data-updated';

async function loadCampaignStats(): Promise<StatItem[]> {
  const summary = await getPublicStats();
  const inProgressCount = Math.max(0, summary.businessesSupported - summary.bannersDelivered);

  const queueCount = summary.pendingCount + summary.reviewingCount;

  const queueNote =
    queueCount > 0
      ? `${summary.pendingCount} menunggu · ${summary.reviewingCount} ditinjau`
      : 'Semua pengajuan telah ditindaklanjuti';

  const businessNote =
    inProgressCount > 0
      ? `${summary.bannersDelivered} terpasang · ${inProgressCount} dalam proses`
      : 'Terverifikasi dalam data penerima manfaat';

  return [
    {
      id: 'banners-delivered',
      label: 'Banner diserahkan',
      value: summary.bannersDelivered,
      note: 'Status terpasang di lokasi usaha',
    },
    {
      id: 'businesses-supported',
      label: 'UMKM terbantu',
      value: summary.businessesSupported,
      note: businessNote,
    },
    {
      id: 'recommendations-received',
      label: 'Rekomendasi masuk',
      value: summary.recommendationsReceived,
      note: 'Total usulan UMKM yang tercatat',
    },
    {
      id: 'active-queue',
      label: 'Dalam antrean',
      value: queueCount,
      note: queueNote,
    },
  ];
}

export function CampaignStats() {
  const [stats, setStats] = useState<StatItem[] | null>(null);

  useEffect(() => {
    let active = true;

    async function sync() {
      try {
        const next = await loadCampaignStats();
        if (active) {
          setStats(next);
        }
      } catch {
        // Keep existing state if reading fails
      }
    }

    void sync();
    window.addEventListener(DATA_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      active = false;
      window.removeEventListener(DATA_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const fallbackLabels = [
    { id: 'banners-delivered', label: 'Banner diserahkan', note: 'Status terpasang di lokasi usaha' },
    { id: 'businesses-supported', label: 'UMKM terbantu', note: 'Terverifikasi dalam data penerima manfaat' },
    { id: 'recommendations-received', label: 'Rekomendasi masuk', note: 'Total usulan UMKM yang tercatat' },
    { id: 'active-queue', label: 'Dalam antrean', note: 'Rekomendasi menunggu & ditinjau' },
  ];

  const displayItems = stats ?? fallbackLabels.map((item) => ({ ...item, value: null }));

  return (
    <dl className="grid grid-cols-2 lg:grid-cols-4 gap-6 border-t border-border pt-8">
      {displayItems.map((stat) => (
        <div key={stat.id} className="space-y-1">
          <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
            {stat.label}
          </dt>
          <dd
            className={
              stat.value === null
                ? 'font-display text-4xl md:text-5xl font-bold tabular-nums text-muted'
                : 'font-display text-4xl md:text-5xl font-bold tabular-nums text-foreground'
            }
          >
            {stat.value === null ? '—' : stat.value.toLocaleString('id-ID')}
          </dd>
          <p className="text-xs text-muted">{stat.note}</p>
        </div>
      ))}
    </dl>
  );
}
