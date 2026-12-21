'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { slugify } from '@/lib/format';
import { errorMessage, useFeedback } from '@/components/feedback';
import { listWebsitesClient, mapWebsitePages } from '@/lib/site-api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/empty-state';

export default function WebsitePagesPage() {
  const qc = useQueryClient();
  const feedback = useFeedback();
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);

  const websitesQuery = useQuery({
    queryKey: ['websites'],
    queryFn: listWebsitesClient,
  });
  const websiteId = websitesQuery.data?.[0]?.id;

  const pagesQuery = useQuery({
    queryKey: ['website-pages', websiteId],
    enabled: !!websiteId,
    queryFn: async () => {
      const data = await apiFetch<unknown[]>(`/websites/${websiteId}/pages`);
      return mapWebsitePages(data);
    },
  });

  const createMutation = useMutation({
    mutationFn: () => {
      const clean = slug.replace(/^\//, '').trim();
      return apiFetch(`/websites/${websiteId}/pages`, {
        method: 'POST',
        body: JSON.stringify({
          title,
          slug: clean,
          path: clean === 'home' ? '/' : `/${clean}`,
        }),
      });
    },
    onSuccess: () => {
      setTitle('');
      setSlug('');
      setSlugTouched(false);
      qc.invalidateQueries({ queryKey: ['website-pages', websiteId] });
      feedback.success('Page added. Open it in the builder to add content.');
    },
    onError: (e) => feedback.error(`Could not add page: ${errorMessage(e)}`),
  });

  const deleteMutation = useMutation({
    mutationFn: (pageId: string) =>
      apiFetch(`/websites/${websiteId}/pages/${pageId}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['website-pages', websiteId] });
      feedback.success('Page deleted.');
    },
    onError: (e) => feedback.error(`Could not delete page: ${errorMessage(e)}`),
  });

  async function removePage(page: { id: string; title: string }) {
    const ok = await feedback.confirm({
      title: `Delete the “${page.title}” page?`,
      message: 'The page and its content are removed from your website. This cannot be undone.',
    });
    if (ok) deleteMutation.mutate(page.id);
  }

  if (websitesQuery.isLoading) return <LoadingBlock />;
  if (!websiteId) {
    return (
      <EmptyState
        title="Create a website first"
        action={
          <Link href="/dashboard/website">
            <Button>Go to website</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Pages
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Add and remove pages here. Page content, sections and SEO are edited in the{' '}
          <Link href="/dashboard/website/builder" className="text-teal-700 underline">
            builder
          </Link>
          .
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add page</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Input
            placeholder="Title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
            className="max-w-xs"
          />
          <Input
            placeholder="about"
            aria-label="Page address"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(slugify(e.target.value));
            }}
            className="max-w-xs"
          />
          <Button
            disabled={!title || !slug || createMutation.isPending}
            onClick={() => createMutation.mutate()}
          >
            Add page
          </Button>
          {slug ? (
            <p className="w-full text-xs text-slate-500">Page address: /{slug}</p>
          ) : null}
        </CardContent>
      </Card>

      {pagesQuery.isLoading ? (
        <LoadingBlock />
      ) : pagesQuery.isError ? (
        <ErrorState message="Could not load pages." />
      ) : !pagesQuery.data?.length ? (
        <EmptyState
          title="No pages yet"
          description="Home is created with your website. Add About or Contact pages here."
        />
      ) : (
        <Card>
          <CardContent className="divide-y divide-slate-100 p-0">
            {pagesQuery.data.map((page) => (
              <div
                key={page.id}
                className="flex items-center justify-between gap-3 px-5 py-4"
              >
                <div>
                  <p className="font-medium text-slate-900">{page.title}</p>
                  <p className="text-sm text-slate-500">{page.slug}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Link href={`/dashboard/website/builder?page=${page.id}`}>
                    <Button size="sm" variant="outline">
                      Edit in builder
                    </Button>
                  </Link>
                  {page.isHome ? (
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs text-teal-800">
                      Home
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => removePage(page)}
                    >
                      Delete
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
