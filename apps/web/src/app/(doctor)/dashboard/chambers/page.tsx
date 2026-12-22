'use client';

import { formatDate } from '@/lib/format';
import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { useUnsavedWarning } from '@/lib/use-unsaved-warning';
import { errorMessage, useFeedback } from '@/components/feedback';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/empty-state';
import { listWebsitesClient } from '@/lib/site-api';
import {
  chamberMapEmbedSrc,
  chamberMapQuery,
} from '@doctorsite/template-engine';

type ChamberSchedule = {
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isClosed?: boolean;
};

type Chamber = {
  id: string;
  name: string;
  hospitalName?: string;
  address?: string;
  city?: string;
  mapsUrl?: string | null;
  phone?: string;
  appointmentDurationMinutes?: number;
  dailyLimit?: number | null;
  closedDates?: string[];
  schedules?: ChamberSchedule[];
};

type WebsiteSettings = { mapsApiKey?: string };

const DAYS = [
  { dayOfWeek: 6, label: 'Sat' },
  { dayOfWeek: 0, label: 'Sun' },
  { dayOfWeek: 1, label: 'Mon' },
  { dayOfWeek: 2, label: 'Tue' },
  { dayOfWeek: 3, label: 'Wed' },
  { dayOfWeek: 4, label: 'Thu' },
  { dayOfWeek: 5, label: 'Fri' },
];

/** Every day starts closed; the doctor opts days in. */
const closedWeek = (): ChamberSchedule[] =>
  DAYS.map((d) => ({
    dayOfWeek: d.dayOfWeek,
    openTime: '17:00',
    closeTime: '21:00',
    isClosed: true,
  }));

type FormState = {
  name: string;
  hospitalName: string;
  address: string;
  city: string;
  mapsUrl: string;
  phone: string;
  appointmentDurationMinutes: string;
  dailyLimit: string;
  closedDates: string[];
};
const emptyForm: FormState = {
  name: '',
  hospitalName: '',
  address: '',
  city: 'Dhaka',
  mapsUrl: '',
  phone: '',
  appointmentDurationMinutes: '30',
  dailyLimit: '',
  closedDates: [],
};

function weekFromChamber(c: Chamber): ChamberSchedule[] {
  const byDay = new Map((c.schedules ?? []).map((s) => [s.dayOfWeek, s]));
  return DAYS.map((d) => {
    const s = byDay.get(d.dayOfWeek);
    return s
      ? {
          dayOfWeek: d.dayOfWeek,
          openTime: String(s.openTime).slice(0, 5),
          closeTime: String(s.closeTime).slice(0, 5),
          isClosed: !!s.isClosed,
        }
      : { dayOfWeek: d.dayOfWeek, openTime: '17:00', closeTime: '21:00', isClosed: true };
  });
}

/** Returns a message when an open day has no valid start < end. */
function scheduleError(weekly: ChamberSchedule[]): string | null {
  for (const s of weekly) {
    if (s.isClosed) continue;
    const label = DAYS.find((d) => d.dayOfWeek === s.dayOfWeek)?.label;
    if (!s.openTime || !s.closeTime) return `${label}: set both opening and closing times.`;
    if (s.openTime >= s.closeTime) return `${label}: closing time must be after opening time.`;
  }
  return null;
}

