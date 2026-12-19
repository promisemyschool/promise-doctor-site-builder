export type WebsiteStatus = 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED';

export type DomainType = 'SUBDOMAIN' | 'CUSTOM';

export type DomainStatus = 'PENDING' | 'VERIFIED' | 'FAILED' | 'REMOVED';

export type SectionType =
  | 'hero'
  | 'doctor-profile'
  | 'qualifications'
  | 'experience'
  | 'specialties'
  | 'services'
  | 'hospital-affiliations'
  | 'chambers'
  | 'appointment-booking'
  | 'testimonials'
  | 'blog-posts'
  | 'faq'
  | 'gallery'
  | 'contact'
  | 'cta';

export type TemplateFamily =
  | 'cardiology'
  | 'dermatology'
  | 'pediatrics'
  | 'gynecology'
  | 'orthopedic'
  | 'medicine';

export type AppointmentStatus =
  | 'REQUESTED'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'COMPLETED'
  | 'RESCHEDULED';

export type BlogPostStatus = 'DRAFT' | 'PUBLISHED' | 'SCHEDULED';

export type SubscriptionPlanCode = 'FREE' | 'PROFESSIONAL' | 'PREMIUM';

export interface ThemeConfig {
  primary: string;
  secondary: string;
  accent?: string;
  background?: string;
  text?: string;
  fontHeading?: string;
  fontBody?: string;
  layoutStyle?: string;
}

export interface SectionConfig {
  id: string;
  type: SectionType;
  enabled: boolean;
  sortOrder?: number;
  data?: Record<string, unknown>;
}
