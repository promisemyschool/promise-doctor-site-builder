'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Alert, TopBar } from '../../../components/ui';
import { desktop, useAction } from '../../../lib/api';

interface Licences { items: { name: string; version: string; licence: string; text: number }[]; texts: string[] }

/** Desktop only. The list is made when the app is packed, from what is really inside it. */
export default function About() {
  const [about, setAbout] = useState<{ version: string; records: string }>();
  const [list, setList] = useState<Licences>();
  const [open, setOpen] = useState(-1);
  const { error, run } = useAction();
  useEffect(() => { void run(async () => {
    if (!desktop) return;
    setAbout(await desktop.about());
    const r = await fetch('/licences.json');
    if (!r.ok) throw new Error('The list of licences could not be opened.');
    setList(await r.json());
  }); }, []);
  return (
    <>
      <TopBar><h2>About</h2></TopBar>
      <main className="narrow">
        <Alert>{error}</Alert>
        {!desktop && <div className="card"><p>This page is for the desktop app. <Link href="/settings">Back to settings</Link></p></div>}
        {about && (
          <div className="card">
            <div className="card-head"><h2>DocPress {about.version}</h2><span className="muted">Trial: made-up patients only</span></div>
            <p>Your records are in <b style={{ overflowWrap: 'anywhere' }}>{about.records}</b>. They are encrypted. Do not move or change this folder. To copy your records, use <Link href="/settings#backup">Backup</Link>.</p>
            <h3>Updating</h3>
            <p className="muted">DocPress never looks for updates or changes itself. Back up, close DocPress, then open the new installer. Your records stay, and DocPress keeps a copy of them before an update changes how they are stored.</p>
          </div>
        )}
        {list && (
          <div className="card" id="licences">
            <div className="card-head"><h2>Open-source licences</h2><span className="muted">{list.items.length} parts</span></div>
            <p className="muted">DocPress is built with these. Choose one to read its licence.</p>
            <div className="row"><button type="button" className="ghost" onClick={() => void run(() => desktop!.browserLicences())}>Electron and Chromium</button></div>
            {list.items.map((x, i) => (
              <details key={i} onToggle={(e) => { if (e.currentTarget.open) setOpen(i); }}>
                <summary>{x.name} {x.version} <span className="muted">{x.licence}</span></summary>
                {open === i && <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontSize: 12 }}>{list.texts[x.text]}</pre>}
              </details>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
