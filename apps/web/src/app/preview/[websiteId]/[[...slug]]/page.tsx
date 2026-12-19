'use client';

import { use, useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  SiteRenderer,
  mergeTheme,
  normalizeTheme,
} from '@doctorsite/template-engine';
import { apiFetch } from '@/lib/api';
import {
  mapWebsitePages,
  mapWebsiteSections,
  toSiteRenderModel,
  type WebsiteDetail,
} from '@/lib/site-api';

type Props = {
  params: Promise<{ websiteId: string; slug?: string[] }>;
};

function pathFromSlug(slug?: string[]) {
  if (!slug?.length) return '/';
  return `/${slug.join('/')}`;
}

export default function PreviewPage({ params }: Props) {
  const { websiteId, slug } = use(params);
  const path = pathFromSlug(slug);

  const detailQuery = useQuery({
    queryKey: ['preview-website', websiteId],
    queryFn: async () => {
      const website = await apiFetch<WebsiteDetail>(`/websites/${websiteId}`);
      const [sections, pages, chambers] = await Promise.all([
        apiFetch<unknown[]>(`/websites/${websiteId}/sections`).catch(
          () => website.sections || [],
        ),
        apiFetch<unknown[]>(`/websites/${websiteId}/pages`).catch(
          () => website.pages || [],
        ),
        apiFetch<
          Array<{
            id: string;
            name: string;
            address?: string;
            city?: string;
            mapsUrl?: string | null;
            phone?: string;
          }>
        >('/chambers').catch(() => []),
      ]);
      return { website, sections, pages, chambers };
    },
  });

  const model = useMemo(() => {
    if (!detailQuery.data) return null;
    const { website, sections, pages, chambers } = detailQuery.data;
    return toSiteRenderModel(
      {
        website,
        theme: mergeTheme(normalizeTheme(website.theme)),
        sections: mapWebsiteSections(sections),
        pages: mapWebsitePages(pages),
        chambers: Array.isArray(chambers) ? chambers : [],
        published: false,
        doctor: website.doctor,
        settings: website.settings,
        navigation: website.navigation,
      },
      path,
      { isPreview: true },
    );
  }, [detailQuery.data, path]);

  if (detailQuery.isLoading) {
    return (
      <main className="grid min-h-screen place-items-center p-8 text-sm text-slate-600">
        Loading preview…
      </main>
    );
  }

  if (detailQuery.isError || !model) {
    return (
      <main className="grid min-h-screen place-items-center p-8 text-center">
        <div>
          <h1 className="text-xl font-semibold">Preview unavailable</h1>
          <p className="mt-2 text-sm text-slate-600">
            Could not load website draft. Sign in as the doctor and try again.
          </p>
          <Link
            href="/dashboard/website"
            className="mt-4 inline-block text-teal-700"
          >
            Back to website
          </Link>
        </div>
      </main>
    );
  }

  return (
    <SiteRenderer
      model={model}
      linkComponent={({ href, children, style, className }) => {
        const next =
          href.startsWith('#') || href.startsWith('http')
            ? href
            : `/preview/${websiteId}${href === '/' ? '' : href}`;
        return (
          <Link href={next} style={style} className={className}>
            {children}
          </Link>
        );
      }}
    />
  );
}
