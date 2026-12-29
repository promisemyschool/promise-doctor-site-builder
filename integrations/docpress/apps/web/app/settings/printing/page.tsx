'use client';
import { LAYOUT_NUMBERS, LayoutNumber, PAPERS, PRINT_FIELDS, Paper, PrintLayout, defaultLayout, layoutProblem } from '@docpress/shared';
import { useEffect, useState } from 'react';
import { Alert, Skeleton, TopBar } from '../../../components/ui';
import { api, useAction } from '../../../lib/api';
import { printBlob } from '../../../lib/print';

export default function Printing() {
  const [l, setL] = useState<PrintLayout>();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const { error, run } = useAction();
  useEffect(() => { void run(async () => setL(await api.printLayout())); }, []);
  if (!l) return (<><TopBar><h2>Print setup</h2></TopBar><main className="narrow"><Alert>{error}</Alert>{!error && <Skeleton />}</main></>);

  const set = (patch: Partial<PrintLayout>) => { setMsg(''); setL({ ...l, ...patch }); };
  // A new paper size starts from positions that fit it.
  const reset = (mode: PrintLayout['mode'], paper: Paper, width?: number, height?: number) => set({ ...defaultLayout(mode, paper, width, height), tests: l.tests, fontSize: l.fontSize, show: l.show });
  const num = (k: LayoutNumber) => (
    <div key={k}><label htmlFor={k}>{LAYOUT_NUMBERS[k][0]}{k !== 'fontSize' && ' (mm)'}</label>
      <input id={k} type="number" step="0.5" min={LAYOUT_NUMBERS[k][1]} max={LAYOUT_NUMBERS[k][2]} value={Number.isNaN(l[k]) ? '' : l[k]} onChange={(e) => set({ [k]: e.target.valueAsNumber })} /></div>
  );
  const problem = layoutProblem(l);
  const pad = l.mode === 'pad';
  const save = (test: boolean) => run(async () => {
    setBusy(true);
    try {
      setL(await api.savePrintLayout(l));
      if (test) printBlob(await api.testPage());
      setMsg(test ? 'Saved. Print at "Actual size" (100%), then hold the page against your pad.' : 'Saved. Every print from web and phone now uses this.');
    } finally { setBusy(false); }
  });

  return (
    <>
      <TopBar><h2>Print setup</h2></TopBar>
      <main className="narrow">
        <Alert>{error}</Alert>
        {msg && <div className="note" role="status" style={{ marginBottom: 12 }}>{msg}</div>}
        <div className="split">
          <form onSubmit={(e) => { e.preventDefault(); void save(false); }}>
            <div className="card">
              <div className="card-head"><h2>Paper</h2></div>
              <div className="row" role="group" aria-label="Paper type" style={{ marginTop: 0 }}>
                <button type="button" aria-pressed={!pad} className={pad ? 'ghost' : ''} onClick={() => pad && reset('plain', l.paper, l.width, l.height)}>Plain paper</button>
                <button type="button" aria-pressed={pad} className={pad ? '' : 'ghost'} onClick={() => !pad && reset('pad', l.paper, l.width, l.height)}>My printed pad</button>
              </div>
              <p className="muted">{pad ? 'Your pad already has the header, so DocPress prints only the prescription, where you place it.' : 'DocPress prints your name and chamber at the top.'}</p>
              <label htmlFor="paper">Paper size</label>
              <select id="paper" value={l.paper} onChange={(e) => reset(l.mode, e.target.value as Paper, l.width, l.height)}>
                {Object.entries(PAPERS).map(([k, [w, h]]) => <option key={k} value={k}>{k} ({w} × {h} mm)</option>)}
                <option value="custom">Custom size</option>
              </select>
              <div className="grid2">{l.paper === 'custom' && <>{num('width')}{num('height')}</>}{num('fontSize')}</div>
            </div>
            <div className="card">
              <div className="card-head"><h2>Positions</h2></div>
              <p className="muted">Measure with a ruler from the edge of the paper.</p>
              {pad && <div className="grid2">{num('patientTop')}{num('patientLeft')}</div>}
              <div className="grid2">{pad && num('rxTop')}{num('rxLeft')}{num('rxWidth')}</div>
              <label htmlFor="tests">Complaints and tests</label>
              <select id="tests" value={l.tests} onChange={(e) => set({ tests: e.target.value as PrintLayout['tests'] })}>
                <option value="column">In their own column</option>
                <option value="below">Below the medicines</option>
              </select>
              {l.tests === 'column' && <div className="grid2">{pad && num('testsTop')}{num('testsLeft')}{num('testsWidth')}</div>}
              {pad && <>
                <div className="grid2">{num('nextTop')}{num('bottom')}</div>
                <p className="muted">A long prescription continues on more pages. Use the same pad for them, or set “Next pages” to about 15 for blank paper.</p>
              </>}
            </div>
            <div className="card">
              <div className="card-head"><h2>What to print</h2></div>
              <p className="muted">Turn off what your pad already has or you write by hand. This changes printing only; copies sent to patients are always complete.</p>
              <div className="grid2">{PRINT_FIELDS.map(([k, label]) => (
                <label key={k} style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" checked={l.show[k]} onChange={(e) => set({ show: { ...l.show, [k]: e.target.checked } })} />{label}</label>
              ))}</div>
            </div>
            <Alert>{problem}</Alert>
            <div className="row">
              <button disabled={busy || !!problem}>Save</button>
              <button type="button" className="ghost" disabled={busy || !!problem} onClick={() => save(true)}>{busy ? 'Working…' : 'Save and print a test page'}</button>
            </div>
          </form>
          <Preview l={l} />
        </div>
      </main>
    </>
  );
}

/** The first page to scale. */
function Preview({ l }: { l: PrintLayout }) {
  const pad = l.mode === 'pad';
  const x = (n: number) => `${(100 * n) / l.width}%`;
  const y = (n: number) => `${(100 * n) / l.height}%`;
  const box = (left: number, top: number, width: number, bottom: number): React.CSSProperties => ({ left: x(left), top: y(top), width: x(width), bottom: y(bottom) });
  const top = (n: number) => (pad ? n : 58);
  const bottom = pad ? l.bottom : 14;
  const patient = PRINT_FIELDS.slice(0, 7).filter(([k]) => l.show[k]).map(([, label]) => label).join(' · ');
  return (
    <div className="card" style={{ position: 'sticky', top: 72 }}>
      <div className="card-head"><h2>First page</h2><span className="muted">{l.width} × {l.height} mm</span></div>
      <div className="paper" style={{ aspectRatio: `${l.width} / ${l.height}` }}>
        <div className="head" style={{ height: y(pad ? l.patientTop : 38) }}>{pad ? 'Your printed header' : 'Your name and chamber'}</div>
        <div style={{ left: x(pad ? l.patientLeft : 14), right: x(14), top: y(pad ? l.patientTop : 42), fontSize: 10 }}>{patient || 'No patient line'}</div>
        <div className="area" style={box(l.rxLeft, top(l.rxTop), l.rxWidth, bottom)}>℞ Medicines{l.tests === 'below' && ', then tests'}</div>
        {l.tests === 'column' && <div className="area" style={box(l.testsLeft, top(l.testsTop), l.testsWidth, bottom)}>Complaints, tests</div>}
      </div>
    </div>
  );
}
