'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { useUnsavedWarning } from '@/lib/use-unsaved-warning';
import { formatDate, slugify } from '@/lib/format';
import { renderMarkdown } from '@/lib/markdown';
import { listWebsitesClient } from '@/lib/site-api';
import { errorMessage, useFeedback } from '@/components/feedback';
import { ImageUploadField } from '@/components/image-upload';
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
  featuredImageUrl?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
};

type Form = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImageUrl: string;
  seoTitle: string;
  seoDescription: string;
};
const emptyForm: Form = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  featuredImageUrl: '',
  seoTitle: '',
  seoDescription: '',
};

export default function BlogPage() {
  const qc = useQueryClient();
  const feedback = useFeedback();
  const [editing, setEditing] = useState<BlogPost | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);
  const [contentTab, setContentTab] = useState<'write' | 'preview'>('write');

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

  useUnsavedWarning(!!editing || JSON.stringify(form) !== JSON.stringify(emptyForm));

  function reset() {
    setEditing(null);
    setForm(emptyForm);
    setSlugTouched(false);
    setContentTab('write');
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const body = JSON.stringify({
        ...form,
        featuredImageUrl: form.featuredImageUrl || undefined,
        seoTitle: form.seoTitle || undefined,
        seoDescription: form.seoDescription || undefined,
      });
      if (editing) {
        return apiFetch(`/websites/${websiteId}/blog/posts/${editing.id}`, {
          method: 'PATCH',
          body,
        });
      }
      return apiFetch(`/websites/${websiteId}/blog/posts`, { method: 'POST', body });
    },
    onSuccess: () => {
      feedback.success(editing ? 'Post updated.' : 'Post saved as a draft.');
      reset();
      qc.invalidateQueries({ queryKey: ['blog', websiteId] });
    },
    onError: (e) => feedback.error(`Could not save post: ${errorMessage(e)}`),
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, publish }: { id: string; publish: boolean }) =>
      apiFetch(`/websites/${websiteId}/blog/posts/${id}/${publish ? 'publish' : 'unpublish'}`, {
        method: 'POST',
      }),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ['blog', websiteId] });
      feedback.success(v.publish ? 'Post published.' : 'Post unpublished. It is now a draft.');
    },
    onError: (e) => feedback.error(errorMessage(e, 'Could not change the post status.')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/websites/${websiteId}/blog/posts/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['blog', websiteId] });
      feedback.success('Post deleted.');
    },
    onError: (e) => feedback.error(`Could not delete post: ${errorMessage(e)}`),
  });

  async function remove(post: BlogPost) {
    const ok = await feedback.confirm({
      title: `Delete “${post.title}”?`,
      message: post.status === 'PUBLISHED'
        ? 'This post is live and will disappear from your website.'
        : 'This draft will be removed.',
    });
    if (ok) deleteMutation.mutate(post.id);
  }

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
                  slug: editing || slugTouched ? f.slug : slugify(title),
                }));
              }}
            />
          </div>
          <div>
            <Label className="mb-1 block">Page address</Label>
            <Input
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setForm((f) => ({ ...f, slug: slugify(e.target.value) }));
              }}
            />
            <p className="mt-1 text-xs text-slate-500">
              Made from the title. Changing it breaks links to an already published post.
            </p>
          </div>
          <div>
            <Label className="mb-1 block">Cover image</Label>
            <ImageUploadField
              label="cover image"
              previewClassName="h-24 w-40 rounded-lg object-cover"
              value={form.featuredImageUrl}
              onChange={(url) => setForm((f) => ({ ...f, featuredImageUrl: url }))}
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
            <div className="mb-1 flex items-center justify-between">
              <Label>Content (Markdown supported)</Label>
              <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5 text-xs">
                {(['write', 'preview'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setContentTab(t)}
                    className={`rounded-md px-2.5 py-1 capitalize ${
                      contentTab === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            {contentTab === 'write' ? (
              <Textarea
                rows={10}
                value={form.content}
                onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
              />
            ) : form.content.trim() ? (
              <div
                className="prose prose-sm max-w-none rounded-lg border border-slate-200 bg-white p-4 [&_a]:text-teal-700 [&_a]:underline [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:text-lg [&_h3]:font-semibold [&_h4]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_p]:my-2 [&_ul]:list-disc"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(form.content) }}
              />
            ) : (
              <p className="rounded-lg border border-dashed border-slate-200 p-4 text-sm text-slate-500">
                Nothing to preview yet.
              </p>
            )}
          </div>
          <details className="rounded-lg border border-slate-200 p-3">
            <summary className="cursor-pointer text-sm font-medium text-slate-700">
              Search engine listing (SEO)
            </summary>
            <div className="mt-3 space-y-3">
              <div>
                <Label className="mb-1 block">SEO title</Label>
                <Input
                  maxLength={70}
                  placeholder={form.title}
                  value={form.seoTitle}
                  onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))}
                />
                <p className="mt-1 text-xs text-slate-500">{form.seoTitle.length}/70 · leave blank to use the post title</p>
              </div>
              <div>
                <Label className="mb-1 block">SEO description</Label>
                <Textarea
                  rows={2}
                  maxLength={160}
                  placeholder={form.excerpt}
                  value={form.seoDescription}
                  onChange={(e) => setForm((f) => ({ ...f, seoDescription: e.target.value }))}
                />
                <p className="mt-1 text-xs text-slate-500">{form.seoDescription.length}/160</p>
              </div>
            </div>
          </details>
          <div className="flex gap-2">
            <Button
              disabled={!form.title || !form.slug || !form.content || saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              {saveMutation.isPending ? 'Saving…' : editing ? 'Update post' : 'Create post'}
            </Button>
            {editing ? (
              <Button variant="outline" onClick={reset}>
                Cancel
              </Button>
            ) : null}
          </div>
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
          {postsQuery.data.map((post) => {
            const live = post.status === 'PUBLISHED';
            return (
              <Card key={post.id}>
                <CardContent className="flex flex-wrap items-start justify-between gap-3 py-5">
                  <div>
                    <h3 className="font-semibold text-slate-900">{post.title}</h3>
                    <p className="text-sm text-slate-500">
                      /{post.slug} ·{' '}
                      <span className={live ? 'text-teal-700' : ''}>{live ? 'Published' : 'Draft'}</span>
                      {live && post.publishedAt ? ` · ${formatDate(post.publishedAt)}` : ''}
                    </p>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-600">{post.excerpt}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditing(post);
                        setSlugTouched(true);
                        setContentTab('write');
                        setForm({
                          title: post.title,
                          slug: post.slug,
                          excerpt: post.excerpt || '',
                          content: post.content || '',
                          featuredImageUrl: post.featuredImageUrl || '',
                          seoTitle: post.seoTitle || '',
                          seoDescription: post.seoDescription || '',
                        });
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant={live ? 'outline' : 'primary'}
                      disabled={publishMutation.isPending}
                      onClick={async () => {
                        // Placeholder posts tend to reach the public site by accident.
                        if (
                          !live &&
                          /\b(test|demo|sample|asdf)\b|টেস্ট|পরীক্ষা/i.test(post.title) &&
                          !(await feedback.confirm({
                            title: 'This looks like a test post',
                            message: `"${post.title}" will be visible to patients. Publish anyway?`,
                            confirmLabel: 'Publish',
                            danger: false,
                          }))
                        ) {
                          return;
                        }
                        publishMutation.mutate({ id: post.id, publish: !live });
                      }}
                    >
                      {live ? 'Unpublish' : 'Publish'}
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => remove(post)}>
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
