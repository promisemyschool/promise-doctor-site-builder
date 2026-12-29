'use client';
import { Patient, PatientAuto, PatientInput, Prescription, Session, fillPatient } from '@docpress/shared';
import { useEffect, useState } from 'react';
import { Alert, Avatar } from '../../../components/ui';
import { api, useAction } from '../../../lib/api';

const blank: PatientInput = { name: '', phone: '', email: '', age: null, gender: '', weightKg: null, allergies: '', conditions: '', medications: '' };
const MORE = [['email', 'Email'], ['conditions', 'Existing conditions'], ['medications', 'Current medicines']] as const;

/** Who the visit is for, in one line. Rarely needed details stay folded. */
export function PatientBar({ session, onChange }: { session: Session; onChange: (s: Session) => void }) {
  const [form, setForm] = useState<PatientInput>(blank);
  const [editing, setEditing] = useState(false);
  const [details, setDetails] = useState(false);
  const [history, setHistory] = useState<Prescription[]>([]);
  const [matches, setMatches] = useState<Patient[]>([]);
  const { error, run } = useAction();
  const p = session.patient;
  const open = session.status === 'OPEN';
  // Details said in the visit fill the form as they are heard.
  const heard = session.prescriptions[0]?.heard?.patient;
  const [auto, setAuto] = useState<PatientAuto>({});
  useEffect(() => {
    if (p || !open) return;
    const r = fillPatient(form, auto, heard);
    if (r) { setForm(r.form); setAuto(r.auto); }
  }, [JSON.stringify(heard), p?.id, open]);
  const isHeard = (k: keyof PatientAuto) => !p && auto[k] !== undefined && form[k] === auto[k];
  const unsaved = (Object.keys(auto) as (keyof PatientAuto)[]).some(isHeard);
  /** For a patient chosen earlier, only what is still blank can be added. */
  const blanks = p && heard ? Object.fromEntries((['age', 'gender', 'phone', 'weightKg'] as const).filter((k) => heard[k] && !p[k]).map((k) => [k, heard[k]])) as Partial<PatientInput> : {};

  useEffect(() => { if (p) void run(async () => setHistory(await api.history(p.id))); }, [p?.id, session.prescriptions.filter((r) => r.status === 'FINALIZED').length]);
  useEffect(() => {
    const q = form.phone.length >= 6 ? form.phone : form.name.length >= 3 ? form.name : '';
    if (p || !q) return setMatches([]);
    const t = setTimeout(() => void run(async () => setMatches(await api.patients(q))), 300);
    return () => clearTimeout(t);
  }, [form.name, form.phone]);

  const save = () => run(async () => {
    if (p) { await api.updatePatient(p.id, form); onChange(await api.session(session.id)); }
    else onChange(await api.setPatient(session.id, (await api.createPatient(form)).id));
    setEditing(false);
  });

  const text = (k: 'name' | 'phone' | 'allergies' | 'email' | 'conditions' | 'medications', l: string) => (
    <div key={k}><label htmlFor={`p-${k}`}>{l}</label><input id={`p-${k}`} data-voice={k === 'phone' ? 'phone' : k === 'conditions' ? 'history' : undefined} type={k === 'email' ? 'email' : 'text'} required={k === 'name'} className={(k === 'name' || k === 'phone') && isHeard(k) ? 'heard' : ''} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></div>
  );
  const number = (k: 'age' | 'weightKg', l: string) => <div><label htmlFor={`p-${k}`}>{l}</label><input id={`p-${k}`} type="number" className={isHeard(k) ? 'heard' : ''} min="0" step={k === 'age' ? 1 : 0.1} value={form[k] ?? ''} onChange={(e) => setForm({ ...form, [k]: e.target.value === '' ? null : Number(e.target.value) })} /></div>;

  return (
    <div className="card patientbar">
      <Alert>{error}</Alert>
      {p && !editing && (
        <>
          <div className="patientline">
            <Avatar name={p.name} />
            <span className="grow"><b className="pname">{p.name}</b> <span className="muted">{[p.age != null && `${p.age} years`, p.gender, p.weightKg && `${p.weightKg} kg`, p.phone].filter(Boolean).join(' · ')}</span></span>
            {p.allergies && <span className="badge danger">⚠ Allergies: {p.allergies}</span>}
            <button type="button" className="ghost small" aria-expanded={details} onClick={() => setDetails(!details)}>{details ? 'Hide' : `Details${history.length ? ` · ${history.length} earlier` : ''}`}</button>
            {open && <button type="button" className="ghost small" onClick={() => { const { id, ...rest } = p; setForm(rest); setEditing(true); }}>Edit</button>}
          </div>
          {open && Object.keys(blanks).length > 0 && <div className="note">Heard: <b>{[blanks.age && `${blanks.age} years`, blanks.gender, blanks.weightKg && `${blanks.weightKg} kg`, blanks.phone].filter(Boolean).join(', ')}</b> <button type="button" className="small" onClick={() => run(async () => { await api.updatePatient(p.id, blanks); onChange(await api.session(session.id)); })}>Add to patient</button></div>}
          {details && (
            <div style={{ marginTop: 10 }}>
              {p.conditions && <p>Conditions: {p.conditions}</p>}
              {p.medications && <p>Medicines: {p.medications}</p>}
              {p.email && <p>Email: {p.email}</p>}
              <label>Previous prescriptions</label>
              {!history.length && <div className="muted">None.</div>}
              {history.map((r) => (
                <details key={r.id}>
                  <summary>{new Date(r.finalizedAt!).toLocaleDateString('en-GB')} {r.content.diagnosis}</summary>
                  {r.content.medications.map((m, i) => (<div className="muted" key={i}>{[`${m.brand} ${m.strength}`, m.dose, m.frequency, m.duration].filter(Boolean).join(' · ')}</div>))}
                </details>
              ))}
            </div>
          )}
        </>
      )}
      {!p && !open && <span className="muted">No patient was added.</span>}
      {(!p || editing) && open && (
        <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
          {unsaved && <div className="muted" style={{ marginBottom: 6 }}><span className="tag heard" style={{ padding: '2px 8px' }}>Heard in the visit</span> Check the details, then save the patient.</div>}
          <div className="patientform">
            {text('name', 'Patient name')}
            {number('age', 'Age')}
            <div><label htmlFor="p-gender">Gender</label><select id="p-gender" className={isHeard('gender') ? 'heard' : ''} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>{['', 'Male', 'Female', 'Other', ...(['', 'Male', 'Female', 'Other'].includes(form.gender) ? [] : [form.gender])].map((g) => <option key={g} value={g}>{g || '–'}</option>)}</select></div>
            {text('phone', 'Phone')}
            {text('allergies', 'Allergies')}
          </div>
          <details className="more"><summary>＋ Weight, email, conditions, current medicines</summary><div className="grid2">{number('weightKg', 'Weight (kg)')}{MORE.map(([k, l]) => text(k, l))}</div></details>
          {matches.length > 0 && (
            <div className="note">Already registered?<div className="menu list">
              {matches.slice(0, 4).map((m) => (<button type="button" key={m.id} onClick={() => run(async () => onChange(await api.setPatient(session.id, m.id)))}>{m.name} · {m.phone}</button>))}
              </div>
            </div>
          )}
          <div className="row">
            <button>Save patient</button>
            {editing && <button type="button" className="ghost" onClick={() => setEditing(false)}>Cancel</button>}
          </div>
        </form>
      )}
    </div>
  );
}
