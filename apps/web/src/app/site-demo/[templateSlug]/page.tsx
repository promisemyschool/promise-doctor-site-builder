import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  SiteRenderer,
  buildDemoSiteModel,
  getTemplate,
  normalizeLocale,
  mazharReferenceTemplate,
  templates,
} from '@doctorsite/template-engine';

type Props = {
  params: Promise<{ templateSlug: string }>;
  searchParams: Promise<{ path?: string; lang?: string; thumb?: string }>;
};

export function generateStaticParams() {
  return [...templates, mazharReferenceTemplate].map((t) => ({ templateSlug: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { templateSlug } = await params;
  const template = getTemplate(templateSlug);
  return {
    title: template ? `Demo · ${template.name}` : 'Template demo',
    robots: { index: false, follow: false },
  };
}

export default async function SiteDemoPage({ params, searchParams }: Props) {
  const { templateSlug } = await params;
  const { path, lang, thumb } = await searchParams;
  const thumbnail = thumb === '1';
  const template = getTemplate(templateSlug);
  if (!template) notFound();

  const locale = normalizeLocale(lang);
  const currentPath = path || '/';
  const demo = buildDemoSiteModel(templateSlug);
  const blog = demo.sections.find((section) => section.type === 'blog-posts');
  const posts = Array.isArray(blog?.data.items)
    ? (blog?.data.items as Array<{
        title?: string;
        excerpt?: string;
        slug?: string;
        publishedAt?: string;
      }>)
    : [];
  const requestedSlug = currentPath.startsWith('/blog/')
    ? currentPath.replace(/^\/blog\//, '').replace(/\/$/, '')
    : '';
  const post = posts.find((item) => item.slug === requestedSlug);
  const guides = demo.sections.find((section) => section.type === 'patient-guides');
  const guideItems = Array.isArray(guides?.data.items)
    ? (guides?.data.items as Array<{
        title?: string;
        excerpt?: string;
        slug?: string;
        category?: string;
        content?: string;
      }>)
    : [];
  const requestedGuide = currentPath.startsWith('/guides/')
    ? currentPath.replace(/^\/guides\//, '').replace(/\/$/, '')
    : '';
  const guide = guideItems.find((item) => item.slug === requestedGuide);
  const model = {
    ...demo,
    currentPath,
    locale,
    demoSlug: templateSlug,
    blogPost: post
      ? {
          title: post.title || 'Health note',
          excerpt: post.excerpt,
          content:
            'This note explains common warning signs, when to seek care, and what to bring to a consultation. It is educational and not a diagnosis.',
          publishedAt: post.publishedAt,
        }
      : undefined,
    guidePost: guide
      ? {
          title: guide.title || 'Patient guide',
          excerpt: guide.excerpt,
          category: guide.category,
          content: guide.content || guide.excerpt || '',
        }
      : undefined,
  };

  return (
    <div>
      {thumbnail ? (
        <style>{`
          .ds-preview-banner { display: none !important; }
          nextjs-portal,
          [data-nextjs-dev-overlay],
          #__next-build-watcher { display: none !important; }
        `}</style>
      ) : null}
      {thumbnail ? null : (
        <div
          style={{
            background: '#112f42',
            color: '#fff',
            padding: '0.55rem 1rem',
            fontSize: '0.85rem',
            display: 'flex',
            gap: '1rem',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
          }}
        >
          <span>
            Template demo: <strong>{template.name}</strong> ({template.slug})
          </span>
          <Link href="/" style={{ color: '#99f6e4' }}>
            Back to templates
          </Link>
        </div>
      )}
      <SiteRenderer model={model} />
    </div>
  );
}
