import type { SectionConfig } from './types';

/** Slug from a `/blog/...` path, decoded so Bangla slugs match what was saved. */
export function pathSlug(path: string): string {
  const raw = path.replace(/^\/(blog|guides)\//, '').replace(/\/$/, '');
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/** A post described only inside the "blog-posts" section (template sample content). */
export function findSectionPost(sections: SectionConfig[], path: string) {
  const items = sections.find((s) => s.type === 'blog-posts')?.data.items;
  if (!Array.isArray(items)) return undefined;
  const slug = pathSlug(path);
  const item = (
    items as Array<{
      slug?: string;
      title?: string;
      excerpt?: string;
      content?: string;
      publishedAt?: string;
    }>
  ).find((i) => i.slug === slug);
  const content = item?.content || item?.excerpt;
  if (!item?.title || !content) return undefined;
  return {
    title: item.title,
    content,
    excerpt: item.content ? item.excerpt : undefined,
    publishedAt: item.publishedAt || null,
  };
}
