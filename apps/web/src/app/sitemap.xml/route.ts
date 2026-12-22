import { NextRequest } from 'next/server';
import { isPublicDoctorHost, normalizeHost } from '@/lib/hosts';
import { resolvePublicSite } from '@/lib/site-api';
import { MARKETING_SERVICES } from '@/lib/marketing-services';
import { buildSitemapEntries, siteOrigin, sitemapXml } from '@/lib/seo';

export const dynamic = 'force-dynamic';

const MARKETING_PATHS = [
  '/',
  ...MARKETING_SERVICES.map((s) => `/services/${s.slug}`),
  '/terms',
  '/privacy',
  '/data-processing',
];

function xml(body: string, status = 200) {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

/** One sitemap per host: a doctor's site on its own domain, else the marketing site. */
export async function GET(request: NextRequest) {
  const host = normalizeHost(request.headers.get('x-forwarded-host') || request.headers.get('host'));

  if (!isPublicDoctorHost(host)) {
    const origin = siteOrigin(host);
    return xml(sitemapXml(MARKETING_PATHS.map((p) => ({ url: `${origin}${p === '/' ? '' : p}` }))));
  }

  const site = await resolvePublicSite(host);
  if (!site) return xml(sitemapXml([]), 404);
  return xml(sitemapXml(await buildSitemapEntries(site, host)));
}
