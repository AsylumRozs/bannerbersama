/**
 * Common metadata and Firebase-ready base interfaces.
 * Designed so Firestore documents (DocumentReference / Timestamp ISO strings)
 * can drop in cleanly without refactoring page components.
 */

export type EntityId = string;

/** ISO-8601 timestamp string; maps cleanly to Firestore Timestamp.toDate().toISOString() */
export type ISODateString = string;

export interface FirestoreTimestamps {
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface ServiceResult<T> {
  data: T;
  isPlaceholder: boolean;
  source: 'local-state' | 'mock-data' | 'firestore';
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  hasMore: boolean;
}

export type AsyncStatus = 'idle' | 'loading' | 'success' | 'error';

export type BusinessCategory =
  | 'street-food'
  | 'traditional-shop'
  | 'bakery-beverage'
  | 'tailor-craft'
  | 'services'
  | 'other';

export const BUSINESS_CATEGORY_LABELS: Record<BusinessCategory, string> = {
  'street-food': 'Kuliner & Warung',
  'traditional-shop': 'Toko Tradisional',
  'bakery-beverage': 'Roti & Minuman',
  'tailor-craft': 'Jahit & Kerajinan',
  services: 'Jasa Lokal',
  other: 'Usaha Mikro Lainnya',
};
