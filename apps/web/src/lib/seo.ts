import { normalizeHost, platformDoctorHost } from './hosts';
import type { PublicSiteResolve } from './site-api';
import { serverApiFetch, toSiteRenderModel } from './site-api';

function isLocalHost(host: string) {
  return host === 'localhost' || host === '127.0.0.1' || host.endsWith('.localhost');
}

/**
 * The one host search engines should index for this site:
 * a verified custom domain with active SSL if there is one, else the platform subdomain.
 */
export function canonicalHost(site: PublicSiteResolve, requestHost: string): string {
  const primary = site.website.primaryHost;
  if (primary) return normalizeHost(primary);
  const sub = site.website.subdomain;
  if (sub) return platformDoctorHost(sub, requestHost);
  return normalizeHost(requestHost);
}

export function siteOrigin(host: string): string {
  return `${isLocalHost(host) ? 'http' : 'https'}://${host}`;
}

/** Absolute canonical URL for a path (query strings are never canonical). */
export function canonicalUrl(site: PublicSiteResolve, requestHost: string, path: string): string {
  const clean = path === '/' ? '/' : `/${path.replace(/^\/+|\/+$/g, '')}`;
  return `${siteOrigin(canonicalHost(site, requestHost))}${clean === '/' ? '' : clean}`;
}

/**
 * Where a request should be permanently redirected, or null to serve it.
 * Only redirects to a custom domain, and never on local dev hosts.
 */
export function canonicalRedirectHost(site: PublicSiteResolve, requestHost: string): string | null {
  const host = normalizeHost(requestHost);
  const primary = site.website.primaryHost ? normalizeHost(site.website.primaryHost) : null;
  if (!primary || isLocalHost(host) || host === primary) return null;
  return primary;
}

export type SitemapEntry = { url: string; lastModified?: string };

export async function buildSitemapEntries(
  site: PublicSiteResolve,
  requestHost: string,
): Promise<SitemapEntry[]> {
  const model = toSiteRenderModel(site, '/');
  const lastmod = site.website.publishedAt || undefined;
  const paths = new Set<string>(['/']);

  for (const page of model.pages) {
    if (page.isHome || !page.slug || page.slug === '/') continue;
    paths.add(page.slug);
  }

  const guides = model.sections.find((s) => s.type === 'patient-guides');
  if (Array.isArray(guides?.data.items)) {
    for (const item of guides.data.items as Array<{ slug?: string }>) {
      if (item.slug) paths.add(`/guides/${item.slug}`);
    }
  }

  const entries: SitemapEntry[] = [...paths].map((p) => ({
    url: canonicalUrl(site, requestHost, p),
    lastModified: lastmod,
  }));

  try {
    const posts = await serverApiFetch<Array<{ slug: string; publishedAt?: string | null; updatedAt?: string | null }>>(
      `/public/sites/${site.website.id}/blog`,
    );
    for (const post of posts) {
      entries.push({
        url: canonicalUrl(site, requestHost, `/blog/${post.slug}`),
        lastModified: post.updatedAt || post.publishedAt || undefined,
      });
    }
  } catch {
    // blog unavailable: pages alone are still a valid sitemap
  }

  return entries;
}

function xmlEscape(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function sitemapXml(entries: SitemapEntry[]): string {
  const urls = entries
    .map((e) => {
      const lm = e.lastModified ? `<lastmod>${new Date(e.lastModified).toISOString()}</lastmod>` : '';
      return `  <url><loc>${xmlEscape(e.url)}</loc>${lm}</url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
