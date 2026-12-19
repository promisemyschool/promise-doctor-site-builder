import type { ComponentType, CSSProperties, ReactNode } from 'react';

export type LayoutStyle =
  | 'split-hero'
  | 'centered-hero'
  | 'editorial'
  | 'overlay-hero'
  | 'minimal'
  | 'bold-bands';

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
  chambers?: Array<{ id: string; name: string }>;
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
