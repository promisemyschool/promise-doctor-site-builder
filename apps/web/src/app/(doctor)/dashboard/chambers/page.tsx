'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/empty-state';
import { MapsSettingsFields } from '@/components/maps-settings';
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
  schedules?: ChamberSchedule[];
};

type WebsiteSettings = {
  mapsEnabled?: boolean;
  mapsApiKey?: string;
  hasMapsApiKey?: boolean;
  defaultMapsKeyConfigured?: boolean;
};

const DAYS = [
  { dayOfWeek: 6, label: 'Sat' },
  { dayOfWeek: 0, label: 'Sun' },
  { dayOfWeek: 1, label: 'Mon' },
  { dayOfWeek: 2, label: 'Tue' },
  { dayOfWeek: 3, label: 'Wed' },
  { dayOfWeek: 4, label: 'Thu' },
  { dayOfWeek: 5, label: 'Fri' },
];

const emptyWeekly = (): ChamberSchedule[] =>
  DAYS.map((d) => ({
    dayOfWeek: d.dayOfWeek,
    openTime: '17:00',
    closeTime: '21:00',
    isClosed: d.dayOfWeek === 5,
  }));

export default function ChambersPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: '',
    hospitalName: '',
    address: '',
    city: 'Dhaka',
    mapsUrl: '',
    phone: '',
  });
  const [weekly, setWeekly] = useState<ChamberSchedule[]>(emptyWeekly());
  const [mapsEnabled, setMapsEnabled] = useState(true);
  const [mapsApiKey, setMapsApiKey] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMapsUrl, setEditMapsUrl] = useState('');

  const listQuery = useQuery({
    queryKey: ['chambers'],
    queryFn: () => apiFetch<Chamber[]>('/chambers'),
  });
  const websitesQuery = useQuery({
    queryKey: ['websites'],
    queryFn: listWebsitesClient,
  });
  const websiteId = websitesQuery.data?.[0]?.id;
  const settingsQuery = useQuery({
    queryKey: ['website-settings', websiteId],
    enabled: !!websiteId,
    queryFn: () => apiFetch<WebsiteSettings>(`/websites/${websiteId}/settings`),
  });

  useEffect(() => {
    if (!settingsQuery.data) return;
    setMapsEnabled(settingsQuery.data.mapsEnabled !== false);
  }, [settingsQuery.data]);

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch('/chambers', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          appointmentDurationMinutes: 30,
          schedules: weekly.map((s) => ({
            ...s,
            openTime: s.openTime.slice(0, 5),
            closeTime: s.closeTime.slice(0, 5),
          })),
        }),
      }),
    onSuccess: () => {
      setForm({
        name: '',
        hospitalName: '',
        address: '',
        city: 'Dhaka',
        mapsUrl: '',
        phone: '',
      });
      setWeekly(emptyWeekly());
      qc.invalidateQueries({ queryKey: ['chambers'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/chambers/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['chambers'] }),
  });

  const saveLocationMutation = useMutation({
    mutationFn: ({ id, mapsUrl }: { id: string; mapsUrl: string }) =>
      apiFetch(`/chambers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ mapsUrl }),
      }),
    onSuccess: () => {
      setEditingId(null);
      qc.invalidateQueries({ queryKey: ['chambers'] });
    },
  });

  const saveMapsMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/websites/${websiteId}/settings`, {
        method: 'PATCH',
        body: JSON.stringify({
          mapsEnabled,
          ...(mapsApiKey.trim() ? { mapsApiKey: mapsApiKey.trim() } : {}),
        }),
      }),
    onSuccess: () => {
      setMapsApiKey('');
      qc.invalidateQueries({ queryKey: ['website-settings', websiteId] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Chambers
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Manage clinic locations and weekly visiting hours.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Google Maps</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <MapsSettingsFields
            mapsEnabled={settingsQuery.data ? mapsEnabled : true}
            mapsApiKey={mapsApiKey}
            hasMapsApiKey={settingsQuery.data?.hasMapsApiKey}
            defaultMapsKeyConfigured={settingsQuery.data?.defaultMapsKeyConfigured}
            onEnabledChange={setMapsEnabled}
            onKeyChange={setMapsApiKey}
          />
          <Button
            variant="outline"
            disabled={!websiteId || saveMapsMutation.isPending}
            onClick={() => saveMapsMutation.mutate()}
          >
            {saveMapsMutation.isPending ? 'Saving…' : 'Save map settings'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Add chamber</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <div>
            <Label className="mb-1 block">Chamber name</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div>
            <Label className="mb-1 block">Hospital / clinic</Label>
            <Input
              value={form.hospitalName}
              onChange={(e) =>
                setForm((f) => ({ ...f, hospitalName: e.target.value }))
              }
            />
          </div>
          <div>
            <Label className="mb-1 block">City</Label>
            <Input
              value={form.city}
              onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
            />
          </div>
          <div>
            <Label className="mb-1 block">Phone</Label>
            <Input
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </div>
          <div className="md:col-span-2">
            <Label className="mb-1 block">Address</Label>
            <Textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            />
          </div>
          <div className="md:col-span-2">
            <Label className="mb-1 block">Map location</Label>
            <Input
              placeholder="Google Maps link or searchable place"
              value={form.mapsUrl}
              onChange={(e) => setForm((f) => ({ ...f, mapsUrl: e.target.value }))}
            />
          </div>
          <div className="md:col-span-2 space-y-2">
            <Label>Weekly schedule</Label>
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
                      onChange={(e) =>
                        setWeekly((w) =>
                          w.map((item, i) =>
                            i === idx
                              ? { ...item, isClosed: !e.target.checked }
                              : item,
                          ),
                        )
                      }
                    />
                    Open
                  </label>
                  <Input
                    type="time"
                    className="w-32"
                    disabled={slot.isClosed}
                    value={slot.openTime.slice(0, 5)}
                    onChange={(e) =>
                      setWeekly((w) =>
                        w.map((item, i) =>
                          i === idx ? { ...item, openTime: e.target.value } : item,
                        ),
                      )
                    }
                  />
                  <span className="text-slate-400">to</span>
                  <Input
                    type="time"
                    className="w-32"
                    disabled={slot.isClosed}
                    value={slot.closeTime.slice(0, 5)}
                    onChange={(e) =>
                      setWeekly((w) =>
                        w.map((item, i) =>
                          i === idx
                            ? { ...item, closeTime: e.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="md:col-span-2">
            <Button
              disabled={
                !form.name ||
                !form.hospitalName ||
                !form.address ||
                !form.city ||
                !form.phone ||
                createMutation.isPending
              }
              onClick={() => createMutation.mutate()}
            >
              Save chamber
            </Button>
            {createMutation.isError ? (
              <p className="mt-2 text-sm text-red-600">
                {(createMutation.error as Error).message}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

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
          {listQuery.data.map((c) => (
            <Card key={c.id}>
              <CardContent className="flex flex-wrap items-start justify-between gap-3 py-5">
                <div>
                  <h3 className="font-semibold text-slate-900">{c.name}</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {c.hospitalName} · {c.city}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">{c.address}</p>
                  <p className="mt-1 text-sm text-slate-600">{c.phone}</p>
                  {editingId === c.id ? (
                    <div className="mt-3 space-y-2">
                      <Label className="block text-xs">Map location</Label>
                      <Input
                        value={editMapsUrl}
                        onChange={(e) => setEditMapsUrl(e.target.value)}
                      />
                      <Button
                        size="sm"
                        disabled={saveLocationMutation.isPending}
                        onClick={() =>
                          saveLocationMutation.mutate({
                            id: c.id,
                            mapsUrl: editMapsUrl,
                          })
                        }
                      >
                        Save location
                      </Button>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2">
                      <p className="text-sm text-slate-600">
                        Map: {c.mapsUrl || c.address || 'Using the chamber address'}
                      </p>
                      {chamberMapEmbedSrc(
                        chamberMapQuery({
                          mapsUrl: c.mapsUrl,
                          address: c.address,
                          name: c.name,
                        }),
                        settingsQuery.data?.mapsApiKey || null,
                      ) ? (
                        <iframe
                          title={`${c.name} map`}
                          className="h-40 w-full rounded-lg border-0"
                          src={chamberMapEmbedSrc(
                            chamberMapQuery({
                              mapsUrl: c.mapsUrl,
                              address: c.address,
                              name: c.name,
                            }),
                            settingsQuery.data?.mapsApiKey || null,
                          )}
                          loading="lazy"
                        />
                      ) : null}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingId(c.id);
                          setEditMapsUrl(c.mapsUrl || '');
                        }}
                      >
                        Edit location
                      </Button>
                    </div>
                  )}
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
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => deleteMutation.mutate(c.id)}
                >
                  Delete
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
