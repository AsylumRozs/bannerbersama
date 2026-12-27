export interface HeroSlideContent {
  id: string;
  src: string;
  alt: string;
  caption: string;
  positionClass?: string;
}

export interface HeroSectionContent {
  kicker: string;
  titleLine1: string;
  titleLine2: string;
  description: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  faviconUrl?: string;
  slides: HeroSlideContent[];
}

export interface AboutSectionContent {
  kicker: string;
  title: string;
  description: string;
  quote: string;
  imageSrc: string;
  imageAlt: string;
  imageCaption: string;
}

export type PillarKey = 'tujuan' | 'misi' | 'nilai';

export interface PillarItemContent {
  number: string;
  title: string;
  description: string;
}

export interface PillarTabContent {
  key: PillarKey;
  label: string;
  summary: string;
  items: PillarItemContent[];
}

export interface PillarsSectionContent {
  kicker: string;
  tabs: PillarTabContent[];
}

export interface WorkflowStepContent {
  number: string;
  title: string;
  description: string;
}

export interface HowItWorksSectionContent {
  kicker: string;
  title: string;
  description: string;
  steps: WorkflowStepContent[];
}

export interface SectionHeadingContent {
  kicker: string;
  title: string;
  description: string;
}

export interface FooterContent {
  description: string;
  copyrightText: string;
  note: string;
}

export interface SiteContent {
  hero: HeroSectionContent;
  about: AboutSectionContent;
  pillars: PillarsSectionContent;
  howItWorks: HowItWorksSectionContent;
  documentationHeading: SectionHeadingContent;
  recommendHeading: SectionHeadingContent;
  contactHeading: SectionHeadingContent;
  footer: FooterContent;
}
