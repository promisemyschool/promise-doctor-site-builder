'use client';
import { ADVICE, COMPLAINTS, DOSES, DURATIONS, Doctor, FOLLOW_UPS, FREQUENCIES, INSTRUCTIONS, Medication, Patient, Prescription, PrescriptionContent, QuickPicks, RxTemplate, Session, addLines, emptyMedication, findings, isHeard, setFindings, hasLine, isDosePattern, lines, missingParts, prescriptionHtml, RoutedKey, isHeardMedicine } from '@docpress/shared';
import { useEffect, useRef, useState } from 'react';
import { Chips, FormList, ListBox, QuickMedicines, QuickRow, MedicineSearch, TestPicker, Vitals, medLine } from '../../../components/rx-parts';
import { Alert } from '../../../components/ui';
import { api, useAction } from '../../../lib/api';

type Edit = (f: (c: PrescriptionContent) => PrescriptionContent) => void;
type Lang = 'bn' | 'en';
const COMPLAINT_OPTIONS = COMPLAINTS.map(([n, bn]) => [n, `${n} · ${bn}`] as const);
const same = (a: Medication, b: Medication) => a.brand.toLowerCase() === b.brand.toLowerCase() && a.strength === b.strength && a.form === b.form;

/** The prescription, laid out like the paper it will be printed on. */
export function Maker({ c, edit, session, rx, tools, summary }: { c: PrescriptionContent; edit: Edit; session: Session; rx: Prescription; tools: React.ReactNode; summary: React.ReactNode }) {
  const [active, setActive] = useState(-1);
  const [seek, setSeek] = useState(false);
  const [quick, setQuick] = useState<QuickPicks>({ medicines: [], tests: [], advice: [], own: { tests: [], advice: [] }, moreTests: [] });
  const { error, run } = useAction();
  const keep = (kind: 'test' | 'advice') => (text: string) => void run(async () => { await api.addItem(kind, text); setQuick(await api.quick()); });
  const pin = (kind: 'test' | 'advice') => (x: { text: string; pinned: boolean }) => void run(async () => setQuick(await api.pin({ kind, text: x.text, pinned: !x.pinned })));
  const [lang, setLang] = useState<Lang>('bn');
  useEffect(() => { setLang(localStorage.getItem('rx.lang') === 'en' ? 'en' : 'bn'); void api.quick().then(setQuick, () => {}); }, []);
  const set = (patch: Partial<PrescriptionContent>) => edit((c) => ({ ...c, ...patch }));
  const setMed = (i: number, patch: Partial<Medication>) => edit((c) => ({ ...c, medications: c.medications.map((m, j) => (j === i ? { ...m, ...patch } : m)) }));
  const add = (m: Medication = emptyMedication()) => { setSeek(false); edit((c) => ({ ...c, medications: [...c.medications.filter((x) => x.brand.trim()), m] })); setActive(m.brand ? -1 : c.medications.filter((x) => x.brand.trim()).length); };
  const move = (i: number, by: number) => { edit((c) => { const list = [...c.medications]; const [m] = list.splice(i, 1); list.splice(i + by, 0, m); return { ...c, medications: list }; }); setActive(-1); };
  const heard = (k: RoutedKey) => (line: string) => isHeard(rx.heard, k, line);
  const suggested = (rx.heard?.possible ?? []).filter((d) => !hasLine(c.diagnosis, d.name));
  const p = session.patient;
  const pair = (items: readonly (readonly [string, string])[]) => items.map(([en, bn]) => (lang === 'bn' ? [bn, bn] : [en, en]) as [string, string]);
  const advice = [...quick.own.advice.map((a) => [a, a] as [string, string]), ...ADVICE.map(([en, bn]) => (lang === 'bn' ? [bn, bn] : [en, en]) as [string, string])];
  const left = (value: string) => (x: { text: string }) => !hasLine(value, x.text);
  return (
    <div className="sheet">
      <div className="sheet-head">
        <span className="grow muted">Entries in <span className="tag heard" style={{ padding: '2px 8px' }}>this colour</span> were filled in from the conversation. Please check them.</span>
        <div className="seg" role="group" aria-label="Language of the quick buttons">{(['bn', 'en'] as const).map((l) => <button type="button" key={l} aria-pressed={lang === l} className={lang === l ? 'on' : ''} onClick={() => { setLang(l); localStorage.setItem('rx.lang', l); }}>{l === 'bn' ? 'বাংলা' : 'English'}</button>)}</div>
        {tools}
      </div>
      <Alert>{error}</Alert>
      <div className="sheet-body">
        <div className="sheet-left">
          <section className="zone" aria-label="Case summary">
            <h2>Case summary</h2>
            {rx.heard?.gist && <p className="gist" aria-live="polite">{rx.heard.gist}</p>}
            <h3>Complaints</h3>
            <ListBox kind="complaints" label="Add a complaint" placeholder="Type or say a complaint" heard={heard('chiefComplaints')} value={c.chiefComplaints} change={(v) => set({ chiefComplaints: v })} options={COMPLAINT_OPTIONS} />
            {summary}
            <h3>On examination</h3>
            <Vitals value={c.examination} heard={heard('examination')} change={(v) => set({ examination: v })} />
            <textarea aria-label="Examination notes" placeholder="Other findings" value={findings(c.examination)} onChange={(e) => set({ examination: setFindings(c.examination, e.target.value) })} />
            <h3>Diagnosis</h3>
            <textarea aria-label="Diagnosis" className={heard('diagnosis')(c.diagnosis) ? 'filled' : ''} placeholder="Your diagnosis" value={c.diagnosis} onChange={(e) => set({ diagnosis: e.target.value })} />
            {suggested.length > 0 && <div className="consider" aria-live="polite"><b>Possible diagnosis</b> <span className="muted">from the conversation. Tap to use.</span>
              {suggested.map((d) => <button type="button" key={d.name} onClick={() => edit((c) => ({ ...c, diagnosis: addLines(c.diagnosis, [d.name]) }))}>＋ {d.name}<span className="muted">{d.why}</span></button>)}</div>}
          </section>
          <section className="zone" aria-label="Tests">
            <h2>Tests <span className="count">{lines(c.investigations).length || ''}</span></h2>
            <div style={{ height: 8 }} />
            <QuickRow label="Tests you often order" items={quick.tests.filter(left(c.investigations))} name={(x) => x.text} add={(x) => edit((c) => ({ ...c, investigations: addLines(c.investigations, [x.text]) }))} pin={pin('test')} />
            <TestPicker own={quick.own.tests} more={quick.moreTests} keep={keep('test')} value={c.investigations} heard={heard('investigations')} change={(v) => set({ investigations: v })} />
          </section>
        </div>
        <section className="sheet-right" aria-label="Prescription">
          <div className="rx-mark">℞</div>
          {c.medications.map((m, i) => (i === active
            ? <MedCard key={i} n={i + 1} m={m} seek={seek} pair={pair} set={(patch) => setMed(i, patch)} done={() => setActive(-1)} remove={() => { edit((c) => ({ ...c, medications: c.medications.filter((_, j) => j !== i) })); setActive(-1); }} next={() => add()} />
            : <MedRow key={i} n={i + 1} m={m} heard={isHeardMedicine(rx.heard, m)} warnings={warnings(m, i, c.medications, p?.allergies ?? '')} open={() => { setSeek(isHeardMedicine(rx.heard, m) && !m.form); setActive(i); }} up={i > 0 ? () => move(i, -1) : undefined} down={i < c.medications.length - 1 ? () => move(i, 1) : undefined} remove={() => { edit((c) => ({ ...c, medications: c.medications.filter((_, j) => j !== i) })); setActive(-1); }} />))}
          <button type="button" className="addmed" onClick={() => add()}>＋ Add medicine</button>
          <QuickMedicines items={quick.medicines} add={add} on={c.medications} pin={(medicine, pinned) => void run(async () => setQuick(await api.pin({ kind: 'medicine', medicine, pinned })))} />
          <h3>Advice</h3>
          <ListBox kind="advice" label="Add advice" placeholder="Type or say advice" heard={heard('advice')} value={c.advice} change={(v) => set({ advice: v })} options={advice} keep={keep('advice')} />
          <QuickRow label="Advice you often give" items={quick.advice.filter(left(c.advice))} name={(x) => x.text} add={(x) => edit((c) => ({ ...c, advice: addLines(c.advice, [x.text]) }))} pin={pin('advice')} />
          <Chips label="Common advice" items={advice.filter(([v]) => !hasLine(c.advice, v) && !quick.advice.some((x) => x.text.toLowerCase() === v.toLowerCase())).slice(0, 6)} isOn={() => false} pick={(v) => edit((c) => ({ ...c, advice: addLines(c.advice, [v]) }))} />
          <h3>Follow-up</h3>
          <input aria-label="Follow-up" data-voice="followUp" className={heard('followUp')(c.followUp) ? 'heard' : ''} placeholder="When to come back" value={c.followUp} onChange={(e) => set({ followUp: e.target.value })} />
          <Chips label="Common follow-up times" items={pair(FOLLOW_UPS)} isOn={(v) => c.followUp === v} pick={(v) => set({ followUp: c.followUp === v ? '' : v })} />
        </section>
      </div>
    </div>
  );
}

