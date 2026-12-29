'use client';
import { HistoryItem } from '@docpress/shared';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { RxActions } from '../../components/rx-actions';
import { Alert, Avatar, Skeleton, TopBar, useDebounced } from '../../components/ui';
import { api, useAction } from '../../lib/api';

const PAGE = 30;
const when = (d: string) => new Date(d).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
const STATUS = { SENT: ['Sent', 'ok'], LINK: ['Opened in WhatsApp', 'muted'], FAILED: ['Failed', 'danger'] } as const;

export default function History() {
  const [items, setItems] = useState<HistoryItem[]>();
  const [more, setMore] = useState(false);
  const [q, setQ] = useState('');
  const query = useDebounced(q);
  const latest = useRef(0);
  const { error, run } = useAction();
  const load = (after = '') => run(async () => {
    const n = ++latest.current;
    const page = await api.prescriptions(query, after);
    if (n !== latest.current) return;
    setItems((old) => (after ? [...(old ?? []), ...page] : page));
    setMore(page.length === PAGE);
  });
  useEffect(() => { void load(); }, [query]);
  // Only the changed entry is replaced, so the list keeps its place.
  const refresh = (id: string) => run(async () => {
    const before = items?.[items.findIndex((x) => x.id === id) - 1]?.id ?? '';
    const fresh = (await api.prescriptions(query, before)).find((x) => x.id === id);
    if (fresh) setItems((old) => old?.map((x) => (x.id === id ? fresh : x)));
  });
  return (
    <>
      <TopBar><h2>Prescription history</h2></TopBar>
      <main className="narrow">
        <Alert>{error}</Alert>
        <input type="search" aria-label="Search history" placeholder="Search by patient name or phone" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="card" style={{ marginTop: 12 }}>
          {!items && !error && <Skeleton />}
          {items && !items.length && <div className="empty">{q ? 'No prescription matches.' : 'Finalized prescriptions appear here.'}</div>}
          {items?.map((x) => (
            <details key={x.id} className="history">
              <summary>
                <Avatar name={x.snapshot?.patient.name} />
                <span className="grow"><b>{x.snapshot?.patient.name}</b><div className="muted">{when(x.finalizedAt!)}{x.content.diagnosis && ` · ${x.content.diagnosis}`}</div></span>
                {x.superseded && <span className="badge warn">Replaced</span>}
                {x.deliveries[0] && <span className={`badge ${STATUS[x.deliveries[0].status][1]}`}>{STATUS[x.deliveries[0].status][0]}</span>}
                <span className="badge muted">v{x.version}</span>
              </summary>
              <div style={{ padding: '0 10px 14px' }}>
                {x.superseded && <div className="note">A newer version of this prescription exists. Check before printing or sending this one.</div>}
                {x.content.medications.map((m, i) => (<div key={i}><b>{m.brand}</b> {m.strength} <span className="muted">{[m.dose, m.frequency, m.duration].filter(Boolean).join(' · ')}</span></div>))}
                {x.content.investigations && <p style={{ whiteSpace: 'pre-wrap' }}><b>Investigations:</b> {x.content.investigations}</p>}
                {x.content.advice && <p style={{ whiteSpace: 'pre-wrap' }}><b>Advice:</b> {x.content.advice}</p>}
                <RxActions rx={x} patient={x.patient} onSent={() => void refresh(x.id)} />
                {x.deliveries.map((d) => (<div key={d.id} className="muted" style={{ marginTop: 6 }}>{when(d.createdAt)} · {d.channel === 'email' ? 'Email' : 'WhatsApp'} to {d.recipient}: {STATUS[d.status][0]}{d.error && `. ${d.error}`}</div>))}
                <p><Link href={`/session/${x.sessionId}`}><u>Open consultation</u></Link></p>
              </div>
            </details>
          ))}
          {more && <div className="row" style={{ justifyContent: 'center' }}><button className="ghost" onClick={() => load(items!.at(-1)!.id)}>Show older</button></div>}
        </div>
      </main>
    </>
  );
}
