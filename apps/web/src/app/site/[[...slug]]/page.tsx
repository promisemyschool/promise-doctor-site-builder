import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteRenderer, normalizeLocale } from '@doctorsite/template-engine';
import { SiteAnalytics } from '@/components/site-analytics';
import { normalizeHost } from '@/lib/hosts';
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
    const slug = path.replace(/^\/blog\//, '').replace(/\/$/, '');
    const post = await fetchPublicBlogPost(resolved.website.id, slug);
    if (post) {
      model.blogPost = post;
      model.seo = {
        title: post.seoTitle || post.title,
        description: post.seoDescription || post.excerpt,
      };
    }
  }
  return model;
}

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const h = await headers();
  const host = normalizeHost(h.get('x-ds-host') || h.get('host'));
  const { slug } = await params;
  const path = pathFromSlug(slug);
  const model = await loadSite(host, path);
  if (!model) {
    return { title: 'Site not found', robots: { index: false } };
  }
  return {
    title: model.seo?.title || model.name,
    description: model.seo?.description,
    robots: { index: true, follow: true },
    openGraph: {
      title: model.seo?.title || model.name,
      description: model.seo?.description,
      images: model.seo?.ogImage ? [model.seo.ogImage] : undefined,
    },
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
  const model = toSiteRenderModel(resolved, path);
  if (path.startsWith('/blog/') && path !== '/blog/') {
    const slug = path.replace(/^\/blog\//, '').replace(/\/$/, '');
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
  if (path !== '/' && !model.blogPost) {
    const known = model.pages.some((page) => {
      if (page.isHome || page.slug === '/') return false;
      return (
        path === page.slug ||
        path === `${page.slug}/` ||
        path.startsWith(`${page.slug}/`)
      );
    });
    if (!known && !path.startsWith('/blog')) notFound();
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
    </>
  );
}
