/**
 * Formatting helpers for editorial metadata, dates, and reference numbers.
 */

export function formatEditorialDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function generateReferenceCode(prefix = 'BB'): string {
  const now = new Date();
  const year = String(now.getFullYear()).slice(-2);
  const random = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${year}-${random}`;
}

export function formatShortId(id: string): string {
  return id.toUpperCase();
}
