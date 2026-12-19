import type {
  LayoutStyle,
  PageConfig,
  SectionConfig,
  SectionType,
  ThemeConfig,
} from './types';
import { defaultTheme, mergeTheme } from './theme';

const SECTION_ALIASES: Record<string, SectionType> = {
  hero: 'hero',
  about: 'doctor-profile',
  'doctor-profile': 'doctor-profile',
  credentials: 'qualifications',
  qualifications: 'qualifications',
  experience: 'experience',
  specialties: 'specialties',
  services: 'services',
  'hospital-affiliations': 'hospital-affiliations',
  chambers: 'chambers',
  appointments: 'appointment-booking',
  'appointment-booking': 'appointment-booking',
  testimonials: 'testimonials',
  blog: 'blog-posts',
  'blog-posts': 'blog-posts',
  faq: 'faq',
  gallery: 'gallery',
  videos: 'videos',
  video: 'videos',
  'patient-guides': 'patient-guides',
  guides: 'patient-guides',
  education: 'patient-guides',
  'social-platforms': 'social-platforms',
  social: 'social-platforms',
  contact: 'contact',
  cta: 'cta',
};

const HERO_TO_LAYOUT: Record<string, LayoutStyle> = {
  'split-left-copy': 'split-hero',
  'full-bleed-centered': 'centered-hero',
  'stacked-portrait': 'editorial',
  'split-hero': 'split-hero',
  'centered-hero': 'centered-hero',
  editorial: 'editorial',
  'card-grid': 'split-hero',
  'overlay-hero': 'overlay-hero',
  minimal: 'minimal',
  'bold-bands': 'bold-bands',
};

const LAYOUT_STYLES = new Set<LayoutStyle>([
  'split-hero',
  'centered-hero',
  'editorial',
  'overlay-hero',
  'minimal',
  'bold-bands',
]);

export function isLayoutStyle(value: unknown): value is LayoutStyle {
  return typeof value === 'string' && LAYOUT_STYLES.has(value as LayoutStyle);
}

export function normalizeSectionType(type: string): SectionType | null {
  return SECTION_ALIASES[type] || null;
}

export function normalizeTheme(raw: unknown): ThemeConfig {
  if (!raw || typeof raw !== 'object') return { ...defaultTheme };
  const t = raw as Record<string, unknown>;

  if (typeof t.primaryColor === 'string') {
    return mergeTheme(t as Partial<ThemeConfig>);
  }

  const colors = (t.colors as Record<string, string> | undefined) || {};
  const typography = (t.typography as Record<string, string> | undefined) || {};
  const layout = (t.layout as Record<string, unknown> | undefined) || {};

  return mergeTheme({
    primaryColor: colors.primary,
    secondaryColor: colors.secondary || colors.primary,
    accentColor: colors.accent,
    backgroundColor: colors.surface || colors.background,
    surfaceColor: '#ffffff',
    textColor: colors.text,
    mutedTextColor: colors.muted,
    fontHeading: typography.heading,
    fontBody: typography.body,
    borderRadius:
      layout.radius != null ? `${Number(layout.radius)}px` : undefined,
  });
}

export function layoutStyleFromTheme(raw: unknown, fallback?: LayoutStyle): LayoutStyle {
  if (raw && typeof raw === 'object') {
    const record = raw as {
      layoutStyle?: unknown;
      layout?: { heroStyle?: string };
    };
    if (isLayoutStyle(record.layoutStyle)) return record.layoutStyle;
    const mapped = record.layout?.heroStyle
      ? HERO_TO_LAYOUT[record.layout.heroStyle]
      : undefined;
    if (mapped) return mapped;
  }
  return fallback && isLayoutStyle(fallback) ? fallback : 'split-hero';
}

export function normalizeApiSection(raw: Record<string, unknown>, index = 0): SectionConfig | null {
  const type = normalizeSectionType(String(raw.type || ''));
  if (!type) return null;
  return {
    id: String(raw.id || raw.sectionKey || `${type}-${index}`),
    type,
    enabled: raw.enabled !== false,
    order: Number(raw.order ?? raw.sortOrder ?? index),
    data: (raw.data as Record<string, unknown>) || {},
  };
}

export function normalizeApiPage(raw: Record<string, unknown>): PageConfig {
  const slug = String(raw.slug || '/');
  const path = String(raw.path || (slug === 'home' || slug === '/' ? '/' : `/${slug.replace(/^\//, '')}`));
  return {
    id: String(raw.id || slug),
    slug: path === '/' ? '/' : path,
    title: String(raw.title || slug),
    isHome: Boolean(raw.isHome) || slug === 'home' || path === '/',
    seoTitle: (raw.seoTitle as string) || undefined,
    seoDescription: (raw.seoDescription as string) || undefined,
    featuredImageUrl: (raw.featuredImageUrl as string) || undefined,
    ogImage: (raw.ogImage as string) || undefined,
    heading: (raw.heading as string) || undefined,
    content: (raw.content as string) || undefined,
    showInNav: raw.showInNav !== false,
  };
}
