import type { SiteLocale } from './i18n';

export type SiteLinkContext = {
  demoSlug?: string | null;
  basePath?: string | null;
  currentPath?: string | null;
};

const SECTION_BY_PATH: Record<string, string> = {
  '/': 'home',
  '/about': 'profile',
  '/services': 'services',
  '/contact': 'contact',
  '/chambers': 'chambers',
  '/appointment': 'appointment',
  '/appointments': 'appointment',
  '/education': 'qualifications',
  '/guides': 'guides',
};

function cleanPath(path: string) {
  const raw = path.split('?')[0].split('#')[0] || '/';
  if (raw.length > 1 && raw.endsWith('/')) return raw.slice(0, -1);
  return raw || '/';
}

export function standardSectionId(path: string): string | null {
  const clean = cleanPath(path);
  if (clean === '/') return null;
  return SECTION_BY_PATH[clean] || null;
}

export function sectionHashForHref(href: string): string | null {
  if (!href || href.startsWith('#') || href.startsWith('tel:') || href.startsWith('http')) {
    return href.startsWith('#') ? href : null;
  }
  const id = SECTION_BY_PATH[cleanPath(href)];
  return id ? `#${id}` : null;
}

function withQuery(path: string, locale: SiteLocale, hash = '') {
  const joiner = path.includes('?') ? '&' : '?';
  return `${path}${joiner}lang=${locale}${hash}`;
}

export function homeHref(locale: SiteLocale, context: SiteLinkContext = {}) {
  if (context.demoSlug) {
    return `/site-demo/${context.demoSlug}?path=${encodeURIComponent('/')}&lang=${locale}`;
  }
  const base = (context.basePath || '').replace(/\/$/, '');
  return withQuery(base || '/', locale);
}

export function languageHref(
  locale: SiteLocale,
  context: SiteLinkContext = {},
  hash = '',
) {
  const current = context.currentPath || '/';
  const section = standardSectionId(current);
  const path = section ? '/' : current;
  const href = withLang(path, locale, context.demoSlug, context.basePath);
  return `${href}${hash || (section ? `#${section}` : '')}`;
}

export function navHref(
  href: string,
  locale: SiteLocale,
  context: SiteLinkContext = {},
) {
  const hash = sectionHashForHref(href);
  if (hash) {
    const current = context.currentPath || '/';
    const onHome = current === '/' || current === '' || Boolean(standardSectionId(current));
    if (onHome) return hash;
    return `${homeHref(locale, context)}${hash}`;
  }
  return withLang(href, locale, context.demoSlug, context.basePath);
}

/** A doctor-typed or built-in CTA link that still works from blog, guide and custom pages. */
export function ctaHref(
  href: string,
  locale: SiteLocale,
  context: SiteLinkContext = {},
) {
  if (!href.startsWith('#')) return href;
  const current = context.currentPath || '/';
  const onHome = current === '/' || Boolean(standardSectionId(current));
  return onHome ? href : `${homeHref(locale, context)}${href}`;
}

export function withLang(
  href: string,
  locale: SiteLocale,
  demoSlug?: string | null,
  basePath?: string | null,
) {
  if (!href || href.startsWith('#') || href.startsWith('tel:') || href.startsWith('mailto:') || href.startsWith('http')) {
    return href;
  }
  const hashIndex = href.indexOf('#');
  const hash = hashIndex >= 0 ? href.slice(hashIndex) : '';
  const withoutHash = hashIndex >= 0 ? href.slice(0, hashIndex) : href;
  const url = new URL(withoutHash || '/', 'http://local.site');
  url.searchParams.set('lang', locale);
  if (demoSlug) {
    return `/site-demo/${demoSlug}?path=${encodeURIComponent(url.pathname || '/')}&lang=${locale}${hash}`;
  }
  const base = (basePath || '').replace(/\/$/, '');
  const path = base
    ? `${base}${url.pathname === '/' ? '' : url.pathname}`
    : url.pathname;
  const query = url.searchParams.toString();
  return `${query ? `${path}?${query}` : path}${hash}`;
}

/** Doctor-typed links: only http(s), mailto, tel, #anchors and site-relative paths are allowed. */
export function safeUserHref(value: unknown): string {
  const href = typeof value === 'string' ? value.trim() : '';
  if (!href) return '';
  if (href.startsWith('#') || (href.startsWith('/') && !href.startsWith('//'))) return href;
  return /^(https?:|mailto:|tel:)/i.test(href) ? href : '';
}
