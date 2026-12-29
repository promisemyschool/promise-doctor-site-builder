'use client';
import { APPOINTMENT_KINDS, Appointment, chamberTitle, AppointmentInput, AppointmentStatus, DayList, DeskMe, bdDay, dayName, expectedTime, isClosed, isDay, kindName, queue, statusName } from '@docpress/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Alert, Confirm, Question, Skeleton, TopBar } from './ui';
import { api, isAssistant, useAction, useLive } from '../lib/api';
import { useDebounced } from './ui';

const EMPTY: AppointmentInput = { name: '', phone: '', age: null, gender: '', kind: 'NEW', note: '' };
const TONE: Record<AppointmentStatus, string> = { BOOKED: 'muted', ARRIVED: 'warn', IN: 'ok', DONE: 'ok', ABSENT: 'danger', CANCELLED: 'muted' };

/** The day's serials. Assistants and doctors share it; only the doctor can open a visit. */
export function Desk() {
  const router = useRouter();
  const [helper] = useState(isAssistant);
  const [who, setWho] = useState<DeskMe>();
  const [day, setDay] = useState(() => bdDay());
  /** The chamber on screen. Looking at another one does not change where the doctor is working. */
  const [chamber, setChamber] = useState('');
  const [view, setView] = useState<'day' | 'upcoming' | 'past'>('day');
  const [version, setVersion] = useState(0);
  const [list, setList] = useState<DayList>();
  const [editing, setEditing] = useState<Appointment>();
  const [question, setQuestion] = useState<Question | null>(null);
  const { error, run } = useAction();
  const latest = useRef(0);
  const load = () => void run(async () => { if (!chamber) return; const n = ++latest.current; const r = await api.appointments(day, chamber); if (n === latest.current) setList(r); });
  const loadWho = () => run(async () => { const w = await api.deskMe(); setWho(w); setChamber((c) => (w.items.some((x) => x.id === c) ? c : w.selected)); });
  // An assistant may have been given another chamber.
  const online = useLive(() => {}, () => { load(); setVersion((n) => n + 1); if (helper) void loadWho(); });
  useEffect(() => { setEditing(undefined); load(); }, [day, chamber]);
  useEffect(() => { void loadWho(); }, []);
  const shown = list?.day === day && list.chamberId === chamber ? list : undefined;
  const today = bdDay();
  const mark = (a: Appointment, status: AppointmentStatus) => run(async () => { await api.editAppointment(a.id, { status }); load(); });
  const start = (a: Appointment) => run(async () => { const { sessionId } = await api.startAppointment(a.id); router.push(`/session/${sessionId}`); });
  const q = shown && queue(shown.items);

  return (
    <>
      <TopBar online={online}><h2>Appointments</h2></TopBar>
      <main className="narrow">
        <Alert>{error}</Alert>
        {helper && who && <p className="muted" style={{ marginTop: 0 }}>{who.mobile}, booking for {who.doctorName}{who.items.length === 1 && ` · ${chamberTitle(who.items[0])}`}</p>}
        {who && !who.items.length && <div className="note">You are not at any chamber now. Ask the doctor to add you to one.</div>}
        <div className="daybar">
          {who && who.items.length > 1 && <div className="chips" role="group" aria-label="Chamber" style={{ margin: 0 }}>{who.items.map((c) => <button key={c.id} type="button" className={`chip ${c.id === chamber ? 'on' : ''}`} aria-pressed={c.id === chamber} onClick={() => setChamber(c.id)}>{chamberTitle(c)}</button>)}</div>}
          <span className="grow" />
          <div className="seg" role="group" aria-label="View">{([['day', 'Day'], ['upcoming', 'Upcoming'], ['past', 'History']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={view === k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>{l}</button>)}</div>
        </div>
        {view !== 'day' && chamber && <Bookings key={view + chamber} when={view} chamber={chamber} version={version} open={(d) => { setDay(d); setView('day'); }} />}
        {view === 'day' && <>
        <div className="daybar">
          <h1 className="grow">{dayName(day)}</h1>
          <div className="seg" role="group" aria-label="Day">{[['Today', today], ['Tomorrow', bdDay(1)]].map(([l, d]) => <button key={d} type="button" aria-pressed={day === d} className={day === d ? 'on' : ''} onClick={() => setDay(d)}>{l}</button>)}</div>
          <input type="date" aria-label="Another day" value={day} onChange={(e) => { if (isDay(e.target.value)) setDay(e.target.value); }} />
        </div>
        {q && day === today && (
          <div className="card queue" aria-label="Queue">
            <span><span className="muted">Now</span><br /><b>{q.now ? q.now.serial : '–'}</b> {q.now?.name}</span>
            <span><span className="muted">Next</span><br /><b>{q.next ? q.next.serial : '–'}</b> {q.next?.name}</span>
            <span className="grow"><span className="muted">Waiting</span><br /><b>{q.waiting}</b></span>
            <span className="muted">{q.booked} not arrived · {q.seen} seen</span>
            {!helper && q.next && <button type="button" onClick={() => start(q.next!)}>Call serial {q.next.serial}</button>}
          </div>
        )}
        {shown && day >= today && <BookForm key={day + chamber} list={shown} booked={load} ask={setQuestion} />}
        <div className="card">
          {!shown && !error && <Skeleton />}
          {shown && !shown.items.length && <div className="empty">No one is booked for this day.</div>}
          {shown?.items.map((a) => (editing?.id === a.id
            ? <EditForm key={a.id} a={a} done={() => { setEditing(undefined); load(); }} cancel={() => setEditing(undefined)} />
            : (
              <div key={a.id} className={`appt ${a.status === 'IN' ? 'now' : ''} ${['DONE', 'ABSENT', 'CANCELLED'].includes(a.status) ? 'off' : ''}`}>
                <span className="serial" aria-label={`Serial ${a.serial}`}>{a.serial}</span>
                <span style={{ minWidth: 0 }}><b>{a.name}</b> <span className="muted">{[a.age != null && `${a.age} y`, a.gender, a.phone].filter(Boolean).join(' · ')}</span><div className="muted">{[kindName(a.kind), `about ${expectedTime(shown.schedule, a.serial)}`, a.note, a.bookedBy && a.bookedBy !== 'Doctor' && `by ${a.bookedBy}`].filter(Boolean).join(' · ')}</div></span>
                <span className={`badge ${TONE[a.status]}`}>{statusName(a.status)}</span>
                <span className="apptdo">
                  {['BOOKED', 'ABSENT'].includes(a.status) && day === today && <button type="button" className={helper ? 'small' : 'ghost small'} onClick={() => mark(a, 'ARRIVED')}>Arrived</button>}
                  {!helper && ['BOOKED', 'ARRIVED'].includes(a.status) && day === today && <button type="button" className="small" onClick={() => start(a)}>Start visit</button>}
                  {!helper && a.sessionId && <Link className="btn ghost small" href={`/session/${a.sessionId}`}>Open visit</Link>}
                  {a.status === 'BOOKED' && day <= today && <button type="button" className="ghost small" onClick={() => mark(a, 'ABSENT')}>Absent</button>}
                  {['BOOKED', 'ARRIVED'].includes(a.status) && <button type="button" className="ghost small" onClick={() => setEditing(a)}>Edit</button>}
                  {['BOOKED', 'ARRIVED'].includes(a.status) && <button type="button" className="ghost small" onClick={() => setQuestion({ title: `Cancel serial ${a.serial}?`, text: `${a.name} will be removed from the queue. The serial is not given to anyone else.`, action: 'Cancel booking', danger: true, run: () => void mark(a, 'CANCELLED') })}>Cancel</button>}
                  {a.status === 'CANCELLED' && day >= today && <button type="button" className="ghost small" onClick={() => mark(a, 'BOOKED')}>Restore</button>}
                </span>
              </div>
            )))}
        </div>
        </>}
        <Confirm question={question} close={() => setQuestion(null)} />
      </main>
    </>
  );
}

/** Bookings of other days: everything ahead, or everything before today. */
function Bookings({ when, chamber, version, open }: { when: 'upcoming' | 'past'; chamber: string; version: number; open: (day: string) => void }) {
  const [q, setQ] = useState('');
  const query = useDebounced(q);
  const [pages, setPages] = useState(1);
  const [list, setList] = useState<{ items: Appointment[]; more: boolean }>();
  const { error, run } = useAction();
  const latest = useRef(0);
  useEffect(() => setPages(1), [query]);
  useEffect(() => {
    const n = ++latest.current;
    void run(async () => {
      const got = await Promise.all(Array.from({ length: pages }, (_, i) => api.bookings(when, chamber, query, i)));
      if (n === latest.current) setList({ items: got.flatMap((x) => x.items), more: got.at(-1)!.more });
    });
  }, [query, pages, version]);
  return (
    <div className="card">
      <input type="search" aria-label="Search bookings" placeholder="Search by name or phone" value={q} onChange={(e) => setQ(e.target.value)} />
      <Alert>{error}</Alert>
      {!list && !error && <Skeleton />}
      {list && !list.items.length && <div className="empty">{q ? 'No booking matches.' : when === 'past' ? 'No earlier bookings.' : 'Nothing is booked after today.'}</div>}
      {list?.items.map((a, i) => (
        <div key={a.id}>
          {a.day !== list.items[i - 1]?.day && <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{dayName(a.day)} {a.day.slice(0, 4)}<button type="button" className="chip link" onClick={() => open(a.day)}>Open day</button></h3>}
          <div className={`appt ${['ABSENT', 'CANCELLED'].includes(a.status) ? 'off' : ''}`}>
            <span className="serial" aria-label={`Serial ${a.serial}`}>{a.serial}</span>
            <span style={{ minWidth: 0 }}><b>{a.name}</b> <span className="muted">{[a.age != null && `${a.age} y`, a.gender, a.phone].filter(Boolean).join(' · ')}</span><div className="muted">{[kindName(a.kind), a.note].filter(Boolean).join(' · ')}</div></span>
            <span className={`badge ${TONE[a.status]}`}>{statusName(a.status)}</span><span />
          </div>
        </div>
      ))}
      {list?.more && <div className="row"><button type="button" className="ghost" onClick={() => setPages(pages + 1)}>Show more</button></div>}
    </div>
  );
}

function Fields({ v, set, id }: { v: AppointmentInput; set: (patch: Partial<AppointmentInput>) => void; id: string }) {
  return (
    <>
      <div className="bookform">
        <div><label htmlFor={`${id}-phone`}>Phone</label><input id={`${id}-phone`} type="tel" inputMode="tel" placeholder="01XXXXXXXXX" value={v.phone} onChange={(e) => set({ phone: e.target.value })} /></div>
        <div><label htmlFor={`${id}-name`}>Patient name</label><input id={`${id}-name`} required maxLength={120} value={v.name} onChange={(e) => set({ name: e.target.value })} /></div>
        <div><label htmlFor={`${id}-age`}>Age</label><input id={`${id}-age`} type="number" min="0" max="150" value={v.age ?? ''} onChange={(e) => set({ age: e.target.value === '' ? null : Number(e.target.value) })} /></div>
        <div><label htmlFor={`${id}-gender`}>Gender</label><select id={`${id}-gender`} value={v.gender} onChange={(e) => set({ gender: e.target.value })}>{['', 'Male', 'Female', 'Other'].map((g) => <option key={g} value={g}>{g || '–'}</option>)}</select></div>
        <div><label htmlFor={`${id}-kind`}>Visit</label><select id={`${id}-kind`} value={v.kind} onChange={(e) => set({ kind: e.target.value as AppointmentInput['kind'] })}>{APPOINTMENT_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
      </div>
      <details className="more" open={!!v.note || undefined}><summary>＋ Note</summary><input aria-label="Note" maxLength={200} value={v.note} onChange={(e) => set({ note: e.target.value })} /></details>
    </>
  );
}

function BookForm({ list, booked, ask }: { list: DayList; booked: () => void; ask: (q: Question) => void }) {
  const [v, setV] = useState(EMPTY);
  const [known, setKnown] = useState<AppointmentInput[]>([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const { error, run, setError } = useAction();
  const set = (patch: Partial<AppointmentInput>) => { setDone(''); setV((x) => ({ ...x, ...patch })); };
  // One phone often serves a whole family, so earlier names are offered, not filled in.
  const digits = v.phone.replace(/\D/g, '');
  useEffect(() => {
    setKnown([]);
    if (digits.length < 11) return;
    let old = false;
    api.knownCaller(v.phone).then((r) => { if (!old) setKnown(r); }, () => {});
    return () => { old = true; };
  }, [digits]);
  const book = async (extra = false) => {
    setBusy(true);
    await run(async () => {
      try {
        const a = await api.book({ ...v, day: list.day, chamberId: list.chamberId, extra });
        setV(EMPTY);
        setDone(`Serial ${a.serial} for ${a.name}, about ${expectedTime(list.schedule, a.serial)}.`);
        booked();
      } catch (e) {
        const x = e as { status?: number; message: string };
        if (x.status !== 422) throw e;
        ask({ title: 'Book anyway?', text: x.message, action: 'Book as extra', run: () => void book(true) });
      }
    });
    setBusy(false);
  };
  return (
    <form className="card" onSubmit={(e) => { e.preventDefault(); setError(''); void book(); }}>
      <div className="card-head"><h2>New booking</h2>{isClosed(list.schedule, list.day) && <span className="badge warn">Chamber closed this day</span>}</div>
      <Alert>{error}</Alert>
      <Fields id="new" v={v} set={set} />
      {known.length > 0 && <div className="note">Came before with this number:<div className="chips">{known.map((k, i) => <button type="button" className="chip" key={i} onClick={() => { set({ ...k, phone: v.phone, note: '', kind: 'FOLLOWUP' }); setKnown([]); }}>{k.name}{k.age != null && `, ${k.age}`}</button>)}</div></div>}
      <div className="row"><button disabled={busy}>{busy ? 'Booking…' : 'Give serial'}</button><span role="status" style={{ alignSelf: 'center' }}>{done && <b>✓ {done}</b>}</span></div>
    </form>
  );
}

function EditForm({ a, done, cancel }: { a: Appointment; done: () => void; cancel: () => void }) {
  const [v, setV] = useState<AppointmentInput>({ name: a.name, phone: a.phone, age: a.age, gender: a.gender, kind: a.kind, note: a.note });
  const { error, run } = useAction();
  return (
    <form style={{ padding: '10px 0' }} onSubmit={(e) => { e.preventDefault(); void run(async () => { await api.editAppointment(a.id, v); done(); }); }}>
      <b>Serial {a.serial}</b>
      <Alert>{error}</Alert>
      <Fields id="edit" v={v} set={(patch) => setV((x) => ({ ...x, ...patch }))} />
      <div className="row"><button>Save</button><button type="button" className="ghost" onClick={cancel}>Cancel</button></div>
    </form>
  );
}
