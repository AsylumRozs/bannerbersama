import type { BusinessCategory, EntityId, FirestoreTimestamps, ISODateString } from './common';

export type BeneficiaryStage =
  | 'verified'
  | 'design-drafting'
  | 'printing'
  | 'scheduled-handover'
  | 'installed';

export const BENEFICIARY_STAGE_LABELS: Record<BeneficiaryStage, string> = {
  verified: 'Terverifikasi',
  'design-drafting': 'Desain',
  printing: 'Cetak',
  'scheduled-handover': 'Jadwal Serah Terima',
  installed: 'Terpasang',
};

export interface BannerSpecification {
  material: string;
  dimensions: string;
  mountingType: string;
  colorNote?: string;
}

export interface Beneficiary extends FirestoreTimestamps {
  id: EntityId;
  recordNumber: string;
  businessName: string;
  ownerName: string;
  category: BusinessCategory;
  area: string;
  city: string;
  operatingHours?: string;
  businessSummary: string;
  recommendationId?: EntityId;
  stage: BeneficiaryStage;
  bannerSpec: BannerSpecification;
  beforeImageUrl?: string;
  afterImageUrl?: string;
  published: boolean;
  distributionDate?: ISODateString;
  documentationId?: EntityId;
  notes?: string;
  /** True for sample/DEMO entries so fictional records are never presented as real beneficiaries. */
  isDemo: boolean;
}

export interface UpsertBeneficiaryInput {
  businessName: string;
  ownerName: string;
  category: BusinessCategory;
  area: string;
  city: string;
  operatingHours?: string;
  businessSummary: string;
  stage: BeneficiaryStage;
  material: string;
  dimensions: string;
  mountingType: string;
  distributionDate?: ISODateString;
  beforeImageUrl?: string;
  afterImageUrl?: string;
  published: boolean;
  notes?: string;
}
