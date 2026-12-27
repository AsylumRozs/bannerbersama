/**
 * Default favicon for #BannerBersama when no custom icon is uploaded in Admin.
 */
export const DEFAULT_FAVICON_DATA_URL =
  '/assets/aistudio/_BannerBersama_Promotional_Badge_06daecfc.png';

function getMimeType(href: string): string | undefined {
  if (href.startsWith('data:')) {
    const match = /^data:([^;,]+)/i.exec(href);
    return match?.[1]?.toLowerCase();
  }
  const clean = href.split('?')[0]?.toLowerCase() ?? '';
  if (clean.endsWith('.svg')) return 'image/svg+xml';
  if (clean.endsWith('.png')) return 'image/png';
  if (clean.endsWith('.webp')) return 'image/webp';
  if (clean.endsWith('.ico')) return 'image/x-icon';
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'image/jpeg';
  return undefined;
}

function upsertLink(id: string, rel: string, href: string, type?: string): void {
  let link = document.getElementById(id) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.id = id;
    link.rel = rel;
    document.head.appendChild(link);
  }
  link.href = href;
  if (type) {
    link.type = type;
  } else {
    link.removeAttribute('type');
  }
}

/**
 * Applies the uploaded favicon (or falls back to the default #BannerBersama icon)
 * across standard icon, shortcut icon, and Apple touch icon link tags.
 */
export function applySiteFavicon(iconUrl?: string): void {
  if (typeof document === 'undefined') return;
  const href = iconUrl && iconUrl.trim().length > 0 ? iconUrl.trim() : DEFAULT_FAVICON_DATA_URL;
  const type = getMimeType(href);

  upsertLink('site-favicon', 'icon', href, type);
  upsertLink('site-shortcut-icon', 'shortcut icon', href, type);
  upsertLink('site-apple-icon', 'apple-touch-icon', href);
}