function ChamberForm({
  form,
  setForm,
  weekly,
  setWeekly,
}: {
  form: FormState;
  setForm: (f: FormState) => void;
  weekly: ChamberSchedule[];
  setWeekly: (w: ChamberSchedule[]) => void;
}) {
  const patchDay = (idx: number, patch: Partial<ChamberSchedule>) =>
    setWeekly(weekly.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  const problem = scheduleError(weekly);

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div>
        <Label className="mb-1 block">Chamber name *</Label>
        <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </div>
      <div>
        <Label className="mb-1 block">Hospital / clinic *</Label>
        <Input
          value={form.hospitalName}
          onChange={(e) => setForm({ ...form, hospitalName: e.target.value })}
        />
      </div>
      <div>
        <Label className="mb-1 block">City *</Label>
        <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
      </div>
      <div>
        <Label className="mb-1 block">Phone *</Label>
        <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
      </div>
      <div className="md:col-span-2">
        <Label className="mb-1 block">Address *</Label>
        <Textarea
          rows={2}
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
        />
      </div>
      <div className="md:col-span-2">
        <Label className="mb-1 block">Map location</Label>
        <Input
          placeholder="Google Maps link or searchable place"
          value={form.mapsUrl}
          onChange={(e) => setForm({ ...form, mapsUrl: e.target.value })}
        />
      </div>
      <div>
        <Label className="mb-1 block">Minutes per patient</Label>
        <Input
          type="number"
          min={5}
          max={180}
          value={form.appointmentDurationMinutes}
          onChange={(e) => setForm({ ...form, appointmentDurationMinutes: e.target.value })}
        />
      </div>
      <div>
        <Label className="mb-1 block">Most patients per day (optional)</Label>
        <Input
          type="number"
          min={1}
          placeholder="No limit"
          value={form.dailyLimit}
          onChange={(e) => setForm({ ...form, dailyLimit: e.target.value })}
        />
      </div>
      <div className="md:col-span-2">
        <Label className="mb-1 block">Holidays (no bookings)</Label>
        <Input
          type="date"
          className="max-w-xs"
          aria-label="Add a holiday"
          value=""
          onChange={(e) => {
            const day = e.target.value;
            if (/^20\d\d-\d\d-\d\d$/.test(day) && !form.closedDates.includes(day)) {
              setForm({ ...form, closedDates: [...form.closedDates, day].sort() });
            }
          }}
        />
        <div className="mt-2 flex flex-wrap gap-2">
          {form.closedDates.map((day) => (
            <button
              key={day}
              type="button"
              className="rounded-full bg-amber-50 px-3 py-1 text-xs text-amber-800"
              aria-label={`Remove holiday ${day}`}
              onClick={() => setForm({ ...form, closedDates: form.closedDates.filter((d) => d !== day) })}
            >
              {formatDate(day)} ✕
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-2 md:col-span-2">
        <Label>Weekly schedule</Label>
        <p className="text-xs text-slate-500">Tick the days you see patients here.</p>
        <div className="grid gap-2">
          {weekly.map((slot, idx) => (
            <div key={slot.dayOfWeek} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="w-10 text-slate-600">
                {DAYS.find((d) => d.dayOfWeek === slot.dayOfWeek)?.label}
              </span>
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={!slot.isClosed}
                  onChange={(e) => patchDay(idx, { isClosed: !e.target.checked })}
                />
                Open
              </label>
              <Input
                type="time"
                className="w-32"
                disabled={slot.isClosed}
                value={slot.openTime.slice(0, 5)}
                onChange={(e) => patchDay(idx, { openTime: e.target.value })}
              />
              <span className="text-slate-400">to</span>
              <Input
                type="time"
                className="w-32"
                disabled={slot.isClosed}
                value={slot.closeTime.slice(0, 5)}
                onChange={(e) => patchDay(idx, { closeTime: e.target.value })}
              />
            </div>
          ))}
        </div>
        {problem ? <p className="text-sm text-red-600">{problem}</p> : null}
      </div>
    </div>
  );
}

function formValid(form: FormState, weekly: ChamberSchedule[]) {
  return (
    !!form.name.trim() &&
    !!form.hospitalName.trim() &&
    !!form.address.trim() &&
    !!form.city.trim() &&
    !!form.phone.trim() &&
    !scheduleError(weekly)
  );
}

function chamberPayload(form: FormState) {
  return {
    ...form,
    appointmentDurationMinutes: Number(form.appointmentDurationMinutes) || 30,
    dailyLimit: form.dailyLimit ? Number(form.dailyLimit) : null,
  };
}

function schedulePayload(weekly: ChamberSchedule[]) {
  return weekly.map((s) => ({
    dayOfWeek: s.dayOfWeek,
    openTime: s.openTime.slice(0, 5),
    closeTime: s.closeTime.slice(0, 5),
    isClosed: !!s.isClosed,
  }));
}

export default function ChambersPage() {
  const qc = useQueryClient();
  const feedback = useFeedback();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [weekly, setWeekly] = useState<ChamberSchedule[]>(closedWeek());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<FormState>(emptyForm);
  const [editWeekly, setEditWeekly] = useState<ChamberSchedule[]>(closedWeek());

  const listQuery = useQuery({
    queryKey: ['chambers'],
    queryFn: () => apiFetch<Chamber[]>('/chambers'),
  });
  const websitesQuery = useQuery({ queryKey: ['websites'], queryFn: listWebsitesClient });
  const websiteId = websitesQuery.data?.[0]?.id;
  const settingsQuery = useQuery({
    queryKey: ['website-settings', websiteId],
    enabled: !!websiteId,
    queryFn: () => apiFetch<WebsiteSettings>(`/websites/${websiteId}/settings`),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch('/chambers', {
        method: 'POST',
        body: JSON.stringify({
          ...chamberPayload(form),
          schedules: schedulePayload(weekly),
        }),
      }),
    onSuccess: () => {
      setForm(emptyForm);
      setWeekly(closedWeek());
      setAdding(false);
      qc.invalidateQueries({ queryKey: ['chambers'] });
      feedback.success('Chamber added.');
    },
    onError: (e) => feedback.error(`Could not add chamber: ${errorMessage(e)}`),
  });

  const updateMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiFetch(`/chambers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(chamberPayload(editForm)),
      });
      await apiFetch(`/chambers/${id}/schedules`, {
        method: 'PUT',
        body: JSON.stringify({ schedules: schedulePayload(editWeekly) }),
      });
    },
    onSuccess: () => {
      setEditingId(null);
      qc.invalidateQueries({ queryKey: ['chambers'] });
      feedback.success('Chamber updated.');
    },
    onError: (e) => feedback.error(`Could not update chamber: ${errorMessage(e)}`),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/chambers/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['chambers'] });
      feedback.success('Chamber deleted.');
    },
    onError: (e) => feedback.error(`Could not delete chamber: ${errorMessage(e)}`),
  });

  useUnsavedWarning((adding && !!(form.name || form.address || form.phone)) || !!editingId);

  async function remove(c: Chamber) {
    const ok = await feedback.confirm({
      title: `Delete “${c.name}”?`,
      message:
        'Its visiting hours and any appointments booked at this chamber are removed too. This cannot be undone.',
    });
    if (ok) deleteMutation.mutate(c.id);
  }

  function startEdit(c: Chamber) {
    setEditingId(c.id);
    setEditForm({
      name: c.name ?? '',
      hospitalName: c.hospitalName ?? '',
      address: c.address ?? '',
      city: c.city ?? '',
      mapsUrl: c.mapsUrl ?? '',
      phone: c.phone ?? '',
      appointmentDurationMinutes: String(c.appointmentDurationMinutes ?? 30),
      dailyLimit: c.dailyLimit ? String(c.dailyLimit) : '',
      closedDates: c.closedDates ?? [],
    });
    setEditWeekly(weekFromChamber(c));
  }

  const mapKey = settingsQuery.data?.mapsApiKey || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
            Chambers
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Manage clinic locations and weekly visiting hours.
          </p>
        </div>
        {!adding ? <Button onClick={() => setAdding(true)}>Add chamber</Button> : null}
      </div>

      {listQuery.isLoading ? (
        <LoadingBlock />
      ) : listQuery.isError ? (
        <ErrorState message="Could not load chambers." />
      ) : !listQuery.data?.length ? (
        <EmptyState
          title="No chambers yet"
          description="Add your first chamber and weekly visiting hours."
        />
      ) : (
        <div className="grid gap-3">
          {listQuery.data.map((c) => {
            const src = chamberMapEmbedSrc(
              chamberMapQuery({ mapsUrl: c.mapsUrl, address: c.address, name: c.name }),
              mapKey,
            );
            return (
              <Card key={c.id}>
                <CardContent className="py-5">
                  {editingId === c.id ? (
                    <div className="space-y-4">
                      <ChamberForm
                        form={editForm}
                        setForm={setEditForm}
                        weekly={editWeekly}
                        setWeekly={setEditWeekly}
                      />
                      <div className="flex gap-2">
                        <Button
                          disabled={!formValid(editForm, editWeekly) || updateMutation.isPending}
                          onClick={() => updateMutation.mutate(c.id)}
                        >
                          {updateMutation.isPending ? 'Saving…' : 'Save changes'}
                        </Button>
                        <Button variant="outline" onClick={() => setEditingId(null)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-slate-900">{c.name}</h3>
                        <p className="mt-1 text-sm text-slate-600">
                          {c.hospitalName} · {c.city}
                        </p>
                        <p className="mt-1 text-sm text-slate-600">{c.address}</p>
                        <p className="mt-1 text-sm text-slate-600">{c.phone}</p>
                        <p className="mt-2 text-sm text-slate-600">
                          Map: {c.mapsUrl || c.address || 'Using the chamber address'}
                        </p>
                        {src ? (
                          <iframe
                            title={`${c.name} map`}
                            className="mt-2 h-40 w-full rounded-lg border-0"
                            src={src}
                            loading="lazy"
                          />
                        ) : null}
                        <p className="mt-2 text-sm font-medium text-teal-800">
                          {(c.schedules || [])
                            .filter((s) => !s.isClosed)
                            .slice()
                            .sort(
                              (a, b) =>
                                DAYS.findIndex((d) => d.dayOfWeek === a.dayOfWeek) -
                                DAYS.findIndex((d) => d.dayOfWeek === b.dayOfWeek),
                            )
                            .map((s) => {
                              const label =
                                DAYS.find((d) => d.dayOfWeek === s.dayOfWeek)?.label ||
                                String(s.dayOfWeek);
                              return `${label} ${String(s.openTime).slice(0, 5)}–${String(s.closeTime).slice(0, 5)}`;
                            })
                            .join(' · ') || 'No open hours set'}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => startEdit(c)}>
                          Edit
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => remove(c)}>
                          Delete
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {adding ? (
        <Card>
          <CardHeader>
            <CardTitle>Add chamber</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <ChamberForm form={form} setForm={setForm} weekly={weekly} setWeekly={setWeekly} />
            <div className="flex gap-2">
              <Button
                disabled={!formValid(form, weekly) || createMutation.isPending}
                onClick={() => createMutation.mutate()}
              >
                {createMutation.isPending ? 'Saving…' : 'Save chamber'}
              </Button>
              <Button variant="outline" onClick={() => setAdding(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <p className="text-xs text-slate-500">
        Map display options (Google Maps key) are in{' '}
        <Link href="/dashboard/settings" className="text-teal-700 underline">
          Settings
        </Link>
        .
      </p>
    </div>
  );
}
