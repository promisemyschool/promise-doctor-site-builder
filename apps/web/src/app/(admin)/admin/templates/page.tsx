'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { templates as localTemplates } from '@doctorsite/template-engine';
import { listAdminTemplatesClient } from '@/lib/site-api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingBlock } from '@/components/empty-state';

export default function AdminTemplatesPage() {
  const templatesQuery = useQuery({
    queryKey: ['admin-templates'],
    queryFn: listAdminTemplatesClient,
  });

  const items = templatesQuery.data?.length
    ? templatesQuery.data
    : localTemplates;

  if (templatesQuery.isLoading) return <LoadingBlock />;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
            Templates
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {items.length} templates available
            {templatesQuery.isError ? ' (local registry fallback)' : ''}.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((t) => (
          <Card key={t.id}>
            <div className="aspect-[16/10] overflow-hidden rounded-t-xl bg-slate-100">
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
            <CardHeader>
              <CardTitle>{t.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm capitalize text-slate-600">
                {t.specialty} · {t.layoutStyle}
              </p>
              <p className="text-sm text-slate-500 line-clamp-2">{t.description}</p>
              <Link href={`/site-demo/${t.slug}`} target="_blank">
                <Button size="sm" variant="outline">
                  Preview demo
                </Button>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
