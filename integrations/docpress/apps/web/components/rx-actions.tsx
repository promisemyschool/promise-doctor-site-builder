'use client';
import { DeliverySettings, Patient, Prescription } from '@docpress/shared';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { api, useAction } from '../lib/api';
import { downloadPdf, printPrescription } from '../lib/print';
import { Alert } from './ui';

/** Print, download and send for one finalized prescription. */
export function RxActions({ rx, patient, onSent }: { rx: Prescription; patient: Patient | null; onSent?: () => void }) {
  const [busy, setBusy] = useState('');
  const [sending, setSending] = useState(false);
  const { error, run } = useAction();
  const act = async (name: string, job: () => Promise<void>) => { setBusy(name); await run(job); setBusy(''); };
  return (
    <>
      <Alert>{error}</Alert>
      <div className="row">
        <button className="ghost" disabled={!!busy} onClick={() => act('print', () => printPrescription(rx))}>{busy === 'print' ? 'Preparing…' : 'Print'}</button>
        <button className="ghost" disabled={!!busy} onClick={() => act('pdf', () => downloadPdf(rx))}>{busy === 'pdf' ? 'Preparing…' : 'Download PDF'}</button>
        <button disabled={!!busy} onClick={() => setSending(true)}>Send to patient</button>
      </div>
      {sending && <SendDialog rx={rx} patient={patient} onSent={onSent} close={() => setSending(false)} />}
    </>
  );
}

function SendDialog({ rx, patient, close, onSent }: { rx: Prescription; patient: Patient | null; close: () => void; onSent?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [settings, setSettings] = useState<DeliverySettings>();
  const [channel, setChannel] = useState<'email' | 'whatsapp'>('whatsapp');
  const [to, setTo] = useState({ email: patient?.email ?? '', whatsapp: patient?.phone ?? '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const [openUrl, setOpenUrl] = useState('');
  const { error, run } = useAction();
  useEffect(() => {
    ref.current?.showModal();
    void run(async () => {
      const s = await api.delivery();
      setSettings(s);
      if (s.whatsapp.mode === 'off' || (!patient?.phone && patient?.email && s.email.mode !== 'off')) setChannel('email');
    });
  }, []);
  const off = settings?.[channel].mode === 'off';
  const send = async () => {
    setBusy(true); setDone(''); setOpenUrl('');
    await run(async () => {
      const r = await api.send(rx.id, channel, to[channel]);
      if (r.openUrl) setOpenUrl(r.openUrl);
      else setDone(`${channel === 'email' ? 'Email' : 'WhatsApp message'} sent to ${r.delivery.recipient}.`);
    });
    setBusy(false);
    onSent?.();
  };
  return (
    <dialog ref={ref} onClose={close} aria-label="Send prescription">
      <h2>Send prescription to {rx.snapshot?.patient.name}</h2>
      <p className="muted">The patient gets the full copy with your header and their details, whatever your print setup is.</p>
      <Alert>{error}</Alert>
      <div className="row" role="group" aria-label="Send with">
        {(['whatsapp', 'email'] as const).map((k) => (<button key={k} type="button" aria-pressed={channel === k} className={channel === k ? '' : 'ghost'} disabled={busy} onClick={() => { setChannel(k); setDone(''); setOpenUrl(''); }}>{k === 'email' ? 'Email' : 'WhatsApp'}</button>))}
      </div>
      {off ? <div className="note">{channel === 'email' ? 'Email' : 'WhatsApp'} is not set up. <Link href="/settings/sending"><u>Set it up</u></Link></div> : (
        <form onSubmit={(e) => { e.preventDefault(); void send(); }}>
          <label htmlFor="send-to">{channel === 'email' ? 'Email address' : 'WhatsApp number'}</label>
          <input id="send-to" required type={channel === 'email' ? 'email' : 'tel'} value={to[channel]} onChange={(e) => { setTo({ ...to, [channel]: e.target.value }); setOpenUrl(''); setDone(''); }} />
          {done && <div className="note" role="status">✓ {done}</div>}
          {openUrl && <div className="note" role="status">The message is ready with a private link that works for 7 days. Press send in WhatsApp to finish.</div>}
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="ghost" onClick={close}>{done || openUrl ? 'Close' : 'Cancel'}</button>
            {openUrl ? <a className="btn" href={openUrl} target="_blank" rel="noreferrer">Open WhatsApp</a> : !done && <button disabled={busy || !settings}>{busy ? 'Sending…' : 'Send'}</button>}
          </div>
        </form>
      )}
    </dialog>
  );
}
