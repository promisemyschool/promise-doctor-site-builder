'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type Specialty = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
};

export default function AdminSpecialtiesPage() {
  const specialtiesQuery = useQuery({
    queryKey: ['specialties'],
    queryFn: () => apiFetch<Specialty[]>('/specialties'),
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Specialties
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Seeded specialty catalog used for doctor registration and template matching.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Active specialties</CardTitle>
        </CardHeader>
        <CardContent>
          {specialtiesQuery.isLoading ? (
            <p className="text-sm text-slate-500">Loading…</p>
          ) : specialtiesQuery.isError ? (
            <p className="text-sm text-red-600">Failed to load specialties.</p>
          ) : (
            <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
              {(specialtiesQuery.data || []).map((specialty) => (
                <li
                  key={specialty.id}
                  className="rounded-lg border border-slate-100 px-4 py-3 text-sm"
                >
                  <p className="font-medium text-slate-900">{specialty.name}</p>
                  <p className="text-slate-500">{specialty.slug}</p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
