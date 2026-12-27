import type { BusinessCategory, EntityId, FirestoreTimestamps, ISODateString } from './common';

export interface DocumentationPhoto {
  id: string;
  src: string;
  alt: string;
  caption: string;
  aspect: '16/9' | '4/3';
  stage?: 'before' | 'process' | 'final';
}

export interface DocumentationEntry extends FirestoreTimestamps {
  id: EntityId;
  accessionNumber: string;
  title: string;
  businessName: string;
  category: BusinessCategory;
  city: string;
  area: string;
  /** ISO date when the banner was distributed / installed. */
  distributionDate: ISODateString;
  publishedAt: ISODateString;
  coverImage: string;
  coverAlt: string;
  coverCaption: string;
  beforePhoto: DocumentationPhoto;
  afterPhoto: DocumentationPhoto;
  processPhotos: DocumentationPhoto[];
  finalInstallationPhoto: DocumentationPhoto;
  shortDescription: string;
  beneficiaryStory: string[];
  bannerSpecs: {
    size: string;
    material: string;
    finish: string;
    mountedBy: string;
  };
  fieldNotes: string[];
  beneficiaryId: EntityId;
  /** True for sample/DEMO entries so fictional records are never presented as actual beneficiaries. */
  isDemo: boolean;
  published: boolean;
}
