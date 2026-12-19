'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  SiteRenderer,
  bodyFontOptions,
  getTemplate,
  headingFontOptions,
  layoutStyleFromTheme,
  mergeTheme,
  normalizeTheme,
  parseSectionData,
  type SectionConfig,
  type SiteRenderModel,
  type ThemeConfig,
} from '@doctorsite/template-engine';
import { apiFetch } from '@/lib/api';
import {
  listTemplatesClient,
  listWebsitesClient,
  mapWebsitePages,
  mapWebsiteSections,
  type WebsiteDetail,
} from '@/lib/site-api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/empty-state';

type Viewport = 'desktop' | 'tablet' | 'mobile';

const widths: Record<Viewport, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '390px',
};

export default function WebsiteBuilderPage() {
  const qc = useQueryClient();
  const [sections, setSections] = useState<SectionConfig[]>([]);
  const [theme, setTheme] = useState<Partial<ThemeConfig>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewport, setViewport] = useState<Viewport>('desktop');
  const [dirty, setDirty] = useState(false);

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
      const website = await apiFetch<WebsiteDetail>(`/websites/${websiteId}`);
      let sectionList = mapWebsiteSections(website.sections);
      try {
        const sec = await apiFetch<unknown[]>(`/websites/${websiteId}/sections`);
        sectionList = mapWebsiteSections(sec);
      } catch {
        /* keep website.sections */
      }
      if (!sectionList.length && website.templateId) {
        sectionList = getTemplate(website.templateId)?.defaultSections || [];
      }
      let pages = mapWebsitePages(website.pages);
      try {
        const pg = await apiFetch<unknown[]>(`/websites/${websiteId}/pages`);
        pages = mapWebsitePages(pg);
      } catch {
        /* keep website.pages */
      }
      return { website: { ...website, pages }, sections: sectionList };
    },
  });

  useEffect(() => {
    if (!detailQuery.data) return;
    setSections(
      [...detailQuery.data.sections].sort((a, b) => a.order - b.order),
    );
    setTheme(normalizeTheme(detailQuery.data.website.theme));
    setSelectedId(detailQuery.data.sections[0]?.id || null);
    setDirty(false);
  }, [detailQuery.data]);

  const selected = sections.find((s) => s.id === selectedId) || null;

  const previewModel: SiteRenderModel | null = useMemo(() => {
    if (!detailQuery.data) return null;
    const website = detailQuery.data.website;
    const template =
      getTemplate(website.template?.slug || '') ||
      (website.templateId ? getTemplate(website.templateId) : undefined);
    const pages = Array.isArray(website.pages) && website.pages.length
      ? (website.pages as ReturnType<typeof mapWebsitePages>)
      : template?.defaultPages || [
          { id: 'home', slug: '/', title: 'Home', isHome: true },
        ];
    return {
      websiteId: website.id,
      name: website.name,
      subdomain: website.subdomain,
      doctorName: website.doctor?.fullName || website.name,
      professionalTitle: website.doctor?.professionalTitle,
      specialtyName: website.doctor?.specialtyName || website.specialty,
      theme: mergeTheme({
        ...(template?.theme || {}),
        ...normalizeTheme(theme),
      }),
      layoutStyle: layoutStyleFromTheme(
        theme,
        website.layoutStyle || template?.layoutStyle,
      ),
      sections,
      pages,
      nav: pages.map((p) => ({
        label: p.title,
        href: p.slug === '/' ? '/' : p.slug,
      })),
      currentPath: '/',
      isPreview: true,
    };
  }, [detailQuery.data, sections, theme]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!websiteId) throw new Error('No website');
      await apiFetch(`/websites/${websiteId}/sections`, {
        method: 'PATCH',
        body: JSON.stringify({
          sections: sections.map((s) => ({
            id: s.id,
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
    },
    onSuccess: () => {
      setDirty(false);
      qc.invalidateQueries({ queryKey: ['website', websiteId] });
    },
  });

  const publishMutation = useMutation({
    mutationFn: async () => {
      if (!websiteId) throw new Error('No website');
      if (dirty) {
        await saveMutation.mutateAsync();
      }
      return apiFetch(`/websites/${websiteId}/publish`, { method: 'POST' });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['websites'] });
      qc.invalidateQueries({ queryKey: ['website', websiteId] });
    },
  });

  function moveSection(id: string, dir: -1 | 1) {
    setSections((prev) => {
      const sorted = [...prev].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((s) => s.id === id);
      const next = idx + dir;
      if (idx < 0 || next < 0 || next >= sorted.length) return prev;
      const copy = [...sorted];
      [copy[idx], copy[next]] = [copy[next], copy[idx]];
      return copy.map((s, i) => ({ ...s, order: i }));
    });
    setDirty(true);
  }

  function toggleSection(id: string) {
    setSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
    );
    setDirty(true);
  }

  const applyTemplateMutation = useMutation({
    mutationFn: async (templateId: string) => {
      if (!websiteId) throw new Error('No website');
      if (dirty) {
        await saveMutation.mutateAsync();
      }
      return apiFetch(`/websites/${websiteId}/template`, {
        method: 'POST',
        body: JSON.stringify({ templateId }),
      });
    },
    onSuccess: () => {
      setDirty(false);
      qc.invalidateQueries({ queryKey: ['website', websiteId] });
      qc.invalidateQueries({ queryKey: ['websites'] });
    },
  });

  function updateSelectedData(key: string, value: string) {
    if (!selected) return;
    setSections((prev) =>
      prev.map((s) =>
        s.id === selected.id
          ? { ...s, data: { ...s.data, [key]: value } }
          : s,
      ),
    );
    setDirty(true);
  }

  if (websitesQuery.isLoading || detailQuery.isLoading) {
    return <LoadingBlock rows={5} />;
  }

  if (!websiteId) {
    return (
      <EmptyState
        title="No website yet"
        description="Create a website before opening the builder."
        action={
          <Link href="/dashboard/website">
            <Button>Create website</Button>
          </Link>
        }
      />
    );
  }

  if (detailQuery.isError || !previewModel) {
    return (
      <ErrorState message="Could not load website draft for the builder." />
    );
  }

  const editableKeys = selected
    ? Object.entries(parseSectionData(selected.type, selected.data)).filter(
        ([, v]) => typeof v === 'string' || typeof v === 'number',
      )
    : [];

  return (
    <div className="-m-6 flex h-[calc(100vh-57px)] flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-lg text-slate-900">
            Website builder
          </h2>
          <p className="text-xs text-slate-500">
            {dirty ? 'Unsaved changes' : 'All changes saved locally'}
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
          <Link href={`/preview/${websiteId}`} target="_blank">
            <Button variant="outline" size="sm">
              Open preview
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            disabled={saveMutation.isPending || !dirty}
            onClick={() => saveMutation.mutate()}
          >
            {saveMutation.isPending ? 'Saving…' : 'Save draft'}
          </Button>
          <Button
            size="sm"
            disabled={publishMutation.isPending}
            onClick={() => publishMutation.mutate()}
          >
            {publishMutation.isPending ? 'Publishing…' : 'Publish'}
          </Button>
        </div>
      </div>

      {(saveMutation.isError ||
        publishMutation.isError ||
        applyTemplateMutation.isError) && (
        <div className="border-b border-red-100 bg-red-50 px-4 py-2 text-sm text-red-700">
          {(
            saveMutation.error ||
            publishMutation.error ||
            applyTemplateMutation.error
          )?.message || 'Request failed — API may be offline.'}
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[240px_1fr_300px]">
        <aside className="overflow-y-auto border-r border-slate-200 bg-white p-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Sections
          </p>
          <ul className="space-y-1">
            {sections
              .slice()
              .sort((a, b) => a.order - b.order)
              .map((s) => (
                <li
                  key={s.id}
                  className={`rounded-lg border px-2 py-2 ${
                    selectedId === s.id
                      ? 'border-teal-300 bg-teal-50'
                      : 'border-slate-100'
                  }`}
                >
                  <button
                    type="button"
                    className="w-full text-left text-sm font-medium capitalize text-slate-800"
                    onClick={() => setSelectedId(s.id)}
                  >
                    {s.type.replace(/-/g, ' ')}
                  </button>
                  <div className="mt-1 flex items-center gap-1">
                    <button
                      type="button"
                      className="rounded px-1.5 text-xs text-slate-500 hover:bg-slate-100"
                      onClick={() => moveSection(s.id, -1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="rounded px-1.5 text-xs text-slate-500 hover:bg-slate-100"
                      onClick={() => moveSection(s.id, 1)}
                    >
                      ↓
                    </button>
                    <label className="ml-auto flex items-center gap-1 text-xs text-slate-600">
                      <input
                        type="checkbox"
                        checked={s.enabled}
                        onChange={() => toggleSection(s.id)}
                      />
                      On
                    </label>
                  </div>
                </li>
              ))}
          </ul>
        </aside>

        <div className="overflow-auto bg-slate-100 p-4">
          <div
            className="mx-auto overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all"
            style={{ width: widths[viewport], maxWidth: '100%' }}
          >
            <SiteRenderer model={previewModel} />
          </div>
        </div>

        <aside className="overflow-y-auto border-l border-slate-200 bg-white p-3">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            {selected ? selected.type.replace(/-/g, ' ') : 'Theme'}
          </p>

          <div className="mb-5 space-y-3 border-b border-slate-100 pb-4">
            <p className="text-sm font-medium text-slate-800">Template</p>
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
              Switching a template updates layout, colors, and fonts. Your
              chambers, services, and published content stay in place.
            </p>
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
          </div>

          {!selected ? (
            <p className="text-sm text-slate-500">Select a section to edit.</p>
          ) : editableKeys.length === 0 ? (
            <p className="text-sm text-slate-500">
              This section uses structured lists. Update services, chambers, and
              blog posts from their dedicated dashboard pages.
            </p>
          ) : (
            <div className="space-y-3">
              {editableKeys.map(([key, value]) => (
                <div key={key}>
                  <Label className="mb-1 block text-xs capitalize">
                    {key.replace(/([A-Z])/g, ' $1')}
                  </Label>
                  {String(value).length > 80 ? (
                    <Textarea
                      rows={4}
                      value={String(selected.data[key] ?? value ?? '')}
                      onChange={(e) => updateSelectedData(key, e.target.value)}
                    />
                  ) : (
                    <Input
                      value={String(selected.data[key] ?? value ?? '')}
                      onChange={(e) => updateSelectedData(key, e.target.value)}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