/** Name matches only: a reminder to look, not an interaction check. */
function warnings(m: Medication, i: number, all: Medication[], allergies: string): string[] {
  const out: string[] = [];
  const names = [m.brand, m.generic].map((s) => s.trim().toLowerCase()).filter((s) => s.length > 3);
  if (names.some((n) => allergies.toLowerCase().includes(n))) out.push('Listed in this patient’s allergies');
  if (all.some((x, j) => j < i && ((m.generic && x.generic.toLowerCase() === m.generic.toLowerCase()) || (m.brand && x.brand.toLowerCase() === m.brand.toLowerCase())))) out.push('Same medicine is already above');
  return out;
}

function MedRow({ n, m, open, up, down, remove, warnings, heard }: { heard: boolean; n: number; m: Medication; open: () => void; up?: () => void; down?: () => void; remove: () => void; warnings: string[] }) {
  const missing = missingParts(m);
  return (
    <div className={`medrow ${heard ? 'heard' : ''}`}>
      <button type="button" className="medmain" onClick={open} title="Edit">
        <span className="n">{n}.</span>
        <span className="grow"><b>{m.brand || 'New medicine'}</b> {m.strength} <span className="muted">{m.form}</span><span className="medline">{medLine(m)}</span>
          {heard && <span className="badge warn">Heard: check the name and dose</span>}
          {missing.length > 0 && <span className="badge warn">Needs {missing.join(', ').replace('brand', 'name')}</span>}
          {warnings.map((w) => <span key={w} className="badge danger">⚠ {w}</span>)}</span>
      </button>
      <span className="medtools">
        <button type="button" aria-label="Move up" disabled={!up} onClick={up}>↑</button><button type="button" aria-label="Move down" disabled={!down} onClick={down}>↓</button><button type="button" aria-label={`Remove ${m.brand}`} onClick={remove}>×</button>
      </span>
    </div>
  );
}

