import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import {
  SiteRenderer,
  findSectionPost,
  normalizeLocale,
  pathSlug,
  standardSectionId,
} from '@doctorsite/template-engine';
import { SiteAnalytics } from '@/components/site-analytics';
import { prescriptionSitePath, prescriptionWorkspaceForSite } from '@/lib/prescription-site-link';
import { normalizeHost } from '@/lib/hosts';
import { canonicalHost, canonicalRedirectHost, canonicalUrl, siteOrigin } from '@/lib/seo';
import {
  fetchPublicBlogPost,
  resolvePublicSite,
  toSiteRenderModel,
} from '@/lib/site-api';

type Props = {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<{ lang?: string }>;
};

function pathFromSlug(slug?: string[]) {
  if (!slug?.length) return '/';
  return `/${slug.join('/')}`;
}

async function loadSite(host: string, path: string) {
  const resolved = await resolvePublicSite(host);
  if (!resolved) return null;
  const model = toSiteRenderModel(resolved, path);
  if (path.startsWith('/blog/') && path !== '/blog/') {
    const slug = pathSlug(path);
    const post = await fetchPublicBlogPost(resolved.website.id, slug);
    if (post) {
      model.blogPost = post;
      model.seo = {
        title: post.seoTitle || post.title,
        description: post.seoDescription || post.excerpt,
      };
    }
  }
  return { model, resolved };
}

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const h = await headers();
  const host = normalizeHost(h.get('x-ds-host') || h.get('host'));
  const { slug } = await params;
  const path = pathFromSlug(slug);
  const loaded = await loadSite(host, path);
  if (!loaded) {
    return { title: 'Site not found', robots: { index: false } };
  }
  const { model, resolved } = loaded;
  return {
    metadataBase: new URL(siteOrigin(canonicalHost(resolved, host))),
    alternates: { canonical: canonicalUrl(resolved, host, path) },
    title: model.seo?.title || model.name,
    description: model.seo?.description,
    robots: { index: true, follow: true },
    openGraph: {
      url: canonicalUrl(resolved, host, path),
      title: model.seo?.title || model.name,
      description: model.seo?.description,
      images: model.seo?.ogImage ? [model.seo.ogImage] : undefined,
    },
    icons: model.faviconUrl ? { icon: model.faviconUrl } : undefined,
  };
}

export default async function PublicSitePage({ params, searchParams }: Props) {
  const h = await headers();
  const host = normalizeHost(h.get('x-ds-host') || h.get('host'));
  const { slug } = await params;
  const { lang } = await searchParams;
  const path = pathFromSlug(slug);

  const resolved = await resolvePublicSite(host);
  if (!resolved) {
    notFound();
  }
  const redirectHost = canonicalRedirectHost(resolved, host);
  if (redirectHost) {
    const qs = lang ? `?lang=${encodeURIComponent(lang)}` : '';
    permanentRedirect(`${siteOrigin(redirectHost)}${path === '/' ? '/' : path}${qs}`);
  }
  const model = toSiteRenderModel(resolved, path);
  if (path.startsWith('/blog/') && path !== '/blog/') {
    const slug = pathSlug(path);
    const post = await fetchPublicBlogPost(resolved.website.id, slug);
    if (post) {
      model.blogPost = post;
      model.seo = {
        title: post.seoTitle || post.title,
        description: post.seoDescription || post.excerpt,
      };
    }
  }
  model.locale = normalizeLocale(lang);
  // A missing article is a 404, not an empty page.
  if (path.startsWith('/blog/') && path !== '/blog/' && !model.blogPost && !findSectionPost(model.sections, path)) {
    notFound();
  }
  if (path.startsWith('/guides/') && path !== '/guides/') {
    const slug = pathSlug(path);
    const guides = model.sections.find((section) => section.type === 'patient-guides');
    const items = Array.isArray(guides?.data.items)
      ? (guides.data.items as Array<{
          title?: string;
          excerpt?: string;
          slug?: string;
          category?: string;
          content?: string;
        }>)
      : [];
    const guide = items.find((item) => item.slug === slug);
    if (guide) {
      model.guidePost = {
        title: guide.title || 'Patient guide',
        excerpt: guide.excerpt,
        category: guide.category,
        content: guide.content || guide.excerpt || '',
      };
    } else {
      notFound();
    }
  }
  if (path !== '/' && !model.blogPost && !model.guidePost && !standardSectionId(path)) {
    const known = model.pages.some((page) => {
      if (page.isHome || page.slug === '/') return false;
      return (
        path === page.slug ||
        path === `${page.slug}/` ||
        path.startsWith(`${page.slug}/`)
      );
    });
    if (!known && !path.startsWith('/blog') && !path.startsWith('/guides')) notFound();
  }

  return (
    <>
      <SiteAnalytics
        websiteId={model.websiteId}
        measurementId={resolved.analytics?.measurementId}
      />
      <SiteRenderer
        model={model}
        linkComponent={({ href, children, style, className }) => (
          <Link href={href} style={style} className={className}>
            {children}
          </Link>
        )}
      />
      {path === '/' && prescriptionWorkspaceForSite(host) && (
        <div className="border-t border-slate-200 bg-white px-5 py-3 text-center text-sm">
          <Link href={prescriptionSitePath} className="text-slate-700 underline underline-offset-4">
            {model.locale === 'bn' ? 'ডাক্তারের লগইন' : 'Doctor sign-in'}
          </Link>
        </div>
      )}
    </>
  );
}
