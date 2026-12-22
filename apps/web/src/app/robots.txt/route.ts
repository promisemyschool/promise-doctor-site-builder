import { NextRequest } from 'next/server';
import { isPublicDoctorHost, normalizeHost } from '@/lib/hosts';
import { resolvePublicSite } from '@/lib/site-api';
import { canonicalHost, siteOrigin } from '@/lib/seo';

export const dynamic = 'force-dynamic';

function text(body: string) {
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

/** Per-host robots.txt pointing at that site's canonical sitemap. */
export async function GET(request: NextRequest) {
  const host = normalizeHost(request.headers.get('x-forwarded-host') || request.headers.get('host'));

  if (!isPublicDoctorHost(host)) {
    return text(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /dashboard',
        'Disallow: /admin',
        'Disallow: /preview',
        'Disallow: /site-demo',
        'Disallow: /api',
        '',
        `Sitemap: ${siteOrigin(host)}/sitemap.xml`,
        '',
      ].join('\n'),
    );
  }

  const site = await resolvePublicSite(host);
  if (!site) return text('User-agent: *\nDisallow: /\n');
  return text(
    [
      'User-agent: *',
      'Allow: /',
      '',
      `Sitemap: ${siteOrigin(canonicalHost(site, host))}/sitemap.xml`,
      '',
    ].join('\n'),
  );
}
