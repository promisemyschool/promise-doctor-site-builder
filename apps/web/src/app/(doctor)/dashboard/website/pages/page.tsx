'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { listWebsitesClient, mapWebsitePages } from '@/lib/site-api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/empty-state';

export default function WebsitePagesPage() {
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');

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
      qc.invalidateQueries({ queryKey: ['website-pages', websiteId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (pageId: string) =>
      apiFetch(`/websites/${websiteId}/pages/${pageId}`, { method: 'DELETE' }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['website-pages', websiteId] }),
  });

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
          Manage navigation pages for your public site.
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
            onChange={(e) => setTitle(e.target.value)}
            className="max-w-xs"
          />
          <Input
            placeholder="about"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="max-w-xs"
          />
          <Button
            disabled={!title || !slug || createMutation.isPending}
            onClick={() => createMutation.mutate()}
          >
            Add page
          </Button>
          {createMutation.isError ? (
            <p className="w-full text-sm text-red-600">
              {(createMutation.error as Error).message}
            </p>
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
                  {page.isHome ? (
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs text-teal-800">
                      Home
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => deleteMutation.mutate(page.id)}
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
