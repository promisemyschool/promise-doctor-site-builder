'use client';
import { Assistant, Chamber, ChamberInput, Chambers, Schedule, bdDay, chamberTitle, dayName, defaultSchedule, isDay } from '@docpress/shared';
import { useEffect, useState } from 'react';
import { Alert, Confirm, Question, Skeleton, TopBar } from '../../../components/ui';
import { api, useAction } from '../../../lib/api';

const DAYS = [[6, 'Sat'], [0, 'Sun'], [1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri']] as const;
const hours = (s: Schedule) => `${DAYS.filter(([n]) => s.weekdays.includes(n)).map(([, l]) => l).join(', ') || 'No days chosen'} · from ${s.start} · ${s.minutes} min each${s.limit ? ` · up to ${s.limit} a day` : ''}`;

export default function ChamberSettings() {
  const [c, setC] = useState<Chambers>();
  const [helpers, setHelpers] = useState<Assistant[]>();
  /** The chamber being changed, or 'new'. */
  const [open, setOpen] = useState('');
  const [msg, setMsg] = useState('');
  const [question, setQuestion] = useState<Question | null>(null);
  const { error, run } = useAction();
  const load = async () => { const [list, people] = await Promise.all([api.chambers(), api.assistants()]); setC(list); setHelpers(people); };
  useEffect(() => { void run(load); }, []);
  const act = (job: () => Promise<unknown>, done = '') => run(async () => { setMsg(''); await job(); await load(); setMsg(done); return true; });
  return (
    <>
      <TopBar><h2>Chambers and assistants</h2></TopBar>
      <main className="narrow">
        <p className="muted" style={{ marginTop: 0 }}>Every booking belongs to one chamber, and its assistants see only that chamber. The name and address you set here are printed on prescriptions written there.</p>
        <Alert>{error}</Alert>
        {msg && <div className="note" role="status" style={{ marginBottom: 12 }}>{msg}</div>}
        {!c && !error && <Skeleton />}
        {c?.items.map((x) => (
          <section className="card" key={x.id} aria-label={chamberTitle(x)}>
            <div className="card-head">
              <h2>{chamberTitle(x)}</h2>
              {x.id === c.selected ? <span className="badge ok">Working here now</span> : <button type="button" className="ghost small" onClick={() => act(() => api.chooseChamber(x.id))}>Work here</button>}
              {open !== x.id && <button type="button" className="ghost small" onClick={() => setOpen(x.id)}>Edit</button>}
            </div>
            {open === x.id
              ? <ChamberForm start={x} cancel={() => setOpen('')} save={(b) => act(() => api.editChamber(x.id, b), 'Chamber saved.').then((ok) => { if (ok) setOpen(''); })}
                  remove={c.items.length > 1 ? () => setQuestion({ title: `Remove ${chamberTitle(x)}?`, text: 'It can no longer be booked. Earlier bookings and prescriptions stay as they are.', action: 'Remove chamber', danger: true, run: () => void act(() => api.deleteChamber(x.id), 'Chamber removed.') }) : undefined} />
              : <p className="muted" style={{ margin: 0 }}>{[x.name && x.address, x.phone].filter(Boolean).join(' · ')}{(x.name && x.address) || x.phone ? <br /> : null}{hours(x.schedule)}</p>}
            <h3>Assistants</h3>
            {helpers?.filter((a) => a.chamberIds.includes(x.id)).map((a) => <Person key={a.id} a={a} here={x} all={c.items} act={act} ask={setQuestion} />)}
            <AddPerson here={x} others={helpers?.filter((a) => !a.chamberIds.includes(x.id)) ?? []} act={act} />
          </section>
        ))}
        {c && (open === 'new'
          ? <section className="card"><div className="card-head"><h2>New chamber</h2></div><ChamberForm cancel={() => setOpen('')} save={(b) => act(() => api.addChamber(b), 'Chamber added.').then((ok) => { if (ok) setOpen(''); })} /></section>
          : <button type="button" className="addmed" onClick={() => setOpen('new')}>＋ Add a chamber</button>)}
        <Confirm question={question} close={() => setQuestion(null)} />
      </main>
    </>
  );
}

function ChamberForm({ start, save, cancel, remove }: { start?: Chamber; save: (b: ChamberInput) => void; cancel: () => void; remove?: () => void }) {
  const [v, setV] = useState<ChamberInput>(() => (start ? { name: start.name, address: start.address, phone: start.phone, schedule: start.schedule } : { name: '', address: '', phone: '', schedule: defaultSchedule() }));
  const set = (patch: Partial<ChamberInput>) => setV((x) => ({ ...x, ...patch }));
  const s = v.schedule;
  const time = (patch: Partial<Schedule>) => setV((x) => ({ ...x, schedule: { ...x.schedule, ...patch } }));
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(v); }}>
      <div className="grid2">
        <div><label htmlFor="c-name">Chamber name</label><input id="c-name" required maxLength={150} autoFocus value={v.name} onChange={(e) => set({ name: e.target.value })} /></div>
        <div><label htmlFor="c-phone">Phone for appointments</label><input id="c-phone" type="tel" maxLength={30} value={v.phone} onChange={(e) => set({ phone: e.target.value })} /></div>
      </div>
      <label htmlFor="c-address">Address</label><input id="c-address" maxLength={300} value={v.address} onChange={(e) => set({ address: e.target.value })} />
      <label>Open on</label>
      <div className="chips" role="group" aria-label="Days the chamber is open">{DAYS.map(([n, l]) => { const on = s.weekdays.includes(n); return <button type="button" key={n} className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => time({ weekdays: on ? s.weekdays.filter((x) => x !== n) : [...s.weekdays, n].sort() })}>{l}</button>; })}</div>
      <div className="grid3">
        <div><label htmlFor="start">First patient at</label><input id="start" type="time" required value={s.start} onChange={(e) => time({ start: e.target.value })} /></div>
        <div><label htmlFor="minutes">Minutes per patient</label><input id="minutes" type="number" min="1" max="120" required value={s.minutes || ''} onChange={(e) => time({ minutes: Number(e.target.value) })} /></div>
        <div><label htmlFor="limit">Serials per day (0 = no limit)</label><input id="limit" type="number" min="0" max="500" required value={s.limit} onChange={(e) => time({ limit: Number(e.target.value) })} /></div>
      </div>
      <label htmlFor="closed">Add a day off</label>
      <input id="closed" type="date" min={bdDay()} style={{ width: 'auto' }} onChange={(e) => { const d = e.target.value; if (isDay(d) && d >= bdDay() && !s.closed.includes(d)) time({ closed: [...s.closed, d].sort() }); }} />
      <div className="chips">{s.closed.filter((d) => d >= bdDay()).map((d) => <span key={d} className="tag">{dayName(d)}<button type="button" aria-label={`Remove ${dayName(d)}`} onClick={() => time({ closed: s.closed.filter((x) => x !== d) })}>×</button></span>)}</div>
      <div className="row"><button>Save</button><button type="button" className="ghost" onClick={cancel}>Cancel</button><span className="grow" />{remove && <button type="button" className="ghost" onClick={remove}>Remove chamber</button>}</div>
    </form>
  );
}

