'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import type { WebsiteSummary } from '@/lib/site-api';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/empty-state';

export default function AdminWebsitesPage() {
  const websitesQuery = useQuery({
    queryKey: ['admin-websites'],
    queryFn: async () => {
      try {
        const data = await apiFetch<
          WebsiteSummary[] | { items: WebsiteSummary[] }
        >('/admin/websites');
        return Array.isArray(data) ? data : data.items || [];
      } catch {
        const data = await apiFetch<
          WebsiteSummary[] | { items: WebsiteSummary[] }
        >('/websites');
        return Array.isArray(data) ? data : data.items || [];
      }
    },
  });

  if (websitesQuery.isLoading) return <LoadingBlock />;
  if (websitesQuery.isError) {
    return (
      <ErrorState message="Could not load websites. Confirm admin API access." />
    );
  }

  const items = websitesQuery.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Websites
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          All doctor websites across the platform.
        </p>
      </div>

      {!items.length ? (
        <EmptyState
          title="No websites yet"
          description="Doctor-created websites will appear here once the websites API is live."
        />
      ) : (
        <div className="space-y-3">
          {items.map((w) => (
            <Card key={w.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 py-5">
                <div>
                  <h3 className="font-semibold text-slate-900">{w.name}</h3>
                  <p className="text-sm text-slate-500">
                    {w.subdomain
                      ? `${w.subdomain}.doctorpages.site`
                      : w.customDomain || 'No domain'}{' '}
                    · <span className="capitalize">{w.status || 'draft'}</span>
                  </p>
                </div>
                <Link
                  href={`/preview/${w.id}`}
                  className="text-sm font-medium text-teal-700 hover:underline"
                >
                  Preview
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
