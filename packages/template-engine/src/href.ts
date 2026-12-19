import type { SiteLocale } from './i18n';

export function withLang(
  href: string,
  locale: SiteLocale,
  demoSlug?: string | null,
) {
  if (!href || href.startsWith('#') || href.startsWith('tel:') || href.startsWith('http')) {
    return href;
  }
  const url = new URL(href, 'http://local.site');
  url.searchParams.set('lang', locale);
  if (demoSlug) {
    return `/site-demo/${demoSlug}?path=${encodeURIComponent(url.pathname || '/')}&lang=${locale}`;
  }
  const query = url.searchParams.toString();
  return query ? `${url.pathname}?${query}` : url.pathname;
}