type Act = (job: () => Promise<unknown>, done?: string) => Promise<boolean | undefined>;

function Person({ a, here, all, act, ask }: { a: Assistant; here: Chamber; all: Chamber[]; act: Act; ask: (q: Question) => void }) {
  const others = all.filter((x) => x.id !== here.id && a.chamberIds.includes(x.id));
  const [reset, setReset] = useState(false);
  return (
    <div className="setrow">
      <span className="grow"><b>{a.mobile}</b> {others.length > 0 && <span className="muted">also at {others.map(chamberTitle).join(', ')}</span>}</span>
      {!a.active && <span className="badge warn">Blocked</span>}
      {reset
        ? <form style={{ display: 'flex', gap: 6 }} onSubmit={(e) => { e.preventDefault(); const password = String(new FormData(e.currentTarget).get('p')); void act(() => api.editAssistant(a.id, { password }), `${a.mobile} has a new password and was signed out.`).then((ok) => { if (ok) setReset(false); }); }}><input name="p" type="password" autoComplete="new-password" aria-label={`New password for ${a.mobile}`} placeholder="New password" minLength={8} required autoFocus /><button className="small">Set</button><button type="button" className="ghost small" onClick={() => setReset(false)}>Cancel</button></form>
        : <button type="button" className="ghost small" onClick={() => setReset(true)}>Reset password</button>}
      <button type="button" className="ghost small" onClick={() => act(() => api.editAssistant(a.id, { active: !a.active }))}>{a.active ? 'Block' : 'Allow'}</button>
      <button type="button" className="ghost small" onClick={() => ask(others.length
        ? { title: `Remove ${a.mobile} from ${chamberTitle(here)}?`, text: `They keep working at ${others.map(chamberTitle).join(', ')}.`, action: 'Remove', danger: true, run: () => void act(() => api.editAssistant(a.id, { chamberIds: others.map((x) => x.id) })) }
        : { title: `Remove ${a.mobile}?`, text: 'They are signed out and cannot sign in again. Their bookings stay.', action: 'Remove', danger: true, run: () => void act(() => api.deleteAssistant(a.id)) })}>Remove</button>
    </div>
  );
}

function AddPerson({ here, others, act }: { here: Chamber; others: Assistant[]; act: Act }) {
  const [open, setOpen] = useState(false);
  if (!open) return <div className="row"><button type="button" className="ghost small" onClick={() => setOpen(true)}>＋ Add assistant</button></div>;
  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      const b = Object.fromEntries(new FormData(e.currentTarget)) as { mobile: string; password: string };
      void act(() => api.addAssistant({ ...b, chamberIds: [here.id] }), `${b.mobile} can now sign in with “I am an assistant” on the sign-in page.`).then((ok) => { if (ok) setOpen(false); });
    }}>
      <p className="muted" style={{ margin: '4px 0 0' }}>An assistant can take and change bookings here and see past and upcoming ones. They cannot open visits, patients’ records or prescriptions.</p>
      {others.length > 0 && <div className="chips"><span className="muted">Already yours:</span>{others.map((a) => <button type="button" className="chip" key={a.id} onClick={() => void act(() => api.editAssistant(a.id, { chamberIds: [...a.chamberIds, here.id] })).then((ok) => { if (ok) setOpen(false); })}>＋ {a.mobile}</button>)}</div>}
      <div className="grid2">
        <div><label htmlFor="a-mobile">Mobile number</label><input id="a-mobile" name="mobile" type="tel" inputMode="tel" placeholder="01XXXXXXXXX" autoComplete="off" required autoFocus /></div>
        <div><label htmlFor="a-pass">Password (at least 8 characters)</label><input id="a-pass" name="password" type="password" autoComplete="new-password" required minLength={8} /></div>
      </div>
      <div className="row"><button>Add assistant</button><button type="button" className="ghost" onClick={() => setOpen(false)}>Cancel</button></div>
    </form>
  );
}
