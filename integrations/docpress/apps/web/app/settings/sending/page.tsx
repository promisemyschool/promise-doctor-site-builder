'use client';
import { DeliverySettings } from '@docpress/shared';
import { useEffect, useState } from 'react';
import { Alert, Skeleton, TopBar } from '../../../components/ui';
import { api, useAction } from '../../../lib/api';

export default function Sending() {
  const [s, setS] = useState<DeliverySettings>();
  const [password, setPassword] = useState('');
  const [token, setToken] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const { error, run } = useAction();
  useEffect(() => { void run(async () => setS(await api.delivery())); }, []);
  if (!s) return (<><TopBar><h2>Sending to patients</h2></TopBar><main className="narrow" data-voice="off"><Alert>{error}</Alert>{!error && <Skeleton />}</main></>);
  const email = (patch: Partial<DeliverySettings['email']>) => { setMsg(''); setS({ ...s, email: { ...s.email, ...patch } }); };
  const wa = (patch: Partial<DeliverySettings['whatsapp']>) => { setMsg(''); setS({ ...s, whatsapp: { ...s.whatsapp, ...patch } }); };
  const save = (check?: 'email' | 'whatsapp') => run(async () => {
    setBusy(true); setMsg('');
    try {
      const { hasPassword, ...e } = s.email;
      const { hasToken, ...w } = s.whatsapp;
      setS(await api.saveDelivery({ email: { ...e, password: password || undefined }, whatsapp: { ...w, token: token || undefined } }));
      setPassword(''); setToken('');
      if (check) await api.checkDelivery(check);
      setMsg(check ? 'Saved. The connection works.' : 'Saved.');
    } finally { setBusy(false); }
  });
  return (
    <>
      <TopBar><h2>Sending to patients</h2></TopBar>
      <main className="narrow" data-voice="off">
        <Alert>{error}</Alert>
        {msg && <div className="note" role="status" style={{ marginBottom: 12 }}>{msg}</div>}
        <form onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <div className="card">
            <div className="card-head"><h2>WhatsApp</h2></div>
            <label htmlFor="wa-mode">How to send</label>
            <select id="wa-mode" value={s.whatsapp.mode} onChange={(e) => wa({ mode: e.target.value as DeliverySettings['whatsapp']['mode'] })}>
              <option value="link">My own WhatsApp: I press send</option>
              <option value="cloud">WhatsApp Business: sent automatically</option>
              <option value="off">Off</option>
            </select>
            {s.whatsapp.mode === 'link' && <p className="muted">No setup needed. WhatsApp opens with a message holding a private link to the PDF. Anyone with the link can open it for 7 days.</p>}
            {s.whatsapp.mode === 'cloud' && <>
              <p className="muted">Needs a WhatsApp Business Platform account from Meta, and an approved template with a <b>document header</b> and two body values: {'{{1}}'} patient name, {'{{2}}'} doctor name. Meta charges for messages.</p>
              <div className="grid2">
                <div><label htmlFor="wa-id">Phone number ID</label><input id="wa-id" required inputMode="numeric" value={s.whatsapp.phoneNumberId} onChange={(e) => wa({ phoneNumberId: e.target.value })} /></div>
                <div><label htmlFor="wa-token">Access token</label><input id="wa-token" type="password" autoComplete="off" required={!s.whatsapp.hasToken} placeholder={s.whatsapp.hasToken ? 'Saved. Leave empty to keep it.' : ''} value={token} onChange={(e) => setToken(e.target.value)} /></div>
                <div><label htmlFor="wa-template">Template name</label><input id="wa-template" required value={s.whatsapp.template} onChange={(e) => wa({ template: e.target.value })} /></div>
                <div><label htmlFor="wa-lang">Template language code</label><input id="wa-lang" required placeholder="en or bn" value={s.whatsapp.language} onChange={(e) => wa({ language: e.target.value })} /></div>
              </div>
              <div className="row"><button type="button" className="ghost" disabled={busy} onClick={() => save('whatsapp')}>Save and check connection</button></div>
            </>}
          </div>
          <div className="card">
            <div className="card-head"><h2>Email</h2></div>
            <label htmlFor="mail-mode">How to send</label>
            <select id="mail-mode" value={s.email.mode} onChange={(e) => email({ mode: e.target.value as DeliverySettings['email']['mode'] })}>
              {(s.serverEmail || s.email.mode === 'server') && <option value="server">DocPress mailbox</option>}
              <option value="smtp">My own email account</option>
              <option value="off">Off</option>
            </select>
            {s.email.mode === 'smtp' && <>
              <p className="muted">For Gmail use smtp.gmail.com, port 587, and an app password from your Google account, not your normal password.</p>
              <div className="grid2">
                <div><label htmlFor="mail-user">Email or user name</label><input id="mail-user" required autoComplete="off" value={s.email.user} onChange={(e) => email({ user: e.target.value })} /></div>
                <div><label htmlFor="mail-pass">Password</label><input id="mail-pass" type="password" autoComplete="new-password" placeholder={s.email.hasPassword ? 'Saved. Leave empty to keep it.' : ''} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
                <div><label htmlFor="mail-host">Mail server</label><input id="mail-host" required value={s.email.host} onChange={(e) => email({ host: e.target.value })} /></div>
                <div><label htmlFor="mail-port">Port</label><input id="mail-port" required type="number" min="1" max="65535" value={s.email.port || ''} onChange={(e) => email({ port: Number(e.target.value) })} /></div>
                <div><label htmlFor="mail-from">Send from (if different)</label><input id="mail-from" type="email" value={s.email.from} onChange={(e) => email({ from: e.target.value })} /></div>
              </div>
              <div className="row"><button type="button" className="ghost" disabled={busy} onClick={() => save('email')}>Save and check connection</button></div>
            </>}
          </div>
          <div className="row"><button disabled={busy}>{busy ? 'Working…' : 'Save'}</button></div>
        </form>
      </main>
    </>
  );
}
