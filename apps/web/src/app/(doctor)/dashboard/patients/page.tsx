'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { downloadCsv, toCsv } from '@/lib/csv';
import { formatDate } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/empty-state';

type Patient = { phone: string; name: string; visits: number; lastDate: string };

export default function PatientsPage() {
  const t = useT();
  const [search, setSearch] = useState('');
  const list = useQuery({
    queryKey: ['patients'],
    queryFn: () => apiFetch<Patient[]>('/appointments/patients'),
  });
  const needle = search.trim().toLowerCase();
  const rows = (list.data ?? []).filter((p) => `${p.name} ${p.phone}`.toLowerCase().includes(needle));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">{t('Patients')}</h2>
          <p className="mt-1 text-sm text-slate-600">Everyone who has booked or been added, one row per mobile number.</p>
        </div>
        <Button
          variant="outline"
          disabled={!rows.length}
          onClick={() =>
            downloadCsv(
              'patients.csv',
              toCsv([['Name', 'Phone', 'Appointments', 'Last date'], ...rows.map((p) => [p.name, p.phone, p.visits, p.lastDate])]),
            )
          }
        >
          {t('Export CSV')}
        </Button>
      </div>
      <Input aria-label="Search patients" placeholder="Name or phone" className="max-w-xs" value={search} onChange={(e) => setSearch(e.target.value)} />
      {list.isLoading ? (
        <LoadingBlock />
      ) : list.isError ? (
        <ErrorState message="Could not load patients." />
      ) : !rows.length ? (
        <EmptyState title="No patients yet" description="They appear here after their first appointment." />
      ) : (
        <Card>
          <CardContent className="divide-y divide-slate-100 p-0">
            {rows.map((p) => (
              <div key={p.phone} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <div>
                  <p className="font-medium text-slate-900">{p.name}</p>
                  <a className="text-teal-700" href={`tel:${p.phone}`}>{p.phone}</a>
                </div>
                <p className="text-slate-600">
                  {p.visits} appointment{p.visits === 1 ? '' : 's'} · last {formatDate(p.lastDate)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
