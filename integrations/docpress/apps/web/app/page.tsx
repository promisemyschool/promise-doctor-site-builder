'use client';
import { Chambers, DayList, Doctor, Patient, SessionListItem, Stats, bdDay, queue } from '@docpress/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Alert, Avatar, Skeleton, TopBar, useDebounced } from '../components/ui';
import { api, crmOrigin, isAssistant, token, useAction, useLive } from '../lib/api';
import { ChamberSelect } from '../components/chambers';
import { Desk } from '../components/desk';
import { SafetyReminder } from '../components/safety';
import { SignIn } from '../components/sign-in';

export default function Home() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => setSignedIn(!!token()), []);
  if (signedIn === null) return null;
  if (crmOrigin && !signedIn) return <main className="narrow"><Link href="/crm">Return to the CRM session</Link></main>;
  return signedIn ? (isAssistant() ? <Desk /> : <Dashboard />) : <SignIn done={() => setSignedIn(true)} />;
}

function Dashboard() {
  const router = useRouter();
  const [doctor, setDoctor] = useState<Doctor>();
  const [stats, setStats] = useState<Stats>();
  const [sessions, setSessions] = useState<SessionListItem[]>();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [desk, setDesk] = useState<DayList>();
  const [chambers, setChambers] = useState<Chambers>();
  const [q, setQ] = useState('');
  const query = useDebounced(q);
  const [starting, setStarting] = useState(false);
  const { error, run } = useAction();
  const load = () => void run(async () => {
    const [list, numbers, me] = await Promise.all([api.sessions(), api.stats(), api.me()]);
    setSessions(list); setStats(numbers); setDoctor(me);
  });
  // The queue is the one of the chamber the doctor is working in.
  const loadDesk = () => void run(async () => {
    if (crmOrigin) { setChambers(await api.chambers()); return; } const [list, day] = await Promise.all([api.chambers(), api.appointments(bdDay())]); setChambers(list); setDesk(day); });
  const choose = (id: string) => { setChambers((c) => c && { ...c, selected: id }); void run(async () => { setChambers(await api.chooseChamber(id)); if (!crmOrigin) setDesk(await api.appointments(bdDay(), id)); }); };
  const online = useLive(load, loadDesk);
  useEffect(() => { load(); loadDesk(); }, []);
  const line = desk && queue(desk.items);
  useEffect(() => { void run(async () => setPatients(await api.patients(query))); }, [query]);
  const start = async (patientId?: string) => {
    setStarting(true);
    const s = await run(() => api.createSession(patientId));
    if (s) router.push(`/session/${s.id}`); else setStarting(false);
  };

  return (
    <>
      <TopBar online={online} />
      <main className="narrow">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div className="grow"><h1>{doctor ? `Hello, ${doctor.name}` : 'Dashboard'}</h1><div className="muted">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</div></div>
          <ChamberSelect chambers={chambers} choose={choose} />
          <button disabled={starting} onClick={() => start()}>＋ New consultation</button>
        </div>
        <div className="stats">
          {([['Consultations today', stats?.today], ['Open now', stats?.open], ['Prescriptions today', stats?.prescriptions], ['Total patients', stats?.patients]] as const).map(([label, n]) => (
            <div className="stat" key={label}><b>{n ?? '–'}</b><span className="muted">{label}</span></div>
          ))}
        </div>
        <Alert>{error}</Alert>
        <SafetyReminder />
        {line && (
          <div className="card queue">
            <span className="grow"><b style={{ fontSize: 16 }}>Today’s appointments</b><div className="muted">{desk.items.length ? `${line.waiting} waiting · ${line.booked} not arrived · ${line.seen} seen` : 'No bookings yet today'}</div></span>
            {line.next && <span>Next: <b style={{ fontSize: 16 }}>{line.next.serial}. {line.next.name}</b></span>}
            {line.next && <button disabled={starting} onClick={async () => { setStarting(true); const r = await run(() => api.startAppointment(line.next!.id)); if (r) router.push(`/session/${r.sessionId}`); else setStarting(false); }}>Call next</button>}
            <Link href="/appointments" className="btn ghost">Open list</Link>
          </div>
        )}
        <div className="split">
          <div className="card">
            <div className="card-head"><h2>Patients</h2></div>
            <input type="search" aria-label="Search patients" placeholder="Search by name or phone" value={q} onChange={(e) => setQ(e.target.value)} />
            <div className="list" style={{ marginTop: 8, maxHeight: 440, overflow: 'auto' }}>
              {patients.map((p) => (
                <button key={p.id} disabled={starting} onClick={() => start(p.id)} title="Start a consultation">
                  <Avatar name={p.name} />
                  <span className="grow"><b>{p.name}</b><div className="muted">{[p.age != null && `${p.age} y`, p.gender, p.phone].filter(Boolean).join(' · ') || 'No details'}</div></span>
                </button>
              ))}
              {!patients.length && <div className="empty">{q ? 'No patient matches.' : 'Patients appear here after their first visit.'}</div>}
            </div>
          </div>
          <div className="card">
            <div className="card-head"><h2>Recent consultations</h2></div>
            {!sessions && <Skeleton />}
            <div className="list" style={{ maxHeight: 490, overflow: 'auto' }}>
              {sessions?.map((s) => (
                <Link key={s.id} href={`/session/${s.id}`}>
                  <Avatar name={s.patient?.name} />
                  <span className="grow"><b>{s.patient?.name ?? 'No patient selected'}</b><div className="muted">{new Date(s.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</div></span>
                  <span className={`badge ${s.status === 'OPEN' ? 'ok' : 'muted'}`}>{s.status.toLowerCase()}</span>
                </Link>
              ))}
              {sessions && !sessions.length && <div className="empty">No consultations yet.</div>}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
