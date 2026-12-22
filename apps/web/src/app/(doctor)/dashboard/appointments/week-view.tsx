'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { formatDate, formatTime } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

type Item = { id: string; patientName: string; status: string; scheduledDate: string; startTime: string };

/** YYYY-MM-DD `n` days after `day`. */
function addDays(day: string, n: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}

export function WeekView() {
  const [start, setStart] = useState(() =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date()),
  );
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const query = useQuery({
    queryKey: ['appointments', 'week', start],
    queryFn: () =>
      apiFetch<{ items: Item[] }>(`/appointments?status=all&pageSize=100&from=${start}&to=${days[6]}`),
  });
  const items = (query.data?.items ?? []).filter((a) => !['CANCELLED', 'REJECTED'].includes(a.status));

  return (
    <Card>
      <CardContent className="space-y-3 py-4">
        <div className="flex items-center justify-between gap-2 print:hidden">
          <Button size="sm" variant="outline" onClick={() => setStart(addDays(start, -7))}>
            ← Earlier
          </Button>
          <p className="text-sm font-medium">
            {formatDate(start)} – {formatDate(days[6])}
          </p>
          <Button size="sm" variant="outline" onClick={() => setStart(addDays(start, 7))}>
            Later →
          </Button>
        </div>
        <div className="grid gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {days.map((day) => (
            <div key={day} className="rounded-lg bg-slate-50 p-2 text-xs">
              <p className="font-semibold text-slate-700">{formatDate(day)}</p>
              {items
                .filter((a) => a.scheduledDate === day)
                .sort((a, b) => a.startTime.localeCompare(b.startTime))
                .map((a) => (
                  <p key={a.id} className="mt-1 rounded bg-white px-1.5 py-1">
                    {formatTime(a.startTime)} {a.patientName}
                  </p>
                ))}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