function MedCard({ n, m, set, done, remove, next, pair, seek }: { n: number; m: Medication; seek: boolean; set: (p: Partial<Medication>) => void; done: () => void; remove: () => void; next: () => void; pair: (i: readonly (readonly [string, string])[]) => [string, string][] }) {
  const freq = useRef<HTMLInputElement>(null);
  const missing = missingParts(m);
  const toggle = (k: keyof Medication) => (v: string) => set({ [k]: m[k] === v ? '' : v });
  const field = (k: 'dose' | 'frequency' | 'instructions' | 'duration', label: string, chips: readonly (readonly [string, string])[], placeholder: string) => (
    <div className="medfield"><label htmlFor={`med-${k}`}>{label}{missing.includes(k) && ' *'}</label>
      <input id={`med-${k}`} ref={k === 'frequency' ? freq : undefined} data-voice={k} placeholder={placeholder} value={m[k]} onChange={(e) => set({ [k]: e.target.value })} />
      <Chips label={label} items={chips} isOn={(v) => m[k] === v} pick={toggle(k)} /></div>
  );
  return (
    <div className="medcard">
      <div className="medtop"><span className="n">{n}.</span><div className="grow"><MedicineSearch keep={async () => { try { await api.addMedicine({ brand: m.brand.trim(), generic: m.generic, strength: m.strength, form: m.form }); return `✓ ${m.brand.trim()} ${m.strength} is in your list now.`; } catch (e) { return (e as Error).message; } }} seek={seek} autoFocus={!m.brand} value={m.brand} onType={(brand) => set({ brand })} onPick={(x) => { set({ brand: x.brand, generic: x.generic, strength: x.strength, form: x.form }); freq.current?.focus(); }} /></div></div>
      <details className="more" style={{ margin: '4px 0 0 26px' }}><summary>{[m.strength, m.form, m.generic].filter(Boolean).join(' · ') || 'Strength, form and generic'}</summary><div className="grid3">
        <div><label htmlFor="med-strength">Strength</label><input id="med-strength" value={m.strength} onChange={(e) => set({ strength: e.target.value })} /></div>
        <div><label htmlFor="med-form">Form</label><input id="med-form" list="forms" value={m.form} onChange={(e) => set({ form: e.target.value })} /><FormList /></div>
        <div><label htmlFor="med-generic">Generic</label><input id="med-generic" value={m.generic} onChange={(e) => set({ generic: e.target.value })} /></div>
      </div></details>
      <div className="grid2">
      {field('frequency', 'When (morning + noon + night)', FREQUENCIES.map((f) => [f, f] as const), '1+0+1 or 3 times daily')}
      {field('duration', 'How long', pair(DURATIONS), '7 days')}
      {field('dose', isDosePattern(m.frequency) ? 'How much (optional)' : 'How much', pair(DOSES), '1 tablet')}
      {field('instructions', 'How to take', pair(INSTRUCTIONS), 'After meal')}
      </div>
      <div className="row"><button type="button" onClick={done}>Done</button><button type="button" className="ghost" onClick={next}>Done, add another</button><span className="grow" /><button type="button" className="ghost" onClick={remove}>Remove</button></div>
    </div>
  );
}

