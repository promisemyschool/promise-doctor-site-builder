'use client';

import { isWebsitePublished } from '@/lib/doctor-profile';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { templates as localTemplates } from '@doctorsite/template-engine';
import { apiFetch } from '@/lib/api';
import { errorMessage, useFeedback } from '@/components/feedback';
import {
  listTemplatesClient,
  listWebsitesClient,
  type WebsiteSummary,
} from '@/lib/site-api';
import { Button, buttonClass } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/empty-state';
import { DoctorProfileLink } from '@/components/doctor-profile-link';

type DoctorMe = {
  specialty?: { name: string; slug?: string } | null;
};

export default function WebsitePage() {
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(12);
  const [filter, setFilter] = useState('all');

  const websitesQuery = useQuery({
    queryKey: ['websites'],
    queryFn: listWebsitesClient,
  });

  const doctorQuery = useQuery({
    queryKey: ['doctor-me'],
    queryFn: () => apiFetch<DoctorMe>('/doctors/me'),
  });

  const templatesQuery = useQuery({
    queryKey: ['templates'],
    queryFn: listTemplatesClient,
  });

  const website = websitesQuery.data?.[0] as WebsiteSummary | undefined;

  const feedback = useFeedback();
  const createMutation = useMutation({
    mutationFn: (websiteName: string) =>
      apiFetch<WebsiteSummary>('/websites', {
        method: 'POST',
        body: JSON.stringify({ name: websiteName }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['websites'] });
      feedback.success('Website created.');
    },
    onError: (e) => feedback.error(`Could not create website: ${errorMessage(e)}`),
  });

  const applyTemplateMutation = useMutation({
    mutationFn: (templateId: string) =>
      apiFetch(`/websites/${website!.id}/template`, {
        method: 'POST',
        body: JSON.stringify({ templateId }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['websites'] });
      feedback.success('Template applied.');
    },
    onError: (e) => feedback.error(`Could not apply template: ${errorMessage(e)}`),
  });

  const specialtyKey = (
    doctorQuery.data?.specialty?.slug ||
    doctorQuery.data?.specialty?.name ||
    ''
  ).toLowerCase();

  const allTemplates = templatesQuery.data?.length
    ? templatesQuery.data
    : localTemplates;

  const filtered = useMemo(() => {
    if (filter === 'all') return allTemplates;
    const specialtyMap: Record<string, string[]> = {
      cardiology: ['cardiology', 'cardiologist'],
      dermatology: ['dermatology', 'dermatologist'],
      pediatrics: ['pediatrics', 'pediatrician'],
      gynecology: ['gynecology', 'gynecologist'],
      orthopedic: ['orthopedic', 'orthopedic-surgeon'],
      medicine: ['medicine', 'medicine-specialist'],
      general: ['general', 'general-physician'],
      dental: ['dental', 'dentist'],
      surgery: ['surgery', 'general-surgeon'],
      ophthalmology: ['ophthalmology', 'ophthalmologist'],
      psychiatry: ['psychiatry', 'psychiatrist'],
      ent: ['ent', 'ent-specialist'],
      neurology: ['neurology', 'neurologist'],
    };
    if (filter === 'specialty' && specialtyKey) {
      return allTemplates.filter((t) => {
        const s = t.specialty.toLowerCase();
        return (
          specialtyKey.includes(s) ||
          s.includes(specialtyKey.split(' ')[0]) ||
          Object.values(specialtyMap).some(
            (aliases) =>
              aliases.some((a) => specialtyKey.includes(a)) && aliases.includes(s),
          )
        );
      });
    }
    const aliases = specialtyMap[filter] || [filter];
    return allTemplates.filter((t) => aliases.includes(t.specialty.toLowerCase()));
  }, [allTemplates, filter, specialtyKey]);

  const needle = search.trim().toLowerCase();
  const visible = needle
    ? filtered.filter((t) =>
        `${t.name} ${t.specialty} ${t.description}`.toLowerCase().includes(needle),
      )
    : filtered;

  if (websitesQuery.isLoading) return <LoadingBlock />;
  if (websitesQuery.isError) {
    return (
      <ErrorState message="Could not load websites. Confirm the API is running and you are signed in." />
    );
  }

  if (!website) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
            Create your website
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Start with a name, then choose a specialty template.
          </p>
        </div>
        <Card>
          <CardContent className="space-y-4 py-6">
            <Input
              placeholder="e.g. Dr. Rahman Cardiology"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Button
              disabled={!name.trim() || createMutation.isPending}
              onClick={() => createMutation.mutate(name.trim())}
            >
              {createMutation.isPending ? 'Creating…' : 'Create website'}
            </Button>
            {createMutation.isError ? (
              <p className="text-sm text-red-600">
                {(createMutation.error as Error).message}. The API may be offline —
                try again when websites endpoints are available.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
            Website
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {website.name} ·{' '}
            {isWebsitePublished(website.status) ? (
              <>
                <span className="font-medium text-teal-800">Live</span>. Edit in
                the builder and publish again to update your site.
              </>
            ) : (
              <>
                <span className="font-medium text-slate-800">Draft</span>. Create
                and edit now; publish after buying website maintenance.
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/preview/${website.id}`} className={buttonClass('outline', 'md')}>Preview</Link>
          <Link href="/dashboard/website/builder" className={buttonClass('primary', 'md')}>Open builder</Link>
          <Link href="/dashboard/website/pages" className={buttonClass('outline', 'md')}>Pages</Link>
          <Link href="/dashboard/website/domains" className={buttonClass('outline', 'md')}>Domains</Link>
        </div>
      </div>

      <DoctorProfileLink website={website} />

      <Card>
        <CardHeader>
          <CardTitle>Template gallery</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              'all',
              'specialty',
              'cardiology',
              'dermatology',
              'pediatrics',
              'gynecology',
              'orthopedic',
              'medicine',
              'general',
              'dental',
              'surgery',
              'ophthalmology',
              'psychiatry',
              'ent',
              'neurology',
            ].map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-full px-3 py-1 text-sm ${
                  filter === key
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {key === 'specialty' ? 'My specialty' : key}
              </button>
            ))}
          </div>

          <Input
            aria-label="Search templates"
            placeholder="Search templates by name or specialty"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {templatesQuery.isError ? (
            <p className="text-sm text-amber-700">
              Templates API unavailable — showing local registry ({localTemplates.length}).
            </p>
          ) : null}

          {visible.length === 0 ? (
            <EmptyState
              title="No templates in this filter"
              description="Try another specialty or show all templates."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.slice(0, shown).map((t) => {
                const active = website.templateId === t.id || website.templateId === t.slug;
                return (
                  <div
                    key={t.id}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                      {t.previewImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={t.previewImage}
                          alt={`${t.name} site preview`}
                          className="h-full w-full object-cover object-top"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div
                          className="h-full"
                          style={{
                            background: `linear-gradient(135deg, ${t.theme.primaryColor}, ${t.theme.accentColor})`,
                          }}
                        />
                      )}
                    </div>
                    <div className="space-y-2 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold text-slate-900">{t.name}</h3>
                          <p className="text-xs capitalize text-slate-500">
                            {t.specialty} · {t.layoutStyle}
                          </p>
                        </div>
                        {active ? (
                          <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs text-teal-800">
                            Active
                          </span>
                        ) : null}
                      </div>
                      <p className="text-sm text-slate-600 line-clamp-2">
                        {t.description}
                      </p>
                      <div className="flex gap-2 pt-1">
                        <Link href={`/site-demo/${t.slug}`} target="_blank" className={buttonClass('outline', 'sm')}>
                            Demo
                          </Link>
                        <Button
                          size="sm"
                          title={
                            active
                              ? 'This template is already on your website'
                              : !/^[0-9a-f-]{36}$/i.test(t.id)
                                ? 'Templates could not be loaded from the server. Reload the page.'
                                : undefined
                          }
                          disabled={
                            applyTemplateMutation.isPending ||
                            active ||
                            !/^[0-9a-f-]{36}$/i.test(t.id)
                          }
                          onClick={() => applyTemplateMutation.mutate(t.id)}
                        >
                          {active ? 'Applied' : 'Apply'}
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {visible.length > shown ? (
            <Button variant="outline" onClick={() => setShown((n) => n + 12)}>
              Show more templates ({visible.length - shown} left)
            </Button>
          ) : null}

          {applyTemplateMutation.isError ? (
            <ErrorState
              message={
                (applyTemplateMutation.error as Error).message ||
                'Could not apply template'
              }
            />
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
