'use client';
import { Chambers, Session, Speaker, speakerOf } from '@docpress/shared';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Alert, Confirm, Question, Skeleton, TopBar } from '../../../components/ui';
import { api, deviceId, useAction, useLive } from '../../../lib/api';
import { ChamberSelect } from '../../../components/chambers';
import { PatientBar } from './patient';
import { PrescriptionPanel } from './prescription';
import { useRecording } from './recording';

export default function SessionPage() {
  const { id } = useParams<{ id: string }>();
  const [s, setS] = useState<Session>();
  const [question, setQuestion] = useState<Question | null>(null);
  const { error, run } = useAction();
  // Several change events can arrive together: keep one request in flight and only the newest answer.
  const latest = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const load = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const n = ++latest.current;
      void run(async () => { const next = await api.session(id); if (n === latest.current) setS(next); });
    }, 120);
  };
  const online = useLive((changed) => { if (!changed || changed === id) load(); });
  useEffect(() => { load(); return () => clearTimeout(timer.current); }, [id]);
  const rec = useRecording(id, s, setS);
  const [chambers, setChambers] = useState<Chambers>();
  useEffect(() => { void api.chambers().then(setChambers, () => {}); }, []);
  const seconds = useElapsed(rec.live);

  if (!s) return (<><TopBar online={online} /><main><Alert>{error}</Alert>{!error && <Skeleton />}</main></>);
  const open = s.status === 'OPEN';
  const mine = s.recordingDeviceId === deviceId();
  const failed = s.chunks.filter((c) => c.status === 'FAILED').length;
  const pending = s.chunks.filter((c) => c.status === 'PENDING').length;
  const state = s.recordingState;

  return (
    <>
      <TopBar online={online}>{open && s.chamber && chambers && chambers.items.length > 1 && <ChamberSelect label="Visit at" chambers={{ ...chambers, selected: s.chamber.id }} choose={(to) => void run(async () => setS(await api.setSessionChamber(id, to)))} />}</TopBar>
      <main>
        <Alert>{error || rec.error}</Alert>
        <div className={`recbar ${state === 'RECORDING' ? 'live' : ''}`}>
          {state === 'IDLE'
            ? <span className="badge muted">{open ? 'Not recording' : s.status.toLowerCase()}</span>
            : <span className={`badge ${state === 'RECORDING' ? 'danger' : 'warn'}`}><i className={`dot ${state === 'RECORDING' ? 'pulse' : ''}`} />{state === 'RECORDING' ? 'Recording' : 'Paused'} on {mine ? 'this device' : 'another device'}</span>}
          {rec.live && <span className="timer">{String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</span>}
          <span className="muted grow">{rec.caption ? <span className="caption" aria-live="off">{rec.caption.split(/\s+/).slice(-14).join(' ')}</span> : rec.live && 'Listening…'} {pending > 0 && `Transcribing ${pending} part${pending > 1 ? 's' : ''}…`} {rec.waiting > 0 && `${rec.waiting} waiting to upload`}</span>
          {open && (
            <>
              {!s.consentAt && <label style={{ margin: 0, display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={rec.consent} onChange={(e) => rec.setConsent(e.target.checked)} />Patient agreed to recording</label>}
              {(state === 'IDLE' || (mine && !rec.live)) && <button disabled={rec.busy || (!s.consentAt && !rec.consent)} onClick={() => rec.start('start')}>● {state === 'IDLE' ? 'Start recording' : 'Resume'}</button>}
              {state !== 'IDLE' && !mine && <button className="ghost" disabled={rec.busy} onClick={() => rec.start('takeover')}>Move recording here</button>}
              {rec.live && <button className="ghost" disabled={rec.busy} onClick={rec.pause}>Pause</button>}
              {state !== 'IDLE' && <button className="danger" disabled={rec.busy} onClick={rec.stop}>■ Stop</button>}
              <button className="ghost" disabled={rec.busy} onClick={() => setQuestion({ title: 'Close this consultation?', text: 'It becomes read-only. Unfinalized drafts can no longer be edited.', action: 'Close consultation', run: () => void run(async () => { await rec.stop(); setS(await api.closeSession(id, 'CLOSED')); }) })}>Close visit</button>
            </>
          )}
        </div>
        {(failed > 0 || s.aiError) && <div className="note" style={{ marginBottom: 14 }}>{s.aiError || `${failed} audio part(s) failed.`} <button className="ghost small" onClick={() => run(async () => setS(await api.retryChunks(id)))}>Retry</button></div>}
        <PatientBar session={s} onChange={setS} />
        <PrescriptionPanel session={s} onChange={setS} reload={load} transcript={<Transcript session={s} onChange={setS} caption={rec.caption} unsaved={rec.unsaved} live={rec.live} />} />
        <Confirm question={question} close={() => setQuestion(null)} />
      </main>
    </>
  );
}

const NEXT: Record<Speaker, Speaker> = { Doctor: 'Patient', Patient: '', '': 'Doctor' };

function Transcript({ session: s, onChange, caption, unsaved, live }: { session: Session; onChange: (s: Session) => void; caption: string; unsaved: string[]; live: boolean }) {
  const { error, run } = useAction();
  const [taught, setTaught] = useState(true);
  useEffect(() => { void api.voiceStatus().then((v) => setTaught(!v.installed || v.samples > 0), () => {}); }, []);
  const open = s.status === 'OPEN';
  return (
    <div className="card">
      <div className="card-head"><h2>Conversation</h2>{live && <span className="badge danger"><i className="dot pulse" />Live</span>}</div>
      <Alert>{error}</Alert>
      {!s.chunks.length && !caption && <div className="muted">Words appear here as you speak.</div>}
      <Follow text={`${s.chunks.length}${caption}`}>
        {s.chunks.map((c) => (c.status !== 'DONE'
          ? <p key={c.id} className="muted">{c.status === 'PENDING' ? c.text || 'Transcribing…' : 'This part failed.'}</p>
          : c.text.split('\n').map((line, i) => {
            const { speaker, text } = speakerOf(line);
            if (!text.trim()) return null;
            return (
              <div className="said" key={`${c.id}${i}`}>
                <button type="button" className={`who ${speaker}`} disabled={!open} title="Who said this? Click to change." aria-label={`Said by ${speaker || 'unknown'}. Change`} onClick={() => run(async () => onChange(await api.setSpeaker(s.id, c.id, i, line, NEXT[speaker])))}>{speaker || '?'}</button>
                <span>{text}</span>
              </div>
            );
          })))}
        {unsaved.map((t, i) => <p key={i}>{t}</p>)}
        {caption && <p className="livetext">{caption}<i className="cursor" /></p>}
      </Follow>
      {!taught && <div className="note">DocPress can tell your voice from the patient’s. <Link href="/settings/voice"><u>Teach it your voice</u></Link>, once.</div>}
    </div>
  );
}

/** Keeps the newest words in view, unless the doctor has scrolled up to read. */
function Follow({ text, children }: { text: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  useEffect(() => { const el = ref.current; if (el && stick.current) el.scrollTop = el.scrollHeight; }, [text]);
  return <div ref={ref} className="scroller" onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40; }}>{children}</div>;
}

function useElapsed(running: boolean) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [running]);
  return seconds;
}
