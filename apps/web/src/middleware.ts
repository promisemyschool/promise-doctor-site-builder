import { NextRequest, NextResponse } from 'next/server';
import {
  getDoctorSubdomain,
  isPlatformAppHost,
  isPublicDoctorHost,
  normalizeHost,
} from './lib/hosts';
import { prescriptionSitePath, prescriptionWorkspaceForSite } from './lib/prescription-site-link';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = normalizeHost(request.headers.get('host'));
  const authed = request.cookies.get('ds_auth')?.value === '1';

  if (pathname === prescriptionSitePath && isPublicDoctorHost(host)) {
    const workspace = prescriptionWorkspaceForSite(host);
    if (workspace) return NextResponse.redirect(workspace);
  }

  // Skip internal/public renderer paths, preview, and static assets
  const skipRewrite =
    pathname.startsWith('/site') ||
    pathname.startsWith('/site-demo') ||
    pathname.startsWith('/preview') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.includes('.');

  if (!skipRewrite && isPublicDoctorHost(host)) {
    const url = request.nextUrl.clone();
    const slug = pathname === '/' ? '' : pathname;
    url.pathname = `/site${slug}`;
    const res = NextResponse.rewrite(url);
    res.headers.set('x-ds-host', host);
    const sub = getDoctorSubdomain(host);
    if (sub) res.headers.set('x-ds-subdomain', sub);
    return res;
  }

  // Platform app hosts keep portal routes
  if (isPlatformAppHost(host) || getDoctorSubdomain(host) === null) {
    if (pathname.startsWith('/dashboard') && !authed) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('next', pathname);
      return NextResponse.redirect(url);
    }

    if (pathname.startsWith('/admin') && !authed) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('next', pathname);
      return NextResponse.redirect(url);
    }

    if (pathname.startsWith('/preview') && !authed) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('next', pathname);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
