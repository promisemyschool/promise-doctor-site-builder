'use client';
import { CatalogState, Medicine, MedicineInput, OwnItem, OwnItems } from '@docpress/shared';
import { useEffect, useState } from 'react';
import { Alert, Confirm, Question, Skeleton, TopBar, useDebounced } from '../../../components/ui';
import { FormList } from '../../../components/rx-parts';
import { api, useAction } from '../../../lib/api';

const EMPTY: MedicineInput = { brand: '', generic: '', strength: '', form: '' };

/** What the doctor added, which nobody else sees, and the state of the shared list. */
export default function MyItems() {
  const [items, setItems] = useState<OwnItems>();
  const [state, setState] = useState<CatalogState>();
  const [q, setQ] = useState('');
  const query = useDebounced(q);
  const [msg, setMsg] = useState('');
  const [question, setQuestion] = useState<Question | null>(null);
  const { error, run } = useAction();
  const load = async () => setItems(await api.ownItems(query));
  useEffect(() => { void run(load); }, [query]);
  useEffect(() => { void api.catalog().then(setState, () => {}); }, []);
  const act = (job: () => Promise<unknown>, done = '') => run(async () => { setMsg(''); await job(); await load(); setMsg(done); return true; });
  const remove = (name: string, job: () => Promise<unknown>) => setQuestion({ title: `Remove “${name}”?`, text: 'It is taken off your list. Prescriptions already written stay as they are.', action: 'Remove', danger: true, run: () => void act(job) });
  return (
    <>
      <TopBar><h2>My medicines, tests and advice</h2></TopBar>
      <main className="narrow">
        <p className="muted" style={{ marginTop: 0 }}>Only you see what you add here. It comes first when you search, on every device.</p>
        <Alert>{error}</Alert>
        {msg && <div className="note" role="status" style={{ marginBottom: 12 }}>{msg}</div>}
        <input type="search" aria-label="Search my list" placeholder="Search my list" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 14 }} />
        {!items && !error && <Skeleton />}
        {items && (
          <>
            <div className="card">
              <div className="card-head"><h2>Medicines</h2><span className="muted">{items.medicineTotal || ''}</span></div>
              {items.medicines.map((m) => <MedicineRow key={m.id} m={m} save={(b) => act(() => api.editMedicine(m.id, b))} remove={() => remove(`${m.brand} ${m.strength}`.trim(), () => api.deleteMedicine(m.id))} />)}
              {items.medicines.length === 100 && <p className="muted">Search to see the rest.</p>}
              <MedicineForm label="Add medicine" save={(b) => act(() => api.addMedicine(b), `${b.brand} added.`)} />
              <details className="more"><summary>＋ Import many from a file</summary>
                <p className="muted">CSV with the header: brand,generic,strength,form,manufacturer. Import only a list you are allowed to use.</p>
                <input type="file" aria-label="Medicine CSV file" accept=".csv,text/csv" onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void run(async () => { const r = await api.importMedicines(await f.text()); await load(); setMsg(`Imported ${r.added} medicines, skipped ${r.skipped}.`); });
                  e.target.value = '';
                }} />
              </details>
            </div>
            {([['test', 'Tests', 'Test name'], ['advice', 'Advice', 'Advice, in Bangla or English']] as const).map(([kind, title, hint]) => (
              <div className="card" key={kind}>
                <div className="card-head"><h2>{title}</h2></div>
                {(kind === 'test' ? items.tests : items.advice).map((i) => <TextRow key={i.id} i={i} save={(text) => act(() => api.editItem(i.id, text))} remove={() => remove(i.text, () => api.deleteItem(i.id))} />)}
                <form className="row" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget; const text = String(new FormData(form).get('t')).trim(); void act(() => api.addItem(kind, text), 'Added.').then((ok) => { if (ok) form.reset(); }); }}>
                  <input name="t" className="grow" style={{ width: 'auto' }} required maxLength={300} aria-label={hint} placeholder={hint} /><button>Add</button>
                </form>
              </div>
            ))}
          </>
        )}
        {state && (
          <div className="card">
            <div className="card-head"><h2>Shared list</h2>{state.connected && <span className={`badge ${state.failed ? 'warn' : 'ok'}`}>{state.failed ? 'Using the saved copy' : 'Medireviewz connected'}</span>}</div>
            <p className="muted" style={{ margin: 0 }}>{state.medicines.toLocaleString()} medicines and {state.tests.toLocaleString()} tests{state.updatedAt && ` from Medireviewz, last copied ${new Date(state.updatedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`}. {state.connected ? 'Searches ask Medireviewz first. Nothing about you or your patients is sent.' : 'Medireviewz is not connected on this server.'}</p>
          </div>
        )}
        <Confirm question={question} close={() => setQuestion(null)} />
      </main>
    </>
  );
}

function MedicineForm({ start = EMPTY, label, save, cancel }: { start?: MedicineInput; label: string; save: (b: MedicineInput) => Promise<boolean | undefined>; cancel?: () => void }) {
  const [v, setV] = useState(start);
  const set = (k: keyof MedicineInput) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  return (
    <form onSubmit={(e) => { e.preventDefault(); void save(v).then((ok) => { if (ok) { setV(EMPTY); cancel?.(); } }); }}>
      <div className="grid4">
        <input required maxLength={120} aria-label="Medicine name" placeholder="Name" value={v.brand} onChange={set('brand')} />
        <input maxLength={120} aria-label="Strength" placeholder="Strength, 500 mg" value={v.strength} onChange={set('strength')} />
        <input maxLength={60} aria-label="Form" placeholder="Form, Tablet" list="forms" value={v.form} onChange={set('form')} /><FormList />
        <input maxLength={200} aria-label="Generic" placeholder="Generic" value={v.generic} onChange={set('generic')} />
      </div>
      <div className="row"><button className={cancel ? 'small' : ''}>{label}</button>{cancel && <button type="button" className="ghost small" onClick={cancel}>Cancel</button>}</div>
    </form>
  );
}

function MedicineRow({ m, save, remove }: { m: Medicine; save: (b: MedicineInput) => Promise<boolean | undefined>; remove: () => void }) {
  const [edit, setEdit] = useState(false);
  if (edit) return <div className="setrow"><div className="grow"><MedicineForm start={{ brand: m.brand, generic: m.generic, strength: m.strength, form: m.form }} label="Save" save={save} cancel={() => setEdit(false)} /></div></div>;
  return <div className="setrow"><span className="grow"><b>{m.brand}</b> {m.strength} <span className="muted">{[m.form, m.generic].filter(Boolean).join(' · ')}</span></span><button type="button" className="ghost small" onClick={() => setEdit(true)}>Edit</button><button type="button" className="ghost small" onClick={remove}>Remove</button></div>;
}

function TextRow({ i, save, remove }: { i: OwnItem; save: (text: string) => Promise<boolean | undefined>; remove: () => void }) {
  const [edit, setEdit] = useState(false);
  if (edit) return <form className="setrow" onSubmit={(e) => { e.preventDefault(); void save(String(new FormData(e.currentTarget).get('t')).trim()).then((ok) => { if (ok) setEdit(false); }); }}><input name="t" className="grow" style={{ width: 'auto' }} required maxLength={300} autoFocus aria-label="Text" defaultValue={i.text} /><button className="small">Save</button><button type="button" className="ghost small" onClick={() => setEdit(false)}>Cancel</button></form>;
  return <div className="setrow"><span className="grow">{i.text}</span><button type="button" className="ghost small" onClick={() => setEdit(true)}>Edit</button><button type="button" className="ghost small" onClick={remove}>Remove</button></div>;
}
