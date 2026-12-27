/**
 * Minimal class name combiner (Arc UI / Tailwind friendly).
 */
export function cn(...classes: Array<string | undefined | null | false>): string {
  return classes.filter(Boolean).join(' ');
}
