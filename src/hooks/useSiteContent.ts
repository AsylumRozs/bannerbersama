import { useEffect, useState } from 'react';
import {
  readSiteContent,
  SITE_CONTENT_UPDATED_EVENT,
} from '@/src/services/siteContentService';
import type { SiteContent } from '@/src/types/siteContent';

export function useSiteContent(): SiteContent {
  const [content, setContent] = useState<SiteContent>(() => readSiteContent());

  useEffect(() => {
    const sync = () => setContent(readSiteContent());
    window.addEventListener(SITE_CONTENT_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SITE_CONTENT_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return content;
}
