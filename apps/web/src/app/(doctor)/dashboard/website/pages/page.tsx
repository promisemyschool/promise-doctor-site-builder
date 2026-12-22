'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { slugify } from '@/lib/format';
import { errorMessage, useFeedback } from '@/components/feedback';
import { listWebsitesClient, mapWebsitePages } from '@/lib/site-api';
import { Button, buttonClass } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/empty-state';

/** Page addresses accept English letters and numbers only (the API strips the rest). */
function pageSlug(text: string): string {
  return slugify(text).replace(/[^a-z0-9-]+/g, '').replace(/^-+|-+$/g, '');
}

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

  const updateMutation = useMutation({
    mutationFn: (changes: Array<{ id: string; patch: Record<string, unknown> }>) =>
      Promise.all(
        changes.map(({ id, patch }) =>
          apiFetch(`/websites/${websiteId}/pages/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(patch),
          }),
        ),
      ),
    onError: (e) => feedback.error(`Could not update page: ${errorMessage(e)}`),
    onSettled: () => qc.invalidateQueries({ queryKey: ['website-pages', websiteId] }),
  });

  function move(index: number, dir: -1 | 1) {
    const next = [...(pagesQuery.data ?? [])];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    updateMutation.mutate(next.map((page, i) => ({ id: page.id, patch: { navOrder: i } })));
  }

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
          <Link href="/dashboard/website" className={buttonClass('primary', 'md')}>Go to website</Link>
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
              if (!slugTouched) setSlug(pageSlug(e.target.value));
            }}
            className="max-w-xs"
          />
          <Input
            placeholder="about"
            aria-label="Page address"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(pageSlug(e.target.value));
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
            {pagesQuery.data.map((page, index) => (
              <div
                key={page.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
              >
                <div>
                  <p className="font-medium text-slate-900">{page.title}</p>
                  <p className="text-sm text-slate-500">
                    {page.slug}
                    {page.isPublished === false ? ' · Hidden from website' : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Move ${page.title} up`}
                    disabled={index === 0 || updateMutation.isPending}
                    onClick={() => move(index, -1)}
                  >
                    ↑
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Move ${page.title} down`}
                    disabled={index === pagesQuery.data.length - 1 || updateMutation.isPending}
                    onClick={() => move(index, 1)}
                  >
                    ↓
                  </Button>
                  {page.isHome ? null : (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={updateMutation.isPending}
                      onClick={() =>
                        updateMutation.mutate([
                          { id: page.id, patch: { isPublished: page.isPublished === false } },
                        ])
                      }
                    >
                      {page.isPublished === false ? 'Show' : 'Hide'}
                    </Button>
                  )}
                  <Link href={`/dashboard/website/builder?page=${page.id}`} className={buttonClass('outline', 'sm')}>
                      Edit in builder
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
