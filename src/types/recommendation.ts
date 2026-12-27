import type { BusinessCategory, EntityId, FirestoreTimestamps, ISODateString } from './common';

export type RecommendationStatus =
  | 'pending'
  | 'reviewing'
  | 'approved'
  | 'rejected'
  | 'completed';

export const RECOMMENDATION_STATUS_LABELS: Record<RecommendationStatus, string> = {
  pending: 'Menunggu',
  reviewing: 'Ditinjau',
  approved: 'Disetujui',
  rejected: 'Ditolak',
  completed: 'Selesai',
};

export type RecommendationSource = 'web' | 'google-form' | 'manual';

export const RECOMMENDATION_SOURCE_LABELS: Record<RecommendationSource, string> = {
  web: 'Formulir Web',
  'google-form': 'Google Forms',
  manual: 'Input Manual',
};

export interface RecommendationPhotoMeta {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface BusinessRecommendation extends FirestoreTimestamps {
  id: EntityId;
  referenceCode: string;
  businessName: string;
  ownerName?: string;
  category: BusinessCategory;
  fullAddress: string;
  businessWhatsapp?: string;
  reason: string;
  photo?: RecommendationPhotoMeta;
  photoDataUrl?: string;
  recommenderName: string;
  recommenderContact?: string;
  status: RecommendationStatus;
  source?: RecommendationSource;
  /** Internal normalized key for duplicate-submission protection. */
  dedupeKey: string;
  reviewNote?: string;
  isPlaceholder?: boolean;
  reviewedAt?: ISODateString;
}

export interface CreateRecommendationInput {
  businessName: string;
  ownerName?: string;
  category: BusinessCategory;
  fullAddress: string;
  businessWhatsapp?: string;
  reason: string;
  photoFile?: File | null;
  recommenderName: string;
  recommenderContact?: string;
}

export interface CreateAdminRecommendationInput {
  businessName: string;
  ownerName?: string;
  category: BusinessCategory;
  fullAddress: string;
  businessWhatsapp?: string;
  reason: string;
  photoFile?: File | null;
  recommenderName: string;
  recommenderContact?: string;
  source: RecommendationSource;
  status: RecommendationStatus;
  reviewNote?: string;
}

export interface UpdateRecommendationInput {
  status: RecommendationStatus;
  reviewNote?: string;
}

export interface RecommendationSubmissionResult {
  referenceCode: string;
  submittedAt: ISODateString;
  hasPhoto: boolean;
}
