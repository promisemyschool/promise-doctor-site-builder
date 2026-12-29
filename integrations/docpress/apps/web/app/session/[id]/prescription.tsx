'use client';
import { Doctor, Engine, PRESCRIPTION_TEXT, Prescription, PrescriptionContent, ROUTED, ReadProposal, Session, VoiceProposal, applyProposal, initialChoices, isHeard, isHeardMedicine, lines, mergeContent, strengthDiffers } from '@docpress/shared';
import { useEffect, useRef, useState } from 'react';
import { Alert, Confirm, Question } from '../../../components/ui';
import { api, useAction } from '../../../lib/api';
import { Assistant, Maker } from './maker';
import { RxActions } from '../../../components/rx-actions';
import { SegmentRecorder } from '../../../lib/recorder';
import { shrinkPhoto } from '../../../lib/photo';
import { SummaryFields } from './summary';

/** Case summary, tests and prescription on one sheet, with the conversation beside it. */
export function PrescriptionPanel({ session, onChange, reload, transcript }: { session: Session; onChange: (s: Session) => void; reload: () => void; transcript: React.ReactNode }) {
  const latest = session.prescriptions.at(-1);
  const open = session.status === 'OPEN';
  const { error, run } = useAction();
  const create = () => run(async () => { await api.createPrescription(session.id); reload(); });
  // The sheet is ready from the start, so nothing has to be opened first.
  useEffect(() => { if (open && !latest) void create(); }, [open, !latest]);
  const done = session.prescriptions.filter((r) => r.status === 'FINALIZED').reverse();
  const summary = <SummaryFields session={session} onChange={onChange} reload={reload} />;
  const finished = done.length > 0 && (
    <div className="card">
      <div className="card-head"><h2>Finalized</h2>{latest?.status === 'FINALIZED' && open && <button className="ghost" onClick={create}>Amend</button>}</div>
      {done.map((r) => (<div key={r.id} style={{ marginBottom: 14 }}><b>Version {r.version}</b> <span className="muted">{new Date(r.finalizedAt!).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}{r.content.medications.length > 0 && ` · ${r.content.medications.map((m) => m.brand).join(', ')}`}</span><RxActions rx={r} patient={session.patient} /></div>))}
    </div>
  );
  if (latest?.status === 'DRAFT' && open) return <><Alert>{error}</Alert><Editor key={latest.id} rx={latest} session={session} reload={reload} summary={summary} transcript={transcript} finished={finished} /></>;
  return (
    <>
      <Alert>{error}</Alert>
      <div className="visit">
        <div>
          {finished || (!open && <div className="card muted">No prescription was finalized.</div>)}
          <div className="card sheet-like"><div className="card-head"><h2>Case summary</h2></div>{summary}</div>
        </div>
        <aside>{transcript}</aside>
      </div>
    </>
  );
}

