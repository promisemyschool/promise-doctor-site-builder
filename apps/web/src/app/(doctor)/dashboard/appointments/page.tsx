'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/empty-state';

type Appointment = {
  id: string;
  patientName: string;
  patientPhone?: string;
  status: string;
  scheduledDate?: string;
  startTime?: string;
  notes?: string | null;
  chamber?: { name?: string } | null;
};

export default function AppointmentsPage() {
  const qc = useQueryClient();
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [scheduledDate, setScheduledDate] = useState('');
  const [startTime, setStartTime] = useState('');

  const listQuery = useQuery({
    queryKey: ['appointments'],
    queryFn: () => apiFetch<Appointment[]>('/appointments'),
  });

  const actionMutation = useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: string;
      action: 'accept' | 'reject';
    }) =>
      apiFetch(`/appointments/${id}/${action}`, {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['appointments'] }),
  });

  const rescheduleMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/appointments/${id}/reschedule`, {
        method: 'POST',
        body: JSON.stringify({ scheduledDate, startTime }),
      }),
    onSuccess: () => {
      setRescheduleId(null);
      setScheduledDate('');
      setStartTime('');
      qc.invalidateQueries({ queryKey: ['appointments'] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Appointments
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Accept, reject, or reschedule incoming booking requests.
        </p>
      </div>

      {listQuery.isLoading ? (
        <LoadingBlock />
      ) : listQuery.isError ? (
        <ErrorState message="Could not load appointments." />
      ) : !listQuery.data?.length ? (
        <EmptyState
          title="No appointments yet"
          description="Requests from your public booking form will appear here."
        />
      ) : (
        <div className="space-y-3">
          {listQuery.data.map((a) => (
            <Card key={a.id}>
              <CardContent className="space-y-3 py-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-900">
                      {a.patientName}
                    </h3>
                    <p className="text-sm text-slate-600">
                      {a.patientPhone || 'No phone'} ·{' '}
                      <span className="capitalize">{a.status.toLowerCase()}</span>
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {a.scheduledDate || '—'}{' '}
                      {a.startTime ? String(a.startTime).slice(0, 5) : ''}
                    </p>
                    {a.chamber?.name ? (
                      <p className="text-sm text-slate-500">{a.chamber.name}</p>
                    ) : null}
                    {a.notes ? (
                      <p className="mt-2 text-sm text-slate-600">{a.notes}</p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={actionMutation.isPending}
                      onClick={() =>
                        actionMutation.mutate({ id: a.id, action: 'accept' })
                      }
                    >
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={rescheduleMutation.isPending}
                      onClick={() => setRescheduleId(a.id)}
                    >
                      Reschedule
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={actionMutation.isPending}
                      onClick={() =>
                        actionMutation.mutate({ id: a.id, action: 'reject' })
                      }
                    >
                      Reject
                    </Button>
                  </div>
                </div>
                {rescheduleId === a.id ? (
                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <Input
                      type="date"
                      value={scheduledDate}
                      onChange={(e) => setScheduledDate(e.target.value)}
                      className="max-w-xs"
                    />
                    <Input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="max-w-[10rem]"
                    />
                    <Button
                      size="sm"
                      disabled={
                        !scheduledDate ||
                        !startTime ||
                        rescheduleMutation.isPending
                      }
                      onClick={() => rescheduleMutation.mutate(a.id)}
                    >
                      Confirm
                    </Button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
