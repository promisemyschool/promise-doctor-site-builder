'use client';

import { useUndo } from '@/lib/use-undo';
import { useUnsavedWarning } from '@/lib/use-unsaved-warning';
import { useEffect, useMemo, useState, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  SiteRenderer,
  bodyFontOptions,
  ensureTemplateSections,
  getTemplate,
  headingFontOptions,
  layoutStyleFromTheme,
  mergeTheme,
  normalizeLocale,
  normalizeTheme,
  resolveReveal,
  isGoogleMapsKey,
  MAPS_KEY_PROBLEM,
  isLocalizedText,
  setLocalized,
  type SectionConfig,
  type SiteRenderModel,
  type ThemeConfig,
  SPECIALITY_LAYOUT_OPTIONS,
} from '@doctorsite/template-engine';
import { apiFetch } from '@/lib/api';
import { errorMessage, useFeedback } from '@/components/feedback';
import {
  listTemplatesClient,
  listWebsitesClient,
  mapWebsiteSections,
  type WebsiteDetail,
} from '@/lib/site-api';
import { Button, buttonClass } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/empty-state';
import { SectionEditor } from '@/components/builder/section-editor';
import { MapsSettingsFields } from '@/components/maps-settings';

type Viewport = 'desktop' | 'tablet' | 'mobile';

type BuilderPage = {
  id: string;
  title: string;
  slug: string;
  path: string;
  isHome: boolean;
  isPublished: boolean;
  showInNav: boolean;
  navOrder: number;
  seoTitle: string;
  seoDescription: string;
  ogImage: string;
  featuredImageUrl: string;
  heading: string;
  content: string;
};

type SiteSettings = {
  phone: string;
  email: string;
  whatsappNumber: string;
  whatsappEnabled: boolean;
  mapsEnabled: boolean;
  mapsApiKey: string;
  hasMapsApiKey: boolean;
  defaultMapsKeyConfigured: boolean;
  logoUrl: string;
  faviconUrl: string;
};

type BuilderChamber = {
  id: string;
  name: string;
  address?: string;
  city?: string;
  mapsUrl?: string | null;
  phone?: string;
};