function Editor({ rx, session, reload, summary, transcript, finished }: { rx: Prescription; session: Session; reload: () => void; summary: React.ReactNode; transcript: React.ReactNode; finished: React.ReactNode }) {
  const [doctor, setDoctor] = useState<Doctor>();
  useEffect(() => { const load = () => void api.me().then(setDoctor, () => {}); load(); addEventListener('focus', load); return () => removeEventListener('focus', load); }, []);
  const [c, setC] = useState<PrescriptionContent>(rx.content);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [question, setQuestion] = useState<Question | null>(null);
  const { error, run } = useAction();
  // Refs so that an autosave never races an explicit save or finalize.
  const current = useRef(c);
  const revision = useRef(rx.revision);
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  /** The last content both sides agreed on, for joining changes. */
  const agreed = useRef(rx.content);
  const [conflict, setConflict] = useState(0);
  const stale = dirty && conflict === rx.revision;

  const adopt = () => { current.current = agreed.current = rx.content; revision.current = rx.revision; setC(rx.content); setConflict(0); setDirty(false); };
  // Speech and other devices write here too. Their changes are joined with unsaved ones, unless both touched the same thing.
  useEffect(() => {
    if (saving || rx.revision <= revision.current) return;
    if (!dirty) return adopt();
    const joined = mergeContent(agreed.current, current.current, rx.content);
    if (!joined) return setConflict(rx.revision);
    agreed.current = rx.content;
    revision.current = rx.revision;
    current.current = joined;
    setC(joined);
    setConflict(0);
  }, [rx.revision, dirty, saving]);

  const edit = (next: (c: PrescriptionContent) => PrescriptionContent) => {
    current.current = next(current.current);
    setC(current.current);
    setDirty(true);
  };
  const save = () => {
    const next = chain.current.then(async () => {
      const sent = current.current;
      setSaving(true);
      try {
        const saved = await api.savePrescription(rx.id, sent, revision.current);
        revision.current = saved.revision;
        agreed.current = sent;
        if (current.current === sent) setDirty(false);
        reload();
        return saved.revision;
      } catch (e) {
        // Something was written in between: fetch it, join, and save again.
        if ((e as { status?: number }).status === 409) reload();
        throw e;
      } finally {
        setSaving(false);
      }
    });
    chain.current = next.catch(() => {});
    return next;
  };

  useEffect(() => {
    if (!dirty || stale) return;
    const t = setTimeout(() => void run(async () => { try { await save(); } catch (e) { if ((e as { status?: number }).status !== 409) throw e; } }), 1500);
    return () => clearTimeout(t);
  }, [c, dirty, stale]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);

  const unchecked = ROUTED.flatMap((k) => (k === 'diagnosis' || k === 'followUp' ? [c[k]] : lines(c[k])).filter((l) => l && isHeard(rx.heard, k, l))).concat(c.medications.filter((m) => isHeardMedicine(rx.heard, m)).map((m) => [m.brand, m.strength, m.frequency, m.duration].filter(Boolean).join(' ')));
  const finalize = () => run(async () => {
    await chain.current;
    const ready = dirty ? await save() : revision.current;
    setQuestion({ title: 'Approve and finalize?', text: `Check the patient, medicines and doses. It cannot be edited afterwards.${unchecked.length ? ` Filled in from the conversation: ${unchecked.join(', ')}.` : ''}`, action: 'Finalize', run: () => void run(async () => { await api.finalize(rx.id, ready); reload(); }) });
  });

  return (
    <div className="visit">
      <div>
        <Alert>{error}</Alert>
        {stale && <div className="note" style={{ marginBottom: 12 }}>The same part was changed on another device. <button className="ghost small" onClick={adopt}>Discard my changes and load theirs</button></div>}
        <Maker c={c} edit={edit} session={session} rx={rx} summary={summary} tools={<><FromPhoto session={session} engine={doctor?.engine} apply={edit} /><Dictate rxId={rx.id} apply={edit} /></>} />
        <div className="makerbar">
          <span className="muted grow" role="status">{saving ? 'Saving…' : dirty ? 'Unsaved changes' : '✓ Draft saved'}{rx.version > 1 && ` · version ${rx.version}`}</span>
          {!session.patient && <span className="muted hide-sm">Add the patient to finalize</span>}
          <button disabled={stale || !session.patient} onClick={finalize}>Approve &amp; finalize</button>
        </div>
        {finished}
      </div>
      <aside className="assist"><div>{transcript}</div><Assistant c={c} edit={edit} session={session} rx={rx} doctor={doctor} /></aside>
      <Confirm question={question} close={() => setQuestion(null)} />
    </div>
  );
}

/** Fills the sheet from a photo of an earlier prescription, after the doctor has checked it. */
function FromPhoto({ session, engine, apply }: { session: Session; engine?: Engine; apply: (f: (c: PrescriptionContent) => PrescriptionContent) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState('');
  const [found, setFound] = useState<ReadProposal>();
  const { error, run } = useAction();
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);
  const read = async (file: File) => {
    setAsking(false); setBusy(true); setFound(undefined); setPhoto('');
    await run(async () => {
      const small = await shrinkPhoto(file);
      setPhoto(URL.createObjectURL(small));
      const form = new FormData();
      form.append('photo', small, 'photo.jpg');
      setFound(await api.readPrescription(session.id, form));
    });
    setBusy(false);
  };
  return (
    <div className="dictate">
      <button type="button" className="ghost" disabled={busy || !engine} onClick={() => setAsking(!asking)}>{busy ? 'Reading the photo…' : '📷 Old prescription'}</button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden aria-label="Photo of a prescription" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void read(f); }} />
      {asking && <div className="note">{engine === 'gemini' ? <>The photo is <b>sent to Google</b> to be read. It handles handwriting best. Cover the patient’s name if you do not want to send it, or switch to Free.</> : <>The photo is read <b>on your own server</b> and goes nowhere else. Printed text works well; handwriting often does not.</>}<div className="row"><button type="button" onClick={() => input.current?.click()}>Choose a photo</button><button type="button" className="ghost" onClick={() => setAsking(false)}>Cancel</button></div></div>}
      {error && <Alert>{error}</Alert>}
      {found && <Proposal key={found.heard} p={found} photo={photo} apply={apply} done={() => { setFound(undefined); setPhoto(''); }} />}
    </div>
  );
}

