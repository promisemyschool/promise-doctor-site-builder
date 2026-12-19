'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type AdminStats = {
  totalDoctors: number;
  pendingDoctors: number;
  activeTenants: number;
  websitesPublished?: number;
  domainsVerified?: number;
  appointmentsCount?: number;
  mrr?: number;
};

export default function AdminDashboardPage() {
  const statsQuery = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => apiFetch<AdminStats>('/admin/stats'),
  });

  if (statsQuery.isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200" />
        ))}
      </div>
    );
  }

  if (statsQuery.isError) {
    return (
      <Card>
        <CardContent className="py-8 text-sm text-red-600">
          Unable to load admin stats. Confirm you are signed in as SUPER_ADMIN.
        </CardContent>
      </Card>
    );
  }

  const stats = statsQuery.data!;
  const metrics: Array<{ title: string; value: string | number; hint?: string }> = [
    { title: 'Total doctors', value: stats.totalDoctors },
    { title: 'Pending verification', value: stats.pendingDoctors },
    { title: 'Active tenants', value: stats.activeTenants },
    {
      title: 'Published websites',
      value: stats.websitesPublished ?? '—',
    },
    {
      title: 'Verified domains',
      value: stats.domainsVerified ?? '—',
    },
    {
      title: 'Appointments',
      value: stats.appointmentsCount ?? '—',
    },
    {
      title: 'MRR',
      value: stats.mrr != null ? `৳${stats.mrr}` : '—',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
            Platform overview
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Live counts from the API when available.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/templates">
            <Button variant="outline">Templates</Button>
          </Link>
          <Link href="/admin/websites">
            <Button variant="outline">Websites</Button>
          </Link>
          <Link href="/admin/doctors">
            <Button>Manage doctors</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {metrics.map((m) => (
          <Metric
            key={m.title}
            title={m.title}
            value={m.value}
            hint={m.hint}
          />
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Admin tools</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-600">
          Review doctor verification, browse the template registry, and monitor
          published websites. Extra stats cards populate automatically when the
          API returns more fields.
        </CardContent>
      </Card>
    </div>
  );
}

function Metric({
  title,
  value,
  hint,
}: {
  title: string;
  value: number | string;
  hint?: string;
}) {
  return (
    <Card>
      <CardContent className="pt-5">
        <p className="text-sm text-slate-500">{title}</p>
        <p className="mt-2 text-3xl font-semibold text-slate-900">{value}</p>
        {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}
