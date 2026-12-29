'use client';

import Link from 'next/link';
import { useMe } from '@/lib/use-me';
import { useT } from '@/lib/i18n';
import { DeskAssignments } from './desk-assignments';
import { WeekView } from './week-view';
import { useEffect, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { downloadCsv, toCsv } from '@/lib/csv';
import { formatDateTime } from '@/lib/format';
import { errorMessage, useFeedback } from '@/components/feedback';
import { Button, buttonClass } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/empty-state';

type Appointment = {
  id: string;
  patientName: string;
  patientPhone?: string;
  status: string;
  scheduledDate?: string;
  startTime?: string;
  notes?: string | null;
  queue?: { serial: number; state: string } | null;
  chamberId?: string;
  visitKind?: 'NEW' | 'FOLLOW_UP' | null;
  chamber?: { name?: string } | null;
};

type Paged = { items: Appointment[]; total: number; page: number; pageSize: number };
type Chamber = { id: string; name: string; isActive?: boolean };

type Tab = 'requests' | 'upcoming' | 'past' | 'all';
const TABS: { id: Tab; label: string }[] = [
  { id: 'requests', label: 'Requests' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Past' },
  { id: 'all', label: 'All' },
];
const PAGE_SIZE = 20;

/** Mirrors ALLOWED_TRANSITIONS in the API's appointments service. */
const OPEN_STATUSES = new Set(['REQUESTED', 'RESCHEDULED']);
const STATUS_STYLES: Record<string, string> = {
  REQUESTED: 'bg-amber-50 text-amber-800',
  RESCHEDULED: 'bg-sky-50 text-sky-800',
  ACCEPTED: 'bg-teal-50 text-teal-800',
  COMPLETED: 'bg-slate-100 text-slate-700',
  REJECTED: 'bg-red-50 text-red-700',
  CANCELLED: 'bg-slate-100 text-slate-500',
};

function todayString() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
}

type Panel = { id: string; kind: 'reschedule' | 'reject' } | null;

export default function AppointmentsPage() {
  const qc = useQueryClient();
  const feedback = useFeedback();
  const { data: me } = useMe();
  const owner = me?.roles.includes('DOCTOR_OWNER') === true;
  const tr = useT();
  const [desk, setDesk] = useState(false);
  const [assignments, setAssignments] = useState(false);
  const deskAccess = useQuery({
    queryKey: ['appointment-desk-access', me?.id],
    enabled: !!me && !owner,
    queryFn: () => apiFetch<string[]>('/prescriptions/desk/access'),
  });
  const [week, setWeek] = useState(false);
  const [tab, setTab] = useState<Tab>('requests');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [chamberId, setChamberId] = useState('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [panel, setPanel] = useState<Panel>(null);
  const [scheduledDate, setScheduledDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [reason, setReason] = useState('');
  const [adding, setAdding] = useState(false);
  const [manual, setManual] = useState({
    chamberId: '',
    patientName: '',
    patientPhone: '',
    scheduledDate: '',
    startTime: '',
    notes: '',
    visitKind: 'NEW',
    allowExtra: false,
  });

  useEffect(() => {
    const t = setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const chambersQuery = useQuery({
    queryKey: ['chambers'],
    queryFn: () => apiFetch<Chamber[]>('/chambers'),
  });
  const chambers = (chambersQuery.data ?? []).filter((c) => c.isActive !== false);

  const params = new URLSearchParams({
    status: tab,
    page: String(page),
    pageSize: String(PAGE_SIZE),
  });
  if (desk) params.set('desk', 'true');
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  if (chamberId) params.set('chamberId', chamberId);
  if (q) params.set('q', q);

  const listQuery = useQuery({
    queryKey: ['appointments', params.toString()],
    queryFn: () => apiFetch<Paged>(`/appointments?${params.toString()}`),
    placeholderData: keepPreviousData,
  });

  const next = useQuery({
    queryKey: ['appointment-desk-next', chamberId],
    enabled: owner && desk,
    queryFn: () => apiFetch<{ id: string; patientName: string; serial: number } | null>(
      '/prescriptions/desk/next' + (chamberId ? '?chamberId=' + encodeURIComponent(chamberId) : ''),
    ),
    refetchInterval: 20_000,
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['appointment-desk-next'] });
    qc.invalidateQueries({ queryKey: ['appointments'] });
    qc.invalidateQueries({ queryKey: ['appointments-summary'] });
  };

  const queueMutation = useMutation({
    mutationFn: ({ id, state }: { id: string; state: string }) =>
      apiFetch('/prescriptions/queue/' + id, { method: 'POST', body: JSON.stringify({ state }) }),
    onSuccess: refresh,
    onError: (error) => feedback.error(errorMessage(error)),
  });

  const actionMutation = useMutation({
    mutationFn: ({
      id,
      action,
      note,
    }: {
      id: string;
      action: 'accept' | 'reject' | 'complete';
      note?: string;
    }) =>
      apiFetch(`/appointments/${id}/${action}`, {
        method: 'POST',
        body: JSON.stringify(note ? { note } : {}),
      }),
    onSuccess: (_d, v) => {
      setPanel(null);
      setReason('');
      refresh();
      feedback.success(
        v.action === 'accept'
          ? 'Appointment accepted. The patient has been notified.'
          : v.action === 'reject'
            ? 'Appointment rejected. The patient has been notified.'
            : 'Marked as completed.',
      );
    },
    onError: (e) => feedback.error(errorMessage(e, 'Could not update the appointment.')),
  });

  const rescheduleMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/appointments/${id}/reschedule`, {
        method: 'POST',
        body: JSON.stringify({ scheduledDate, startTime }),
      }),
    onSuccess: () => {
      setPanel(null);
      setScheduledDate('');
      setStartTime('');
      refresh();
      feedback.success('Appointment rescheduled. The patient has been notified.');
    },
    onError: (e) => feedback.error(errorMessage(e, 'Could not reschedule.')),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch('/appointments', {
        method: 'POST',
        body: JSON.stringify({
          ...manual,
          notes: manual.notes.trim() || undefined,
        }),
      }),
    onSuccess: () => {
      setAdding(false);
      setManual({ chamberId: '', patientName: '', patientPhone: '', scheduledDate: '', startTime: '', notes: '', visitKind: 'NEW', allowExtra: false });
      refresh();
      feedback.success('Appointment added.');
    },
    onError: (e) => feedback.error(`Could not add appointment: ${errorMessage(e)}`),
  });

  /** Every appointment matching the current tab and filters, not just this page. */
  async function exportCsv() {
    try {
      const all: Appointment[] = [];
      const query = new URLSearchParams(params);
      query.set('pageSize', '100');
      for (let n = 1; ; n += 1) {
        query.set('page', String(n));
        const res = await apiFetch<Paged>(`/appointments?${query.toString()}`);
        all.push(...res.items);
        if (!res.items.length || all.length >= res.total) break;
      }
      downloadCsv(
        `appointments-${todayString()}.csv`,
        toCsv([
          ['Date', 'Time', 'Patient', 'Phone', 'Chamber', 'Status', 'Notes'],
          ...all.map((x) => [
            x.scheduledDate,
            String(x.startTime ?? '').slice(0, 5),
            x.patientName,
            x.patientPhone,
            x.chamber?.name,
            x.status,
            x.notes,
          ]),
        ]),
      );
    } catch (e) {
      feedback.error(`Could not export: ${errorMessage(e)}`);
    }
  }

  const remindMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/appointments/${id}/remind`, { method: 'POST' }),
    onSuccess: () => feedback.success('Reminder SMS queued.'),
    onError: (e) => feedback.error(errorMessage(e)),
  });

  function changeTab(next: Tab) {
    setTab(next);
    setPage(1);
    setPanel(null);
  }

  const data = listQuery.data;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const today = todayString();
  const filtersActive = !!(from || to || chamberId || q);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
            Appointments
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Accept, reject, or reschedule incoming booking requests.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button variant={desk ? 'primary' : 'outline'} aria-pressed={desk} onClick={() => {
            setDesk(!desk);
            setWeek(false);
            setTab(desk ? 'requests' : 'all');
            setFrom(desk ? '' : today);
            setTo(desk ? '' : today);
            setPage(1);
          }}>Appointment desk</Button>
          {owner && desk && <Button variant="outline" onClick={() => setAssignments(!assignments)}>
            Chamber access
          </Button>}
          <Button variant={week ? 'primary' : 'outline'} aria-pressed={week} onClick={() => setWeek((v) => !v)}>
            {tr('Week')}
          </Button>
          <Button variant="outline" onClick={() => void exportCsv()}>
            {tr('Export CSV')}
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            {tr('Print')}
          </Button>
          {!adding ? <Button onClick={() => setAdding(true)}>Add appointment</Button> : null}
        </div>
      </div>

      {owner && desk && next.data && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-white p-4">
          <p className="font-medium">Next today · {next.data.serial}. {next.data.patientName}</p>
          <Link className={buttonClass('primary', 'sm')} href={'/dashboard/prescriptions?appointment=' + next.data.id}>Call next</Link>
        </div>
      )}
      {owner && desk && assignments && <DeskAssignments chambers={chambers} />}
      {adding ? (
        <Card>
          <CardHeader>
            <CardTitle>Add walk-in or phone booking</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <Label className="mb-1 block">Patient name *</Label>
                <Input
                  value={manual.patientName}
                  onChange={(e) => setManual({ ...manual, patientName: e.target.value })}
                />
              </div>
              <div>
                <Label className="mb-1 block">Phone *</Label>
                <Input
                  value={manual.patientPhone}
                  onChange={(e) => setManual({ ...manual, patientPhone: e.target.value })}
                />
              </div>
              <div>
                <Label className="mb-1 block">Chamber *</Label>
                <select
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                  value={manual.chamberId}
                  onChange={(e) => setManual({ ...manual, chamberId: e.target.value })}
                >
                  <option value="">Select a chamber</option>
                  {chambers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <Label className="mb-1 block">Date *</Label>
                  <Input
                    type="date"
                    value={manual.scheduledDate}
                    onChange={(e) => setManual({ ...manual, scheduledDate: e.target.value })}
                  />
                </div>
                <div className="flex-1">
                  <Label className="mb-1 block">Time *</Label>
                  <Input
                    type="time"
                    value={manual.startTime}
                    onChange={(e) => setManual({ ...manual, startTime: e.target.value })}
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm">
                Visit type
                <select value={manual.visitKind} className="rounded-md border p-1"
                  onChange={(event) => setManual({ ...manual, visitKind: event.target.value })}>
                  <option value="NEW">New patient</option>
                  <option value="FOLLOW_UP">Follow-up</option>
                </select>
              </label>
              {owner && <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={manual.allowExtra}
                  onChange={(event) => setManual({ ...manual, allowExtra: event.target.checked })} />
                Approve an extra booking on a closed or full day
              </label>}
              <div className="md:col-span-2">
                <Label className="mb-1 block">Notes (optional)</Label>
                <Input
                  value={manual.notes}
                  onChange={(e) => setManual({ ...manual, notes: e.target.value })}
                />
              </div>
            </div>
            <p className="text-xs text-slate-500">
              The booking is confirmed straight away. No SMS or email is sent to the patient.
            </p>
            <div className="flex gap-2">
              <Button
                disabled={
                  !manual.patientName.trim() ||
                  !manual.patientPhone.trim() ||
                  !manual.chamberId ||
                  !manual.scheduledDate ||
                  !manual.startTime ||
                  createMutation.isPending
                }
                onClick={() => createMutation.mutate()}
              >
                {createMutation.isPending ? 'Saving…' : 'Save appointment'}
              </Button>
              <Button variant="outline" onClick={() => setAdding(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => changeTab(t.id)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${
              tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {tr(t.label)}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <Label className="mb-1 block text-xs">Search</Label>
          <Input
            placeholder="Patient name or phone"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-56"
          />
        </div>
        <div>
          <Label className="mb-1 block text-xs">From</Label>
          <Input
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div>
          <Label className="mb-1 block text-xs">To</Label>
          <Input
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div>
          <Label className="mb-1 block text-xs">Chamber</Label>
          <select
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
            value={chamberId}
            onChange={(e) => {
              setChamberId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All chambers</option>
            {chambers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        {filtersActive ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setFrom('');
              setTo('');
              setChamberId('');
              setSearch('');
              setQ('');
              setPage(1);
            }}
          >
            Clear filters
          </Button>
        ) : null}
      </div>

      {week ? <WeekView /> : null}

      {listQuery.isLoading ? (
        <LoadingBlock />
      ) : listQuery.isError ? (
        <ErrorState message="Could not load appointments." />
      ) : !data?.items.length ? (
        <EmptyState
          title={filtersActive ? 'No appointments match these filters' : 'No appointments here yet'}
          description={
            filtersActive
              ? 'Try a different date range or clear the filters.'
              : 'Requests from your public booking form will appear here.'
          }
        />
      ) : (
        <div className="space-y-3">
          {data.items.map((a) => {
            const open = OPEN_STATUSES.has(a.status);
            const canComplete =
              a.status === 'ACCEPTED' && !!a.scheduledDate && a.scheduledDate <= today;
            const canReschedule = open || a.status === 'ACCEPTED';
            const busy =
              (actionMutation.isPending && actionMutation.variables?.id === a.id) ||
              (rescheduleMutation.isPending && rescheduleMutation.variables === a.id);
            return (
              <Card key={a.id}>
                <CardContent className="space-y-3 py-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-slate-900">{a.patientName}</h3>
                      <p className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                        <span>{a.patientPhone || 'No phone'}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                            STATUS_STYLES[a.status] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {a.status.toLowerCase()}
                        </span>
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {formatDateTime(
                          a.scheduledDate
                            ? `${a.scheduledDate} ${String(a.startTime ?? '').slice(0, 5)}`.trim()
                            : null,
                        )}
                      </p>
                      {a.chamber?.name ? (
                        <p className="text-sm text-slate-500">{a.chamber.name}</p>
                      ) : null}
                      {a.visitKind && <p className="mt-1 text-sm text-slate-600">
                        {a.visitKind === 'NEW' ? 'New patient' : 'Follow-up'}
                      </p>}
                      {a.queue && <p className="mt-2 text-sm text-teal-800">
                        Serial {a.queue.serial} · {a.queue.state.replaceAll('_', ' ').toLowerCase()}
                      </p>}
                      {a.notes ? <p className="mt-2 text-sm text-slate-600">{a.notes}</p> : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {open ? (
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() => actionMutation.mutate({ id: a.id, action: 'accept' })}
                        >
                          {tr('Accept')}
                        </Button>
                      ) : null}
                      {owner && ['ACCEPTED', 'COMPLETED'].includes(a.status) && (
                        <Link className={buttonClass('outline', 'sm')}
                          href={'/dashboard/prescriptions?appointment=' + a.id}>Start or open visit</Link>
                      )}
                      {a.status === 'ACCEPTED' && (owner || (a.chamberId && deskAccess.data?.includes(a.chamberId))) && (
                        <select aria-label="Queue status" value={a.queue?.state ?? ''}
                          disabled={queueMutation.isPending}
                          onChange={(event) => queueMutation.mutate({ id: a.id, state: event.target.value })}
                          className="rounded-md border border-slate-300 bg-white px-2 text-sm">
                          <option value="" disabled>Queue status</option>
                          <option value="WAITING">Waiting</option>
                          {(owner || a.queue?.state === 'WITH_DOCTOR') && <option value="WITH_DOCTOR" disabled={!owner}>With doctor</option>}
                          {(owner || a.queue?.state === 'SEEN') && <option value="SEEN" disabled={!owner}>Seen</option>}
                          <option value="ABSENT">Absent</option>
                        </select>
                      )}
                      {canComplete ? (
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() => actionMutation.mutate({ id: a.id, action: 'complete' })}
                        >
                          Mark completed
                        </Button>
                      ) : null}
                      {a.status === 'ACCEPTED' && !!a.scheduledDate && a.scheduledDate >= today ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={remindMutation.isPending}
                          onClick={() => remindMutation.mutate(a.id)}
                        >
                          {tr('Send reminder')}
                        </Button>
                      ) : null}
                      {canReschedule ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() =>
                            setPanel(
                              panel?.id === a.id && panel.kind === 'reschedule'
                                ? null
                                : { id: a.id, kind: 'reschedule' },
                            )
                          }
                        >
                          {tr('Reschedule')}
                        </Button>
                      ) : null}
                      {open ? (
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={busy}
                          onClick={() =>
                            setPanel(
                              panel?.id === a.id && panel.kind === 'reject'
                                ? null
                                : { id: a.id, kind: 'reject' },
                            )
                          }
                        >
                          {tr('Reject')}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  {panel?.id === a.id && panel.kind === 'reschedule' ? (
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
                        disabled={!scheduledDate || !startTime || rescheduleMutation.isPending}
                        onClick={() => rescheduleMutation.mutate(a.id)}
                      >
                        Confirm
                      </Button>
                    </div>
                  ) : null}
                  {panel?.id === a.id && panel.kind === 'reject' ? (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <Label className="block text-xs">
                        Reason (optional, kept in the appointment history)
                      </Label>
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="e.g. Doctor is away on that day"
                          className="max-w-md"
                        />
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={actionMutation.isPending}
                          onClick={() =>
                            actionMutation.mutate({
                              id: a.id,
                              action: 'reject',
                              note: reason.trim() || undefined,
                            })
                          }
                        >
                          Reject appointment
                        </Button>
                        <span className="text-xs text-slate-500">The patient will be notified.</span>
                      </div>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}

          <div className="flex items-center justify-between pt-2 text-sm text-slate-600">
            <span>
              {data.total} appointment{data.total === 1 ? '' : 's'}
              {totalPages > 1 ? ` · page ${data.page} of ${totalPages}` : ''}
            </span>
            {totalPages > 1 ? (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