/** Beside the sheet: templates, the last prescription and a live view of the paper. */
export function Assistant({ c, edit, session, rx, doctor }: { c: PrescriptionContent; edit: Edit; session: Session; rx: Prescription; doctor?: Doctor }) {
  return <div><Templates c={c} edit={edit} session={session} /><Paper rx={rx} c={c} session={session} doctor={doctor} /></div>;
}

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const merge = (c: PrescriptionContent, t: PrescriptionContent): PrescriptionContent => ({
  chiefComplaints: addLines(c.chiefComplaints, lines(t.chiefComplaints)), examination: c.examination || t.examination, diagnosis: addLines(c.diagnosis, lines(t.diagnosis)),
  investigations: addLines(c.investigations, lines(t.investigations)), advice: addLines(c.advice, lines(t.advice)), followUp: c.followUp || t.followUp,
  medications: [...c.medications, ...t.medications.filter((m) => !c.medications.some((x) => same(x, m)))],
});

function Templates({ c, edit, session }: { c: PrescriptionContent; edit: Edit; session: Session }) {
  const [list, setList] = useState<RxTemplate[]>([]);
  const [last, setLast] = useState<Prescription>();
  const [name, setName] = useState<string | null>(null);
  const { error, run } = useAction();
  useEffect(() => { void run(async () => setList(await api.templates())); }, []);
  useEffect(() => { if (session.patient) void run(async () => setLast((await api.history(session.patient!.id)).find((r) => r.sessionId !== session.id))); }, [session.patient?.id]);
  const exists = list.some((t) => t.name === name?.trim());
  return (
    <div className="card">
      <div className="card-head"><h2>Templates</h2>{name === null && <button type="button" className="ghost small" onClick={() => setName('')}>Save this one</button>}</div>
      <Alert>{error}</Alert>
      {name !== null && (
        <form onSubmit={(e) => { e.preventDefault(); void run(async () => { const { examination, ...rest } = c; await api.saveTemplate(name, { ...rest, examination: '' }); setList(await api.templates()); setName(null); }); }}>
          <input autoFocus required maxLength={80} aria-label="Template name" placeholder="Name, such as Common cold" value={name} onChange={(e) => setName(e.target.value)} />
          <div className="row"><button className="small">{exists ? 'Replace' : 'Save'}</button><button type="button" className="ghost small" onClick={() => setName(null)}>Cancel</button></div>
          <div className="muted" style={{ marginTop: 6 }}>Readings are left out. Do not put patient names in it.</div>
        </form>
      )}
      {last && <button type="button" className="tpl" onClick={() => edit((c) => merge(c, { ...last.content, chiefComplaints: '', examination: '' }))}><b>↻ Repeat last prescription</b><span className="muted">{new Date(last.finalizedAt!).toLocaleDateString('en-GB')} · {last.content.medications.map((m) => m.brand).join(', ') || 'no medicines'}</span></button>}
      {list.map((t) => (
        <div className="tplrow" key={t.id}>
          <button type="button" className="tpl" onClick={() => edit((c) => merge(c, t.content))}><b>{t.name}</b><span className="muted">{[t.content.medications.length && count(t.content.medications.length, 'medicine'), lines(t.content.investigations).length && count(lines(t.content.investigations).length, 'test')].filter(Boolean).join(' · ') || 'Advice only'}</span></button>
          <button type="button" className="ghost small" aria-label={`Delete template ${t.name}`} onClick={() => { if (confirm(`Delete the template "${t.name}"?`)) void run(async () => { await api.deleteTemplate(t.id); setList(list.filter((x) => x.id !== t.id)); }); }}>×</button>
        </div>
      ))}
      {!list.length && !last && name === null && <div className="muted">Save a prescription you write often, then add it here with one tap.</div>}
    </div>
  );
}