function Dictate({ rxId, apply }: { rxId: string; apply: (f: (c: PrescriptionContent) => PrescriptionContent) => void }) {
  const rec = useRef<SegmentRecorder | null>(null);
  const [state, setState] = useState<'idle' | 'recording' | 'working'>('idle');
  const [proposal, setProposal] = useState<VoiceProposal>();
  const { error, run } = useAction();
  useEffect(() => () => { void rec.current?.close(); }, []);

  const toggle = () => run(async () => {
    if (state === 'idle') {
      let blob: Blob | undefined;
      const r = await SegmentRecorder.create(0, (b) => { blob = b; });
      r.start();
      rec.current = Object.assign(r, { take: () => blob });
      setState('recording');
      return;
    }
    const r = rec.current as SegmentRecorder & { take: () => Blob | undefined };
    setState('working');
    try {
      await r.close();
      rec.current = null;
      const blob = r.take();
      if (!blob) throw new Error('Nothing was recorded.');
      const form = new FormData();
      form.append('audio', blob, 'dictation');
      setProposal(await api.voice(rxId, form));
    } finally {
      setState('idle');
    }
  });

  return (
    <div className="dictate">
      <button type="button" className={state === 'recording' ? 'danger' : 'ghost'} disabled={state === 'working'} onClick={toggle}>
        {state === 'idle' ? '🎤 Dictate all' : state === 'recording' ? '■ Finish dictation' : 'Processing…'}
      </button>
      {error && <Alert>{error}</Alert>}
      {proposal && <Proposal key={proposal.heard} p={proposal} apply={apply} done={() => setProposal(undefined)} />}
    </div>
  );
}

/** What was heard or read, for the doctor to check, choose medicines and accept. */
function Proposal({ p, photo, apply, done }: { p: VoiceProposal | ReadProposal; photo?: string; apply: (f: (c: PrescriptionContent) => PrescriptionContent) => void; done: () => void }) {
  const read = 'readBy' in p ? p : null;
  const [choice, setChoice] = useState(() => initialChoices(p));
  const [use, setUse] = useState<boolean[]>(p.medications.map(() => true));
  const [skip, setSkip] = useState<string[]>([]);
  const unresolved = p.medications.filter((_, i) => use[i] && choice[i] === -2).length;
  const accept = () => {
    const kept = { ...p };
    for (const [k] of PRESCRIPTION_TEXT) if (skip.includes(k)) kept[k] = '';
    apply((c) => applyProposal(c, kept, choice, use));
    done();
  };
  return (
    <div className="note">
      {read ? <><b>Read from the photo.</b> Check every line against the paper{[read.doctorName, read.date].filter(Boolean).length > 0 && <span className="muted"> ({[read.doctorName, read.date].filter(Boolean).join(', ')})</span>}.</> : <><b>Heard:</b> {p.heard || 'nothing recognised'}</>}
      {!read && p.engine === 'local' && <div className="alert" style={{ marginTop: 6 }}>Free mode often mishears medicine names. Check each one.</div>}
      {photo && <div style={{ margin: '10px 0' }}><a href={photo} target="_blank" rel="noreferrer" title="Open full size"><img className="photo" src={photo} alt="The prescription being read" /></a></div>}
      {PRESCRIPTION_TEXT.map(([k, l]) => p[k] && <label className="choice" key={k} style={{ color: 'inherit', fontSize: 14, fontWeight: 400 }}><input type="checkbox" checked={!skip.includes(k)} onChange={() => setSkip(skip.includes(k) ? skip.filter((x) => x !== k) : [...skip, k])} /> <b>{l}:</b> {lines(p[k]).join(', ')}</label>)}
      {p.medications.map((m, i) => (
        <div className="choice" key={i}>
          <label style={{ color: 'inherit', fontSize: 14 }}><input type="checkbox" checked={use[i]} onChange={(e) => setUse(use.map((u, j) => (j === i ? e.target.checked : u)))} /> {m.brand || m.spoken} <span style={{ fontWeight: 400 }}>{[m.strength, m.dose, m.frequency || '⚠ no dosing read', m.duration, m.instructions].filter(Boolean).join(' · ')}</span></label>
          {read && <div className="muted">On the paper: {m.spoken}</div>}
          {m.candidates.length === 0
            ? <div className="muted">⚠ Not in your medicine list. Check the spelling.</div>
            : <select aria-label={`Medicine for ${m.brand}`} value={choice[i]} onChange={(e) => setChoice(choice.map((v, j) => (j === i ? Number(e.target.value) : v)))}>
                <option value={-2} disabled>Choose the medicine…</option>
                {m.candidates.map((x, n) => (<option key={x.id} value={n}>{x.brand} {x.strength} {x.form}{x.isSample ? ' (sample)' : ''}</option>))}
                <option value={-1}>None of these: keep “{m.brand}”</option>
              </select>}
          {m.candidates[choice[i]] && strengthDiffers(m.strength, m.candidates[choice[i]].strength) && <div className="alert" style={{ marginTop: 6, marginBottom: 0 }}>{read ? 'The paper says' : 'You said'} {m.strength}, but this product is {m.candidates[choice[i]].strength}. The product strength will be used: check the dose.</div>}
        </div>
      ))}
      {read && read.heard && <details className="more"><summary>All text that was read</summary><p style={{ whiteSpace: 'pre-wrap' }}>{read.heard}</p></details>}
      <div className="row">
        <button type="button" disabled={unresolved > 0} onClick={accept}>Add to draft</button>
        <button type="button" className="ghost" onClick={done}>Discard</button>
        {unresolved > 0 && <span className="muted">Choose {unresolved} medicine{unresolved > 1 ? 's' : ''} first</span>}
      </div>
    </div>
  );
}
