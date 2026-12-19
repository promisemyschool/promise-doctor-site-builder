'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { listWebsitesClient } from '@/lib/site-api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/empty-state';

type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  content?: string;
  status?: string;
  publishedAt?: string | null;
};

export default function BlogPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<BlogPost | null>(null);
  const [form, setForm] = useState({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
  });

  const websitesQuery = useQuery({
    queryKey: ['websites'],
    queryFn: listWebsitesClient,
  });
  const websiteId = websitesQuery.data?.[0]?.id;

  const postsQuery = useQuery({
    queryKey: ['blog', websiteId],
    enabled: !!websiteId,
    queryFn: () => apiFetch<BlogPost[]>(`/websites/${websiteId}/blog/posts`),
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editing) {
        return apiFetch(`/websites/${websiteId}/blog/posts/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(form),
        });
      }
      return apiFetch(`/websites/${websiteId}/blog/posts`, {
        method: 'POST',
        body: JSON.stringify(form),
      });
    },
    onSuccess: () => {
      setEditing(null);
      setForm({ title: '', slug: '', excerpt: '', content: '' });
      qc.invalidateQueries({ queryKey: ['blog', websiteId] });
    },
  });

  const publishMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/websites/${websiteId}/blog/posts/${id}/publish`, {
        method: 'POST',
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['blog', websiteId] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/websites/${websiteId}/blog/posts/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['blog', websiteId] }),
  });

  if (websitesQuery.isLoading) return <LoadingBlock />;
  if (!websiteId) {
    return (
      <EmptyState
        title="Create a website first"
        description="Blog posts are attached to your website."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Blog
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Write health notes and publish them to your public site.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{editing ? 'Edit post' : 'New post'}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label className="mb-1 block">Title</Label>
            <Input
              value={form.title}
              onChange={(e) => {
                const title = e.target.value;
                setForm((f) => ({
                  ...f,
                  title,
                  slug:
                    editing?.slug ||
                    title
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/(^-|-$)/g, ''),
                }));
              }}
            />
          </div>
          <div>
            <Label className="mb-1 block">Slug</Label>
            <Input
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
            />
          </div>
          <div>
            <Label className="mb-1 block">Excerpt</Label>
            <Textarea
              rows={2}
              value={form.excerpt}
              onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))}
            />
          </div>
          <div>
            <Label className="mb-1 block">Content (markdown OK)</Label>
            <Textarea
              rows={10}
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
            />
          </div>
          <div className="flex gap-2">
            <Button
              disabled={!form.title || !form.slug || !form.content || saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              {editing ? 'Update post' : 'Create post'}
            </Button>
            {editing ? (
              <Button
                variant="outline"
                onClick={() => {
                  setEditing(null);
                  setForm({ title: '', slug: '', excerpt: '', content: '' });
                }}
              >
                Cancel
              </Button>
            ) : null}
          </div>
          {saveMutation.isError ? (
            <p className="text-sm text-red-600">
              {(saveMutation.error as Error).message}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {postsQuery.isLoading ? (
        <LoadingBlock />
      ) : postsQuery.isError ? (
        <ErrorState message="Could not load blog posts." />
      ) : !postsQuery.data?.length ? (
        <EmptyState title="No posts yet" description="Publish your first health note." />
      ) : (
        <div className="space-y-3">
          {postsQuery.data.map((post) => (
            <Card key={post.id}>
              <CardContent className="flex flex-wrap items-start justify-between gap-3 py-5">
                <div>
                  <h3 className="font-semibold text-slate-900">{post.title}</h3>
                  <p className="text-sm text-slate-500">
                    /{post.slug} · {post.status || 'DRAFT'}
                  </p>
                  <p className="mt-1 text-sm text-slate-600 line-clamp-2">
                    {post.excerpt}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditing(post);
                      setForm({
                        title: post.title,
                        slug: post.slug,
                        excerpt: post.excerpt || '',
                        content: post.content || '',
                      });
                    }}
                  >
                    Edit
                  </Button>
                  {post.status !== 'PUBLISHED' ? (
                    <Button
                      size="sm"
                      onClick={() => publishMutation.mutate(post.id)}
                    >
                      Publish
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => deleteMutation.mutate(post.id)}
                  >
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
