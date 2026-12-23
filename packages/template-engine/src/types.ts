import type { ComponentType, CSSProperties, ReactNode } from 'react';
import type { LocalizedText } from './localized-text';
import type { ChamberHours } from './visits';

export type LayoutStyle =
  | 'split-hero'
  | 'centered-hero'
  | 'editorial'
  | 'overlay-hero'
  | 'minimal'
  | 'bold-bands'
  | 'signature'
  | CardioLayout
  | SpecialityLayout;

/** Six layouts drawn for cardiology only. */
export const CARDIO_LAYOUTS = [
  'cardio-rhythm',
  'cardio-echo',
  'cardio-listen',
  'cardio-vessel',
  'cardio-pressure',
  'cardio-chambers',
] as const;
export type CardioLayout = (typeof CARDIO_LAYOUTS)[number];

/** Specialities with six layouts of their own, named like their templates: `dental-01` to `dental-06`. */
export const SPECIALITY_KITS = [
  'dermatology',
  'pediatrics',
  'gynecology',
  'orthopedic',
  'medicine',
  'general',
  'dental',
  'surgery',
  'ophthalmology',
  'psychiatry',
  'ent',
  'neurology',
] as const;
export type SpecialityKit = (typeof SPECIALITY_KITS)[number];
export type SpecialityLayout = `${SpecialityKit}-0${1 | 2 | 3 | 4 | 5 | 6}`;
export const SPECIALITY_LAYOUTS = SPECIALITY_KITS.flatMap((kit) =>
  ([1, 2, 3, 4, 5, 6] as const).map((n) => `${kit}-0${n}` as SpecialityLayout),
);

/** Which speciality's drawings a layout uses. Also `data-kit` on the site root. */
export type Kit = 'cardio' | SpecialityKit;
export function kitOf(layoutStyle?: string | null): Kit | undefined {
  if (layoutStyle?.startsWith('cardio-')) return 'cardio';
  return SPECIALITY_LAYOUTS.includes(layoutStyle as SpecialityLayout)
    ? (layoutStyle!.slice(0, -3) as SpecialityKit)
    : undefined;
}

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
  | 'videos'
  | 'patient-guides'
  | 'social-platforms'
  | 'contact'
  | 'cta';

export type RevealStyle =
  | 'none'
  | 'fade'
  | 'fade-up'
  | 'fade-down'
  | 'slide-left'
  | 'slide-right'
  | 'zoom'
  | 'blur';

export interface RevealAnimation {
  style: RevealStyle;
  duration: 'fast' | 'normal' | 'slow';
  stagger: boolean;
  once: boolean;
  easing?: 'ease-out' | 'spring';
}

/** Per-section override; empty / 'inherit' uses the site default. */
export type SectionAnimation = RevealStyle | 'inherit';

export interface SectionStyle {
  animation?: SectionAnimation;
  [key: string]: unknown;
}

/** Header and footer content the doctor controls. Empty values use the built-in copy. */
export interface SiteChromeSettings {
  showHeaderCta?: boolean;
  headerCtaLabel?: string | LocalizedText;
  headerCtaHref?: string;
  footerText?: string | LocalizedText;
  footerDisclaimer?: string | LocalizedText;
  showFooterSocial?: boolean;
}

export interface ThemeConfig {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  mutedTextColor: string;
  fontHeading?: string;
  fontBody?: string;
  borderRadius?: string;
  layoutStyle?: LayoutStyle;
  loadAnimation?: 'none' | 'fade' | 'rise' | 'scale';
  revealAnimation?: RevealAnimation;
  chrome?: SiteChromeSettings;
}

export interface SectionConfig {
  id: string;
  type: SectionType;
  enabled: boolean;
  order: number;
  data: Record<string, unknown>;
}

export interface PageConfig {
  id: string;
  slug: string;
  title: string;
  isHome?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  featuredImageUrl?: string;
  ogImage?: string;
  heading?: string;
  content?: string;
  showInNav?: boolean;
  isPublished?: boolean;
  sectionIds?: string[];
}

export interface TemplateDefinition {
  id: string;
  slug: string;
  name: string;
  specialty: string;
  description: string;
  layoutStyle: LayoutStyle;
  previewImage?: string;
  theme: ThemeConfig;
  defaultSections: SectionConfig[];
  defaultPages: PageConfig[];
}

export interface NavItem {
  label: string;
  href: string;
}

export interface SiteRenderModel {
  websiteId: string;
  name: string;
  subdomain?: string | null;
  doctorName: string;
  professionalTitle?: string | null;
  specialtyName?: string | null;
  logoUrl?: string | null;
  faviconUrl?: string | null;
  theme: ThemeConfig;
  layoutStyle: LayoutStyle;
  sections: SectionConfig[];
  pages: PageConfig[];
  nav: NavItem[];
  currentPath: string;
  locale?: 'en' | 'bn';
  contactPhone?: string | null;
  whatsappEnabled?: boolean;
  whatsappNumber?: string | null;
  mapsEnabled?: boolean;
  mapsApiKey?: string | null;
  demoSlug?: string | null;
  basePath?: string | null;
  seo?: {
    title?: string;
    description?: string;
    ogImage?: string;
  };
  isPreview?: boolean;
  apiUrl?: string;
  chambers?: Array<{
    id: string;
    name: string;
    openDays?: number[];
    fee?: string | null;
    hours?: ChamberHours[];
    closedDates?: string[];
  }>;
  blogPost?: {
    title: string;
    content: string;
    excerpt?: string;
    publishedAt?: string | null;
  } | null;
  guidePost?: {
    title: string;
    content: string;
    excerpt?: string;
    category?: string;
  } | null;
}

export interface LinkComponentProps {
  href: string;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  'data-active'?: string;
}

export type LinkComponent = ComponentType<LinkComponentProps>;
