import type { EntityId, ISODateString } from './common';

export interface CampaignStep {
  number: string;
  title: string;
  description: string;
  note: string;
}

export interface CampaignPrinciple {
  number: string;
  title: string;
  description: string;
}

export interface ContactInquiryInput {
  name: string;
  email: string;
  topic: 'general' | 'recommendation-followup' | 'press-media' | 'local-collaboration';
  message: string;
}

export interface ContactInquiry extends ContactInquiryInput {
  id: EntityId;
  submittedAt: ISODateString;
}

export interface AdminUserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: 'organizer' | 'editor' | 'viewer';
}

export interface CampaignStatPlaceholder {
  id: string;
  label: string;
  valuePlaceholder: string;
  note: string;
}

export interface CampaignSettings {
  campaignName: string;
  organizerName: string;
  tagline: string;
  acceptingRecommendations: boolean;
  serviceAreas: string[];
  contactEmail: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  instagramHandle: string;
  instagramUrl: string;
  googleFormUrl: string;
  socialHandle: string;
  transparencyNote: string;
}