const NOBODY: Patient = { id: '', name: '', phone: '', email: '', age: null, gender: '', weightKg: null, allergies: '', conditions: '', medications: '' };

/** The patient copy as it will look, updated while writing. */
function Paper({ rx, c, session, doctor }: { rx: Prescription; c: PrescriptionContent; session: Session; doctor?: Doctor }) {
  const [html, setHtml] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!doctor) return;
    const t = setTimeout(() => setHtml(prescriptionHtml({ ...rx, content: { ...c, medications: c.medications.filter((m) => m.brand.trim()) }, snapshot: { doctor: { ...doctor, chamberName: session.chamber?.name ?? '', chamberAddress: session.chamber?.address ?? '', phone: session.chamber?.phone || doctor.phone }, patient: session.patient ?? NOBODY } }).replace('<body>', '<body style="padding:14mm 0;background:#fff">')), 400);
    return () => clearTimeout(t);
  }, [c, doctor, session.patient, session.chamber, rx.version]);
  return (
    <div className="card">
      <div className="card-head"><h2>Preview</h2><button type="button" className="ghost small" onClick={() => dialog.current?.showModal()}>Enlarge</button></div>
      <div className="mini"><iframe title="Prescription preview" sandbox="" tabIndex={-1} srcDoc={html} /></div>
      <dialog ref={dialog} className="big" aria-label="Prescription preview"><div className="row" style={{ marginTop: 0, justifyContent: 'flex-end' }}><button type="button" className="ghost" onClick={() => dialog.current?.close()}>Close</button></div><iframe title="Large prescription preview" sandbox="" srcDoc={html} /></dialog>
    </div>
  );
}
