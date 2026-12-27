import { useEffect } from 'react';

export function useDocumentTitle(title: string): void {
  useEffect(() => {
    const previous = document.title;
    document.title = title.includes('#BannerBersama') ? title : `${title} — #BannerBersama`;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
