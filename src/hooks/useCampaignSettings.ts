import { useEffect, useState } from 'react';
import { readCampaignSettings } from '@/src/services/campaignService';
import type { CampaignSettings } from '@/src/types';

export function useCampaignSettings(): CampaignSettings {
  const [settings, setSettings] = useState<CampaignSettings>(() => readCampaignSettings());

  useEffect(() => {
    const sync = () => setSettings(readCampaignSettings());
    window.addEventListener('bannerbersama:settings-updated', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('bannerbersama:settings-updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return settings;
}