const RESERVED_SLUGS = new Set([
  'home',
  'about',
  'services',
  'contact',
  'blog',
  'preview',
  'dashboard',
]);

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition ${
        checked ? 'bg-teal-700' : 'bg-slate-300'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition ${
          checked ? 'translate-x-4' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

function sanitizeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/^\//, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function isCustomPage(page: BuilderPage | null) {
  if (!page || page.isHome || page.path === '/') return false;
  const slug = page.path.replace(/^\//, '');
  return !['about', 'services', 'contact', 'blog'].includes(slug) && !slug.startsWith('blog/');
}

type MediaItem = { id: string; url: string; alt?: string | null };

const widths: Record<Viewport, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '390px',
};

function asPage(raw: Record<string, unknown>, index: number): BuilderPage {
  const slug = String(raw.slug || '/');
  const path = String(
    raw.path || (slug === 'home' || slug === '/' ? '/' : `/${slug.replace(/^\//, '')}`),
  );
  return {
    id: String(raw.id || `page-${index}`),
    title: String(raw.title || 'Page'),
    slug,
    path,
    isHome: Boolean(raw.isHome) || path === '/',
    isPublished: raw.isPublished !== false,
    showInNav: raw.showInNav !== false,
    navOrder: Number(raw.navOrder ?? index),
    seoTitle: String(raw.seoTitle || ''),
    seoDescription: String(raw.seoDescription || ''),
    ogImage: String(raw.ogImage || ''),
    featuredImageUrl: String(raw.featuredImageUrl || ''),
    heading: String(raw.heading || ''),
    content: String(raw.content || ''),
  };
}

function sectionsForPage(sections: SectionConfig[], page: BuilderPage | null) {
  const enabled = [...sections].sort((a, b) => a.order - b.order);
  if (!page || page.isHome || page.path === '/') return enabled;
  const slug = page.path.replace(/^\//, '');
  if (slug === 'services') {
    return enabled.filter((s) =>
      ['services', 'gallery', 'appointment-booking', 'cta'].includes(s.type),
    );
  }
  if (slug === 'about') {
    return enabled.filter((s) =>
      [
        'doctor-profile',
        'qualifications',
        'experience',
        'specialties',
        'hospital-affiliations',
      ].includes(s.type),
    );
  }
  if (slug === 'contact') {
    return enabled.filter((s) =>
      ['contact', 'chambers', 'appointment-booking', 'cta'].includes(s.type),
    );
  }
  if (slug === 'blog' || slug.startsWith('blog/')) {
    return enabled.filter((s) => s.type === 'blog-posts');
  }
  if (slug === 'education') {
    return enabled.filter((s) =>
      ['qualifications', 'experience', 'videos', 'patient-guides'].includes(s.type),
    );
  }
  return enabled;
}

export default function WebsiteBuilderPage() {
  const qc = useQueryClient();
  const feedback = useFeedback();
  const searchParams = useSearchParams();
  const requestedPageId = searchParams.get('page');
  const previewLocale = normalizeLocale(searchParams.get('lang'));
  const [sections, setSections] = useState<SectionConfig[]>([]);
  const [pages, setPages] = useState<BuilderPage[]>([]);
  const [theme, setTheme] = useState<Partial<ThemeConfig>>({});
  const [settings, setSettings] = useState<SiteSettings>({
    phone: '',
    email: '',
    whatsappNumber: '',
    whatsappEnabled: false,
    mapsEnabled: true,
    mapsApiKey: '',
    hasMapsApiKey: false,
    defaultMapsKeyConfigured: false,
    logoUrl: '',
    faviconUrl: '',
  });
  const [chambers, setChambers] = useState<BuilderChamber[]>([]);
  const [dragId, setDragId] = useState<string | null>(null);
  const [pageError, setPageError] = useState('');
  const [siteName, setSiteName] = useState('');
  const [chromeLang, setChromeLang] = useState<'en' | 'bn'>('en');
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewport, setViewport] = useState<Viewport>('desktop');
  const [dirty, setDirty] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');

  const websitesQuery = useQuery({
    queryKey: ['websites'],
    queryFn: listWebsitesClient,
  });
  const websiteId = websitesQuery.data?.[0]?.id;

  const templatesQuery = useQuery({
    queryKey: ['templates'],
    queryFn: listTemplatesClient,
  });

  const detailQuery = useQuery({
    queryKey: ['website', websiteId],
    enabled: !!websiteId,
    queryFn: async () => {
      const website = await apiFetch<
        WebsiteDetail & {
          settings?: {
            phone?: string | null;
            email?: string | null;
            whatsappNumber?: string | null;
            whatsappEnabled?: boolean;
            mapsEnabled?: boolean;
            mapsApiKey?: string;
            hasMapsApiKey?: boolean;
            defaultMapsKeyConfigured?: boolean;
            logoUrl?: string | null;
            faviconUrl?: string | null;
          } | null;
          pages?: Record<string, unknown>[];
        }
      >(`/websites/${websiteId}`);
      // Independent requests: run together instead of one after another.
      const [secRes, pgRes, mediaRes, chamberRes] = await Promise.allSettled([
        apiFetch<unknown[]>(`/websites/${websiteId}/sections`),
        apiFetch<Record<string, unknown>[]>(`/websites/${websiteId}/pages`),
        apiFetch<MediaItem[]>(`/websites/${websiteId}/media`),
        apiFetch<BuilderChamber[]>('/chambers'),
      ]);
      const loadWarnings: string[] = [];
      const reason = (r: PromiseRejectedResult) =>
        r.reason instanceof Error ? r.reason.message : 'request failed';

      let sectionList = mapWebsiteSections(website.sections);
      if (secRes.status === 'fulfilled') {
        sectionList = mapWebsiteSections(secRes.value);
      } else {
        loadWarnings.push(`Sections could not be refreshed (${reason(secRes)}); showing the last saved copy.`);
      }
      if (!sectionList.length && website.templateId) {
        sectionList = getTemplate(website.templateId)?.defaultSections || [];
      }
      sectionList = ensureTemplateSections(
        sectionList,
        website.template?.slug || website.templateId,
      );
      let pageList = Array.isArray(website.pages)
        ? website.pages.map((page, index) =>
            asPage(page as Record<string, unknown>, index),
          )
        : [];
      if (pgRes.status === 'fulfilled') {
        pageList = pgRes.value.map((page, index) =>
          asPage(page as Record<string, unknown>, index),
        );
      } else {
        loadWarnings.push(`Pages could not be refreshed (${reason(pgRes)}).`);
      }
      let media: MediaItem[] = [];
      if (mediaRes.status === 'fulfilled') media = mediaRes.value;
      else loadWarnings.push(`Your image library could not be loaded (${reason(mediaRes)}).`);
      let chamberList: BuilderChamber[] = [];
      if (chamberRes.status === 'fulfilled') chamberList = chamberRes.value;
      else loadWarnings.push(`Your chambers could not be loaded (${reason(chamberRes)}); the booking bar may be empty.`);
      return {
        website,
        sections: sectionList,
        pages: pageList,
        media,
        chambers: chamberList,
        loadWarnings,
      };
    },
  });

  useEffect(() => {
    if (!detailQuery.data) return;
    const nextSections = [...detailQuery.data.sections].sort(
      (a, b) => a.order - b.order,
    );
    const nextPages = [...detailQuery.data.pages].sort(
      (a, b) => a.navOrder - b.navOrder,
    );
    setSections(nextSections);
    setPages(nextPages);
    setTheme(normalizeTheme(detailQuery.data.website.theme));
    setSiteName(detailQuery.data.website.name || '');
    setSettings({
      phone: detailQuery.data.website.settings?.phone || '',
      email: detailQuery.data.website.settings?.email || '',
      whatsappNumber: detailQuery.data.website.settings?.whatsappNumber || '',
      whatsappEnabled: Boolean(detailQuery.data.website.settings?.whatsappEnabled),
      mapsEnabled: detailQuery.data.website.settings?.mapsEnabled !== false,
      mapsApiKey: '',
      hasMapsApiKey: Boolean(detailQuery.data.website.settings?.hasMapsApiKey),
      defaultMapsKeyConfigured: Boolean(
        detailQuery.data.website.settings?.defaultMapsKeyConfigured,
      ),
      logoUrl: detailQuery.data.website.settings?.logoUrl || '',
      faviconUrl: detailQuery.data.website.settings?.faviconUrl || '',
    });
    setChambers(detailQuery.data.chambers || []);
    setSelectedPageId(
      nextPages.find((p) => p.id === requestedPageId)?.id ||
        nextPages[0]?.id ||
        null,
    );
    setSelectedId(nextSections[0]?.id || null);
    setDirty(false);
  }, [detailQuery.data, requestedPageId]);

  const selectedPage = pages.find((page) => page.id === selectedPageId) || pages[0] || null;
  const customPage = isCustomPage(selectedPage);
  const visibleSections = customPage ? [] : sectionsForPage(sections, selectedPage);
  const selected = customPage
    ? null
    : sections.find((s) => s.id === selectedId) || null;

  const previewModel: SiteRenderModel | null = useMemo(() => {
    if (!detailQuery.data) return null;
    const website = detailQuery.data.website;
    const template =
      getTemplate(website.template?.slug || '') ||
      (website.templateId ? getTemplate(website.templateId) : undefined);
    const renderPages = pages.length
      ? pages.map((page) => ({
          id: page.id,
          slug: page.path,
          title: page.title,
          isHome: page.isHome,
          seoTitle: page.seoTitle,
          seoDescription: page.seoDescription,
          featuredImageUrl: page.featuredImageUrl,
          heading: page.heading,
          content: page.content,
        }))
      : template?.defaultPages || [
          { id: 'home', slug: '/', title: 'Home', isHome: true },
        ];
    return {
      websiteId: website.id,
      name: siteName || website.name,
      subdomain: website.subdomain,
      doctorName: website.doctor?.fullName || website.name,
      professionalTitle: website.doctor?.professionalTitle,
      specialtyName: website.doctor?.specialtyName || website.specialty,
      logoUrl: settings.logoUrl || website.doctor?.photoUrl || undefined,
      faviconUrl: settings.faviconUrl || undefined,
      theme: mergeTheme({
        ...(template?.theme || {}),
        ...normalizeTheme(theme),
      }),
      layoutStyle: layoutStyleFromTheme(
        theme,
        website.layoutStyle || template?.layoutStyle,
      ),
      sections: sections.map((section) => {
        if (section.type !== 'chambers' || !chambers.length) return section;
        return {
          ...section,
          data: {
            ...section.data,
            items: chambers.map((chamber) => ({
              name: chamber.name,
              address: [chamber.address, chamber.city].filter(Boolean).join(', '),
              phone: chamber.phone || '',
              schedule: '',
              mapsUrl:
                chamber.mapsUrl ||
                [chamber.address, chamber.city].filter(Boolean).join(', '),
            })),
          },
        };
      }),
      pages: renderPages,
      nav: pages
        .filter((page) => page.showInNav)
        .map((p) => ({
          label: p.title,
          href: p.path === '/' ? '/' : p.path,
        })),
      currentPath: selectedPage?.path || '/',
      locale: previewLocale,
      basePath: '/dashboard/website/builder',
      contactPhone: settings.phone || null,
      whatsappEnabled: settings.whatsappEnabled,
      whatsappNumber: settings.whatsappNumber || null,
      mapsEnabled: settings.mapsEnabled,
      mapsApiKey:
        settings.mapsApiKey ||
        detailQuery.data.website.settings?.mapsApiKey ||
        null,
      chambers: chambers.map((chamber) => ({
        id: chamber.id,
        name: chamber.name,
      })),
      isPreview: true,
    };
  }, [
    detailQuery.data,
    sections,
    theme,
    pages,
    selectedPage,
    siteName,
    settings.phone,
    settings.whatsappEnabled,
    settings.whatsappNumber,
    settings.mapsEnabled,
    settings.mapsApiKey,
    settings.logoUrl,
    settings.faviconUrl,
    chambers,
    previewLocale,
  ]);

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      if (!websiteId) throw new Error('No website');
      const body = new FormData();
      body.append('file', file);
      return apiFetch<{ url: string }>(`/websites/${websiteId}/media`, {
        method: 'POST',
        body,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['website', websiteId] });
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!websiteId) throw new Error('No website');
      // Check first, so a bad key does not leave the draft half saved.
      if (settings.mapsApiKey.trim() && !isGoogleMapsKey(settings.mapsApiKey)) {
        throw new Error(MAPS_KEY_PROBLEM);
      }
      await apiFetch(`/websites/${websiteId}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: siteName }),
      });
      await apiFetch(`/websites/${websiteId}/sections`, {
        method: 'PATCH',
        body: JSON.stringify({
          sections: sections.map((s) => ({
            ...(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
              s.id,
            )
              ? { id: s.id }
              : {}),
            type: s.type,
            enabled: s.enabled,
            sortOrder: s.order,
            data: s.data,
          })),
        }),
      });
      await apiFetch(`/websites/${websiteId}/theme`, {
        method: 'PATCH',
        body: JSON.stringify({
          theme: {
            ...theme,
            layoutStyle: layoutStyleFromTheme(theme),
          },
        }),
      });
      await apiFetch(`/websites/${websiteId}/settings`, {
        method: 'PATCH',
        body: JSON.stringify({
          phone: settings.phone,
          email: settings.email,
          whatsappNumber: settings.whatsappNumber,
          whatsappEnabled: settings.whatsappEnabled,
          mapsEnabled: settings.mapsEnabled,
          logoUrl: settings.logoUrl,
          faviconUrl: settings.faviconUrl,
          ...(settings.mapsApiKey.trim()
            ? { mapsApiKey: settings.mapsApiKey.trim() }
            : {}),
        }),
      });
      for (const chamber of chambers) {
        await apiFetch(`/chambers/${chamber.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ mapsUrl: chamber.mapsUrl || '' }),
        });
      }
      for (const page of pages) {
        if (!/^[0-9a-f-]{36}$/i.test(page.id)) continue;
        await apiFetch(`/websites/${websiteId}/pages/${page.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: page.title,
            seoTitle: page.seoTitle,
            seoDescription: page.seoDescription,
            ogImage: page.ogImage,
            featuredImageUrl: page.featuredImageUrl,
            heading: page.heading,
            content: page.content,
            showInNav: page.showInNav,
            isPublished: page.isPublished,
            navOrder: page.navOrder,
          }),
        });
      }
    },
    onSuccess: () => {
      setDirty(false);
      qc.invalidateQueries({ queryKey: ['website', websiteId] });
      feedback.success('Draft saved.');
    },
    onError: (e) => feedback.error(`Could not save: ${errorMessage(e)}`),
  });

  const createPageMutation = useMutation({
    mutationFn: async () => {
      if (!websiteId) throw new Error('No website');
      const slug = sanitizeSlug(newPageSlug || newPageTitle);
      if (!slug) throw new Error('Enter a page title or slug');
      if (RESERVED_SLUGS.has(slug)) {
        throw new Error('That page slug is reserved');
      }
      return apiFetch<Record<string, unknown>>(`/websites/${websiteId}/pages`, {
        method: 'POST',
        body: JSON.stringify({
          title: newPageTitle.trim(),
          slug,
          path: `/${slug}`,
          heading: newPageTitle.trim(),
          content: '',
          navOrder: pages.length,
          showInNav: true,
          isPublished: true,
        }),
      });
    },
    onSuccess: (created) => {
      const page = asPage(created, pages.length);
      setPages((prev) => [...prev, page].sort((a, b) => a.navOrder - b.navOrder));
      setSelectedPageId(page.id);
      setSelectedId(null);
      setNewPageTitle('');
      setNewPageSlug('');
      setPageError('');
      feedback.success('Page added.');
    },
    onError: (error) => {
      setPageError(error instanceof Error ? error.message : 'Could not create page');
    },
  });

  const billingQuery = useQuery({
    queryKey: ['billing-subscription'],
    queryFn: () => apiFetch<{ canPublish: boolean }>('/billing/subscription'),
  });

  const publishMutation = useMutation({
    mutationFn: async () => {
      if (!websiteId) throw new Error('No website');
      if (dirty) await saveMutation.mutateAsync();
      return apiFetch(`/websites/${websiteId}/publish`, { method: 'POST' });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['websites'] });
      qc.invalidateQueries({ queryKey: ['website', websiteId] });
      feedback.success('Your site is published.');
    },
    onError: (e) => feedback.error(`Could not publish: ${errorMessage(e)}`),
  });

  const applyTemplateMutation = useMutation({
    mutationFn: async (templateId: string) => {
      if (!websiteId) throw new Error('No website');
      if (dirty) await saveMutation.mutateAsync();
      return apiFetch(`/websites/${websiteId}/template`, {
        method: 'POST',
        body: JSON.stringify({ templateId }),
      });
    },
    onSuccess: () => {
      setDirty(false);
      qc.invalidateQueries({ queryKey: ['website', websiteId] });
      qc.invalidateQueries({ queryKey: ['websites'] });
      feedback.success('Template applied.');
    },
    onError: (e) => feedback.error(`Could not apply template: ${errorMessage(e)}`),
  });

  // Warn before losing unsaved edits: tab close/refresh and in-app links.
  useUnsavedWarning(dirty);

  const restoreDraft = useCallback(
    (draft: { sections: SectionConfig[]; pages: BuilderPage[]; theme: Partial<ThemeConfig>; siteName: string }) => {
      setSections(draft.sections);
      setPages(draft.pages);
      setTheme(draft.theme);
      setSiteName(draft.siteName);
    },
    [],
  );
  const { undo, canUndo } = useUndo({ sections, pages, theme, siteName }, restoreDraft, dirty);

  function reorderVisibleSections(fromId: string, toId: string) {
    if (fromId === toId) return;
    setSections((prev) => {
      const sorted = [...prev].sort((a, b) => a.order - b.order);
      const visibleIds = new Set(visibleSections.map((section) => section.id));
      const visible = sorted.filter((section) => visibleIds.has(section.id));
      const from = visible.findIndex((section) => section.id === fromId);
      const to = visible.findIndex((section) => section.id === toId);
      if (from < 0 || to < 0) return prev;
      const nextVisible = [...visible];
      const [moved] = nextVisible.splice(from, 1);
      nextVisible.splice(to, 0, moved);
      let index = 0;
      return sorted
        .map((section) =>
          visibleIds.has(section.id) ? nextVisible[index++] : section,
        )
        .map((section, order) => ({ ...section, order }));
    });
    setDirty(true);
  }

  function toggleSection(id: string) {
    setSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
    );
    setDirty(true);
  }

  function updatePage(patch: Partial<BuilderPage>) {
    if (!selectedPage) return;
    setPages((prev) =>
      prev.map((page) =>
        page.id === selectedPage.id ? { ...page, ...patch } : page,
      ),
    );
    setDirty(true);
  }

  async function uploadImage(file: File) {
    const result = await uploadMutation.mutateAsync(file);
    return result.url;
  }

  if (websitesQuery.isLoading || detailQuery.isLoading) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-600">Loading your website…</p>
        <LoadingBlock rows={5} />
      </div>
    );
  }

  if (!websiteId) {
    return (
      <EmptyState
        title="No website yet"
        description="Create a website before opening the builder."
        action={
          <Link href="/dashboard/website" className={buttonClass('primary', 'md')}>Create website</Link>
        }
      />
    );
  }

  if (detailQuery.isError || !previewModel) {
    return (
      <ErrorState message="Could not load website draft for the builder." />
    );
  }

  return (
    <div className="-m-6 flex h-[calc(100vh-57px)] flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-lg text-slate-900">
            Website builder
          </h2>
          <p className="text-xs text-slate-500">
            {dirty ? 'Unsaved changes' : 'Pages, sections, images, and theme are editable here'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(['desktop', 'tablet', 'mobile'] as Viewport[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setViewport(v)}
              className={`rounded-lg px-3 py-1.5 text-sm capitalize ${
                viewport === v
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {v}
            </button>
          ))}
          <Link href={`/preview/${websiteId}`} target="_blank" className={buttonClass('outline', 'sm')}>
              Open preview
            </Link>
          <Button variant="outline" size="sm" disabled={!canUndo} onClick={undo}>
            Undo
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={saveMutation.isPending || !dirty}
            onClick={() => saveMutation.mutate()}
          >
            {saveMutation.isPending ? 'Saving…' : 'Save draft'}
          </Button>
          {billingQuery.data?.canPublish ? (
            <Button
              size="sm"
              disabled={publishMutation.isPending}
              onClick={() => publishMutation.mutate()}
            >
              {publishMutation.isPending ? 'Publishing…' : 'Publish'}
            </Button>
          ) : (
            <Link href="/dashboard/billing" className={buttonClass('primary', 'sm')}>Get maintenance to publish</Link>
          )}
        </div>
      </div>

      {detailQuery.data?.loadWarnings?.length ? (
        <div className="border-b border-amber-100 bg-amber-50 px-4 py-2 text-sm text-amber-800">
          {detailQuery.data.loadWarnings.map((w) => (
            <p key={w}>{w}</p>
          ))}
        </div>
      ) : null}

      {(saveMutation.isError ||
        publishMutation.isError ||
        applyTemplateMutation.isError ||
        uploadMutation.isError ||
        createPageMutation.isError) && (
        <div className="border-b border-red-100 bg-red-50 px-4 py-2 text-sm text-red-700">
          {(
            saveMutation.error ||
            publishMutation.error ||
            applyTemplateMutation.error ||
            uploadMutation.error ||
            createPageMutation.error
          )?.message || 'Request failed — API may be offline.'}
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2">
        {pages.map((page) => (
          <button
            key={page.id}
            type="button"
            onClick={() => {
              setSelectedPageId(page.id);
              const first = sectionsForPage(sections, page)[0];
              if (first) setSelectedId(first.id);
            }}
            className={`rounded-full px-3 py-1 text-sm ${
              selectedPage?.id === page.id
                ? 'bg-teal-700 text-white'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {page.title}
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[240px_1fr_340px]">
        <aside className="overflow-y-auto border-r border-slate-200 bg-white p-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            {selectedPage ? `${selectedPage.title} sections` : 'Sections'}
          </p>
          {customPage ? (
            <p className="text-sm text-slate-500">
              Custom pages use the heading and content on the right.
            </p>
          ) : (
            <ul className="space-y-1">
              {visibleSections.map((s) => (
                <li
                  key={s.id}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    const fromId = dragId || event.dataTransfer.getData('text/plain');
                    if (fromId) reorderVisibleSections(fromId, s.id);
                    setDragId(null);
                  }}
                  className={`rounded-lg border px-2 py-2 ${
                    selectedId === s.id
                      ? 'border-teal-300 bg-teal-50'
                      : 'border-slate-100'
                  } ${dragId === s.id ? 'opacity-60' : ''}`}
                >
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      draggable
                      aria-label={`Reorder ${s.type.replace(/-/g, ' ')}`}
                      className="cursor-grab text-slate-400 active:cursor-grabbing"
                      onDragStart={(event) => {
                        event.dataTransfer.setData('text/plain', s.id);
                        event.dataTransfer.effectAllowed = 'move';
                        setDragId(s.id);
                      }}
                      onDragEnd={() => setDragId(null)}
                    >
                      ⋮⋮
                    </button>
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left text-sm font-medium capitalize text-slate-800"
                      onClick={() => setSelectedId(s.id)}
                    >
                      {s.type.replace(/-/g, ' ')}
                    </button>
                    <ToggleSwitch
                      checked={s.enabled}
                      label={`${s.type} ${s.enabled ? 'on' : 'off'}`}
                      onChange={() => toggleSection(s.id)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <div className="overflow-auto bg-slate-100 p-4">
          <div
            className="mx-auto overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all [transform:translateZ(0)]"
            style={{ width: widths[viewport], maxWidth: '100%' }}
          >
            <SiteRenderer model={previewModel} />
          </div>
        </div>

        <aside className="overflow-y-auto border-l border-slate-200 bg-white p-3">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            {selected ? selected.type.replace(/-/g, ' ') : 'Page'}
          </p>

          <div className="mb-5 space-y-3 border-b border-slate-100 pb-4">
            <p className="text-sm font-medium text-slate-800">Site</p>
            <div>
              <Label className="mb-1 block text-xs">Website name</Label>
              <Input
                value={siteName}
                onChange={(e) => {
                  setSiteName(e.target.value);
                  setDirty(true);
                }}
              />
            </div>
            <div>
              <Label className="mb-1 block text-xs">Logo</Label>
              {settings.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={settings.logoUrl} alt="" className="mb-2 h-12 w-12 rounded-lg object-cover" />
              ) : null}
              <Input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                disabled={uploadMutation.isPending}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.currentTarget.value = '';
                  if (!file) return;
                  void uploadMutation.mutateAsync(file).then((uploaded) => {
                    setSettings((current) => ({ ...current, logoUrl: uploaded.url }));
                    setDirty(true);
                  });
                }}
              />
            </div>
            <div>
              <Label className="mb-1 block text-xs">Favicon</Label>
              {settings.faviconUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={settings.faviconUrl} alt="" className="mb-2 h-8 w-8 rounded object-cover" />
              ) : null}
              <Input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/x-icon,.ico"
                disabled={uploadMutation.isPending}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.currentTarget.value = '';
                  if (!file) return;
                  void uploadMutation.mutateAsync(file).then((uploaded) => {
                    setSettings((current) => ({ ...current, faviconUrl: uploaded.url }));
                    setDirty(true);
                  });
                }}
              />
            </div>
            <div>
              <Label className="mb-1 block text-xs">Phone</Label>
              <Input
                value={settings.phone}
                onChange={(e) => {
                  setSettings((current) => ({ ...current, phone: e.target.value }));
                  setDirty(true);
                }}
              />
            </div>
            <div>
              <Label className="mb-1 block text-xs">Email</Label>
              <Input
                value={settings.email}
                onChange={(e) => {
                  setSettings((current) => ({ ...current, email: e.target.value }));
                  setDirty(true);
                }}
              />
            </div>
            <div>
              <Label className="mb-1 block text-xs">WhatsApp number</Label>
              <Input
                value={settings.whatsappNumber}
                onChange={(e) => {
                  setSettings((current) => ({
                    ...current,
                    whatsappNumber: e.target.value,
                  }));
                  setDirty(true);
                }}
              />
            </div>
            <MapsSettingsFields
              mapsEnabled={settings.mapsEnabled}
              mapsApiKey={settings.mapsApiKey}
              hasMapsApiKey={settings.hasMapsApiKey}
              defaultMapsKeyConfigured={settings.defaultMapsKeyConfigured}
              onEnabledChange={(mapsEnabled) => {
                setSettings((current) => ({ ...current, mapsEnabled }));
                setDirty(true);
              }}
              onKeyChange={(mapsApiKey) => {
                setSettings((current) => ({ ...current, mapsApiKey }));
                setDirty(true);
              }}
            />
            {chambers.length ? (
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-800">
                  Chamber locations
                </p>
                {chambers.map((chamber) => (
                  <div key={chamber.id}>
                    <Label className="mb-1 block text-xs">{chamber.name}</Label>
                    <Input
                      value={chamber.mapsUrl || ''}
                      placeholder="Google Maps link or place"
                      onChange={(e) => {
                        const mapsUrl = e.target.value;
                        setChambers((current) =>
                          current.map((item) =>
                            item.id === chamber.id ? { ...item, mapsUrl } : item,
                          ),
                        );
                        setDirty(true);
                      }}
                    />
                  </div>
                ))}
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-2">
              <Label className="text-xs">WhatsApp button</Label>
              <ToggleSwitch
                checked={settings.whatsappEnabled}
                label="WhatsApp button"
                onChange={() => {
                  setSettings((current) => ({
                    ...current,
                    whatsappEnabled: !current.whatsappEnabled,
                  }));
                  setDirty(true);
                }}
              />
            </div>

            {selectedPage ? (
              <>
                <p className="pt-2 text-sm font-medium text-slate-800">
                  {selectedPage.title} page
                </p>
                <div>
                  <Label className="mb-1 block text-xs">Page title</Label>
                  <Input
                    value={selectedPage.title}
                    onChange={(e) => updatePage({ title: e.target.value })}
                  />
                </div>
                {customPage ? (
                  <>
                    <div>
                      <Label className="mb-1 block text-xs">Heading</Label>
                      <Input
                        value={selectedPage.heading}
                        onChange={(e) => updatePage({ heading: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label className="mb-1 block text-xs">Content</Label>
                      <Textarea
                        rows={6}
                        value={selectedPage.content}
                        onChange={(e) => updatePage({ content: e.target.value })}
                      />
                    </div>
                  </>
                ) : null}
                <div>
                  <Label className="mb-1 block text-xs">SEO title</Label>
                  <Input
                    value={selectedPage.seoTitle}
                    onChange={(e) => updatePage({ seoTitle: e.target.value })}
                  />
                </div>
                <div>
                  <Label className="mb-1 block text-xs">SEO description</Label>
                  <Textarea
                    rows={3}
                    value={selectedPage.seoDescription}
                    onChange={(e) =>
                      updatePage({ seoDescription: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label className="mb-1 block text-xs">Featured image</Label>
                  {selectedPage.featuredImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedPage.featuredImageUrl}
                      alt=""
                      className="mb-2 h-20 w-full rounded-lg object-cover"
                    />
                  ) : (
                    <p className="mb-2 text-xs text-slate-500">
                      Uses the selected template image until you upload one.
                    </p>
                  )}
                  <Input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    disabled={uploadMutation.isPending}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      void uploadImage(file).then((url) =>
                        updatePage({ featuredImageUrl: url, ogImage: url }),
                      );
                      e.currentTarget.value = '';
                    }}
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={selectedPage.showInNav}
                    onChange={(e) => updatePage({ showInNav: e.target.checked })}
                  />
                  Show in navigation
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={selectedPage.isPublished}
                    onChange={(e) =>
                      updatePage({ isPublished: e.target.checked })
                    }
                  />
                  Page published
                </label>
              </>
            ) : null}

            <div className="space-y-2 rounded-lg bg-slate-50 p-2">
              <p className="text-xs font-medium text-slate-700">Add page</p>
              <Input
                placeholder="Page title"
                value={newPageTitle}
                onChange={(e) => setNewPageTitle(e.target.value)}
              />
              <Input
                placeholder="slug"
                value={newPageSlug}
                onChange={(e) => setNewPageSlug(e.target.value)}
              />
              {pageError ? (
                <p className="text-xs text-red-600">{pageError}</p>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={createPageMutation.isPending || !newPageTitle.trim()}
                onClick={() => createPageMutation.mutate()}
              >
                Create page
              </Button>
            </div>

            <p className="pt-2 text-sm font-medium text-slate-800">Template</p>
            <select
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
              value={
                templatesQuery.data?.find(
                  (item) =>
                    item.id === detailQuery.data?.website.templateId ||
                    item.slug === detailQuery.data?.website.template?.slug,
                )?.id || ''
              }
              disabled={applyTemplateMutation.isPending}
              onChange={(e) => {
                const nextId = e.target.value;
                if (!nextId || !/^[0-9a-f-]{36}$/i.test(nextId)) return;
                applyTemplateMutation.mutate(nextId);
              }}
            >
              <option value="">Choose a template</option>
              {(templatesQuery.data || []).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.specialty} · {item.layoutStyle}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500">
              Template images stay in place until you upload replacements for
              this site.
            </p>
            <div>
              <Label className="mb-1 block text-xs">First load animation</Label>
              <select
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                value={theme.loadAnimation || previewModel.theme.loadAnimation || 'none'}
                onChange={(e) => {
                  setTheme((current) => ({
                    ...current,
                    loadAnimation: e.target.value as ThemeConfig['loadAnimation'],
                  }));
                  setDirty(true);
                }}
              >
                <option value="none">None</option>
                <option value="fade">Fade in</option>
                <option value="rise">Rise up</option>
                <option value="scale">Scale in</option>
              </select>
            </div>
            <p className="pt-2 text-sm font-medium text-slate-800">Layout and shape</p>
            <div>
              <Label className="mb-1 block text-xs">Hero layout style</Label>
              <select
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                value={theme.layoutStyle || previewModel.layoutStyle}
                onChange={(e) => {
                  if (
                    !window.confirm(
                      'Changing the layout restyles the hero and section spacing across the whole site. Continue?',
                    )
                  )
                    return;
                  setTheme((t) => ({ ...t, layoutStyle: e.target.value as ThemeConfig['layoutStyle'] }));
                  setDirty(true);
                }}
              >
                <option value="split-hero">Split (text + portrait)</option>
                <option value="centered-hero">Centered</option>
                <option value="editorial">Editorial</option>
                <option value="overlay-hero">Overlay (full-width image)</option>
                <option value="minimal">Minimal</option>
                <option value="bold-bands">Bold bands</option>
                <option value="signature">Signature (week dial)</option>
                {[...new Set(SPECIALITY_LAYOUT_OPTIONS.map((o) => o.group))].map((group) => (
                  <optgroup key={group} label={group}>
                    {SPECIALITY_LAYOUT_OPTIONS.filter((o) => o.group === group).map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <Label className="mb-1 block text-xs">Corner roundness</Label>
              <select
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                value={theme.borderRadius || previewModel.theme.borderRadius || '16px'}
                onChange={(e) => {
                  setTheme((t) => ({ ...t, borderRadius: e.target.value }));
                  setDirty(true);
                }}
              >
                <option value="0px">Square</option>
                <option value="6px">Slight</option>
                <option value="12px">Soft</option>
                <option value="16px">Rounded</option>
                <option value="24px">Very rounded</option>
              </select>
            </div>
            <p className="pt-2 text-sm font-medium text-slate-800">Header and footer</p>
            {(() => {
              const chrome = theme.chrome ?? previewModel.theme.chrome ?? {};
              const set = (patch: Partial<NonNullable<ThemeConfig['chrome']>>) => {
                setTheme((t) => ({ ...t, chrome: { ...(t.chrome ?? previewModel.theme.chrome ?? {}), ...patch } }));
                setDirty(true);
              };
              const chromeText = (v: unknown) =>
                isLocalizedText(v) ? (chromeLang === 'bn' ? v.bn ?? '' : v.en) : chromeLang === 'bn' ? '' : String(v ?? '');
              return (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    Text language
                    <span className="inline-flex overflow-hidden rounded-md border border-slate-200">
                      {(['en', 'bn'] as const).map((l) => (
                        <button key={l} type="button" aria-pressed={chromeLang === l} onClick={() => setChromeLang(l)} className={`px-2 py-0.5 ${chromeLang === l ? 'bg-teal-700 text-white' : 'bg-white'}`}>
                          {l === 'en' ? 'EN' : 'বাংলা'}
                        </button>
                      ))}
                    </span>
                  </div>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={chrome.showHeaderCta !== false} onChange={(e) => set({ showHeaderCta: e.target.checked })} />
                    Show header button
                  </label>
                  <div>
                    <Label className="mb-1 block text-xs">Header button text</Label>
                    <Input value={chromeText(chrome.headerCtaLabel)} placeholder="Request appointment" onChange={(e) => set({ headerCtaLabel: setLocalized(chrome.headerCtaLabel, chromeLang, e.target.value) })} />
                  </div>
                  <div>
                    <Label className="mb-1 block text-xs">Header button link</Label>
                    <Input value={chrome.headerCtaHref ?? ''} placeholder="#appointment or a full link" onChange={(e) => set({ headerCtaHref: e.target.value })} />
                  </div>
                  <div>
                    <Label className="mb-1 block text-xs">Footer tagline</Label>
                    <Input value={chromeText(chrome.footerText)} placeholder="Defaults to the doctor's title" onChange={(e) => set({ footerText: setLocalized(chrome.footerText, chromeLang, e.target.value) })} />
                  </div>
                  <div>
                    <Label className="mb-1 block text-xs">Footer disclaimer</Label>
                    <Textarea rows={3} value={chromeText(chrome.footerDisclaimer)} placeholder="Empty uses the standard medical disclaimer" onChange={(e) => set({ footerDisclaimer: setLocalized(chrome.footerDisclaimer, chromeLang, e.target.value) })} />
                  </div>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={Boolean(chrome.showFooterSocial)} onChange={(e) => set({ showFooterSocial: e.target.checked })} />
                    Show social links in the footer
                  </label>
                  <p className="text-xs text-slate-500">
                    Menu names come from each page&apos;s title. &ldquo;Powered by Doctor Pages&rdquo; is set by the platform.
                  </p>
                </div>
              );
            })()}
            <p className="pt-2 text-sm font-medium text-slate-800">Scroll animation</p>
            {(() => {
              const current = resolveReveal(
                theme.revealAnimation ?? previewModel.theme.revealAnimation,
              );
              const set = (patch: Partial<typeof current>) => {
                setTheme((t) => ({
                  ...t,
                  revealAnimation: { ...resolveReveal(t.revealAnimation ?? previewModel.theme.revealAnimation), ...patch },
                }));
                setDirty(true);
              };
              return (
                <div className="space-y-2">
                  <select
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    value={current.style}
                    onChange={(e) => set({ style: e.target.value as typeof current.style })}
                  >
                    <option value="none">None</option>
                    <option value="fade">Fade in</option>
                    <option value="fade-up">Fade up</option>
                    <option value="fade-down">Fade down</option>
                    <option value="slide-left">Slide from right</option>
                    <option value="slide-right">Slide from left</option>
                    <option value="zoom">Zoom in</option>
                    <option value="blur">Blur in</option>
                  </select>
                  <select
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    value={current.duration}
                    onChange={(e) => set({ duration: e.target.value as typeof current.duration })}
                  >
                    <option value="fast">Fast (0.3s)</option>
                    <option value="normal">Normal (0.6s)</option>
                    <option value="slow">Slow (0.9s)</option>
                  </select>
                  <select
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    value={current.easing || 'ease-out'}
                    onChange={(e) => set({ easing: e.target.value as 'ease-out' | 'spring' })}
                  >
                    <option value="ease-out">Smooth</option>
                    <option value="spring">Springy</option>
                  </select>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={current.stagger} onChange={(e) => set({ stagger: e.target.checked })} />
                    Cards appear one after another
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={current.once} onChange={(e) => set({ once: e.target.checked })} />
                    Play once
                  </label>
                </div>
              );
            })()}
            <p className="pt-2 text-sm font-medium text-slate-800">Fonts</p>
            <div>
              <Label className="mb-1 block text-xs">Heading</Label>
              <select
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                value={
                  theme.fontHeading ||
                  previewModel.theme.fontHeading ||
                  headingFontOptions()[0].stack
                }
                onChange={(e) => {
                  setTheme((current) => ({
                    ...current,
                    fontHeading: e.target.value,
                  }));
                  setDirty(true);
                }}
              >
                {headingFontOptions().map((font) => (
                  <option key={font.id} value={font.stack}>
                    {font.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label className="mb-1 block text-xs">Body</Label>
              <select
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                value={
                  theme.fontBody ||
                  previewModel.theme.fontBody ||
                  bodyFontOptions()[0].stack
                }
                onChange={(e) => {
                  setTheme((current) => ({
                    ...current,
                    fontBody: e.target.value,
                  }));
                  setDirty(true);
                }}
              >
                {bodyFontOptions().map((font) => (
                  <option key={font.id} value={font.stack}>
                    {font.label}
                  </option>
                ))}
              </select>
            </div>
            <p className="pt-2 text-sm font-medium text-slate-800">Theme colors</p>
            {(
              [
                ['primaryColor', 'Primary'],
                ['accentColor', 'Accent'],
                ['backgroundColor', 'Background'],
                ['textColor', 'Text'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center gap-2">
                <Label className="w-24 text-xs">{label}</Label>
                <Input
                  type="color"
                  className="h-9 w-14 p-1"
                  value={String(theme[key] || previewModel.theme[key] || '#000000')}
                  onChange={(e) => {
                    setTheme((t) => ({ ...t, [key]: e.target.value }));
                    setDirty(true);
                  }}
                />
              </div>
            ))}
            {(detailQuery.data?.media.length || 0) > 0 ? (
              <div>
                <p className="mb-2 text-sm font-medium text-slate-800">
                  Uploaded images
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(detailQuery.data?.media || []).slice(0, 9).map((item) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={item.id}
                      src={item.url}
                      alt={item.alt || ''}
                      className="h-16 w-full rounded-md object-cover"
                    />
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {customPage ? (
            <p className="text-sm text-slate-500">
              Edit the custom page heading, content, and image above.
            </p>
          ) : !selected ? (
            <p className="text-sm text-slate-500">Select a section to edit.</p>
          ) : (
            <SectionEditor
              section={selected}
              layoutStyle={previewModel.layoutStyle}
              pagePaths={pages.map((page) => page.slug)}
              uploading={uploadMutation.isPending}
              onUpload={uploadImage}
              onChange={(data) => {
                setSections((prev) =>
                  prev.map((section) =>
                    section.id === selected.id ? { ...section, data } : section,
                  ),
                );
                setDirty(true);
              }}
            />
          )}
        </aside>
      </div>
    </div>
  );
}
