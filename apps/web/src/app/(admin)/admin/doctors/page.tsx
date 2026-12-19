'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type DoctorRow = {
  id: string;
  verificationStatus: string;
  professionalTitle: string | null;
  bmdcNumber: string | null;
  createdAt: string;
  user?: { fullName: string; email: string } | null;
  specialty?: { name: string } | null;
  tenant?: { name: string; slug: string; status: string } | null;
};

type DoctorsResponse = DoctorRow[];

export default function AdminDoctorsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const queryClient = useQueryClient();

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (status) params.set('verificationStatus', status);
    const q = params.toString();
    return q ? `?${q}` : '';
  }, [search, status]);

  const doctorsQuery = useQuery({
    queryKey: ['admin-doctors', queryString],
    queryFn: () => apiFetch<DoctorsResponse>(`/admin/doctors${queryString}`),
  });

  const verifyMutation = useMutation({
    mutationFn: ({
      id,
      verificationStatus,
    }: {
      id: string;
      verificationStatus: 'APPROVED' | 'REJECTED' | 'SUSPENDED';
    }) =>
      apiFetch(`/admin/doctors/${id}/verification`, {
        method: 'PATCH',
        body: JSON.stringify({ status: verificationStatus }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-doctors'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Doctor management
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Search, filter, and update verification status. BMDC is recorded only — external verification is not simulated.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 md:flex-row">
          <Input
            placeholder="Search name, email, clinic…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {doctorsQuery.isLoading ? (
            <div className="p-6 text-sm text-slate-500">Loading doctors…</div>
          ) : doctorsQuery.isError ? (
            <div className="p-6 text-sm text-red-600">Failed to load doctors.</div>
          ) : (doctorsQuery.data?.length || 0) === 0 ? (
            <div className="p-6 text-sm text-slate-500">No doctors match your filters.</div>
          ) : (
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Doctor</th>
                  <th className="px-4 py-3 font-medium">Specialty</th>
                  <th className="px-4 py-3 font-medium">Tenant</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {doctorsQuery.data!.map((doctor) => (
                  <tr key={doctor.id} className="border-b border-slate-100">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {doctor.user?.fullName || '—'}
                      </div>
                      <div className="text-slate-500">{doctor.user?.email}</div>
                    </td>
                    <td className="px-4 py-3">{doctor.specialty?.name || '—'}</td>
                    <td className="px-4 py-3">
                      <div>{doctor.tenant?.name || '—'}</div>
                      <div className="text-xs text-slate-500">{doctor.tenant?.slug}</div>
                    </td>
                    <td className="px-4 py-3 capitalize">{doctor.verificationStatus}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          disabled={verifyMutation.isPending}
                          onClick={() =>
                            verifyMutation.mutate({
                              id: doctor.id,
                              verificationStatus: 'APPROVED',
                            })
                          }
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={verifyMutation.isPending}
                          onClick={() =>
                            verifyMutation.mutate({
                              id: doctor.id,
                              verificationStatus: 'REJECTED',
                            })
                          }
                        >
                          Reject
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={verifyMutation.isPending}
                          onClick={() =>
                            verifyMutation.mutate({
                              id: doctor.id,
                              verificationStatus: 'SUSPENDED',
                            })
                          }
                        >
                          Suspend
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
