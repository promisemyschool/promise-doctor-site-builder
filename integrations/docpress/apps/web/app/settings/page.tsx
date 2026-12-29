'use client';
import { Doctor } from '@docpress/shared';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Alert, Confirm, Question, Skeleton, TopBar, signOut } from '../../components/ui';
import { Theme, useTheme } from '../../lib/theme';
import { api, crmOrigin, inDesktop, setToken, useAction } from '../../lib/api';
import { BackupCard } from '../../components/safety';
import { SignInMethods } from '../../components/sign-in';

const FIELDS = [['name', 'Full name'], ['qualifications', 'Degrees'], ['specialty', 'Specialty'], ['bmdc', 'BMDC registration no.'], ['phone', 'Phone']] as const;

export default function Settings() {
  const [me, setMe] = useState<Doctor>();
  const [msg, setMsg] = useState('');
  const [question, setQuestion] = useState<Question | null>(null);
  const { error, run } = useAction();
  useEffect(() => { void run(async () => setMe(await api.me())); }, []);
  const { theme, choose } = useTheme();
  return (
    <>
      <TopBar><h2>Settings</h2></TopBar>
      <main className="narrow">
        <Alert>{error}</Alert>
        {msg && <div className="note" role="status" style={{ marginBottom: 12 }}>{msg}</div>}
        {!me && !error && <Skeleton />}
        {me && !crmOrigin && (
          <form className="card" onSubmit={(e) => {
            e.preventDefault();
            setMsg('');
            void run(async () => { const { id, email, mobile, emailVerified, hasPassword, hasGoogle, ...b } = me; setMe(await api.updateMe(b)); setMsg('Profile saved.'); });
          }}>
            <div className="card-head"><h2>Prescription header</h2><span className="muted">{me.email ?? me.mobile}</span></div>
            <div className="grid2">{FIELDS.map(([k, l]) => (<div key={k}><label htmlFor={k}>{l}</label><input id={k} value={me[k]} onChange={(e) => setMe({ ...me, [k]: e.target.value })} /></div>))}</div>
            <div className="row"><button>Save profile</button></div>
          </form>
        )}
        <div className="card">
          <div className="card-head"><h2>{crmOrigin ? "Voice" : "Chambers and voice"}</h2></div>
          <p className="muted">Teach DocPress your voice for speaker identification.</p>
          <div className="row">{!crmOrigin && <Link href="/settings/appointments" className="btn ghost">Chambers and assistants</Link>}<Link href="/settings/voice" className="btn ghost">My voice</Link></div>
        </div>
        <div className="card">
          <div className="card-head"><h2>Appearance</h2></div>
          <div className="seg" role="group" aria-label="Appearance">{([['light', 'Light'], ['dark', 'Dark'], ['auto', 'Same as this device']] as [Theme, string][]).map(([k, l]) => <button key={k} type="button" aria-pressed={theme === k} className={theme === k ? 'on' : ''} onClick={() => choose(k)}>{l}</button>)}</div>
        </div>
        <div className="card">
          <div className="card-head"><h2>Printing and sending</h2></div>
          <p className="muted">Fit prescriptions to your paper or printed pad once, and choose how patients receive them.</p>
          <div className="row"><Link href="/settings/printing" className="btn ghost">Print setup</Link><Link href="/settings/sending" className="btn ghost">Email and WhatsApp</Link></div>
        </div>
        <BackupCard />
        {me && !inDesktop && !crmOrigin && <SignInMethods me={me} changed={setMe} />}
        <div className="card">
          <div className="card-head"><h2>Medicines, tests and advice</h2></div>
          <p className="muted">Add your own entries for searching and quick selection, or import a list.</p>
          <div className="row"><Link href="/settings/items" className="btn ghost">My list</Link></div>
        </div>
        {!crmOrigin && <>
        <form className="card" onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const b = Object.fromEntries(new FormData(form)) as Record<string, string>;
          setMsg('');
          void run(async () => { const r = await api.changePassword(b.current ?? '', b.next); setToken(r.token); setMe(r.doctor); form.reset(); setMsg('Password changed. Other devices were signed out.'); });
        }}>
          <div className="card-head"><h2>Security</h2></div>
          <div className="grid2">
            {me?.hasPassword !== false && <div><label htmlFor="current">Current password</label><input id="current" name="current" type="password" autoComplete="current-password" required /></div>}
            <div><label htmlFor="next">New password</label><input id="next" name="next" type="password" autoComplete="new-password" required minLength={8} /></div>
          </div>
          <div className="row">
            <button disabled={!me?.email}>{me?.hasPassword === false ? 'Set password' : 'Change password'}</button>
            <button type="button" className="ghost" onClick={signOut}>Sign out here</button>
            <button type="button" className="ghost" onClick={() => setQuestion({ title: 'Sign out everywhere?', text: 'Every phone and computer will need to sign in again.', action: 'Sign out all', danger: true, run: () => void run(async () => { await api.logoutAll(); signOut(); }) })}>Sign out all devices</button>
          </div>
        </form>
        <div className="card">
          <div className="card-head"><h2>Account</h2></div>
          <p className="muted">Deleting removes your account, patients, consultations, recordings and prescriptions for good. <a href="/privacy">Privacy policy</a></p>
          <div className="row"><button type="button" className="danger" onClick={() => setQuestion({ title: 'Delete your account?', text: 'All patients, consultations, recordings and prescriptions are removed permanently. This cannot be undone.', action: 'Delete account', danger: true, run: () => void run(async () => { await api.deleteAccount(); signOut(); }) })}>Delete account</button></div>
        </div>
        </>}
        {inDesktop && (
          <div className="card">
            <div className="card-head"><h2>About</h2></div>
            <p className="muted">Version, where your records are, how to update, and open-source licences.</p>
            <div className="row"><Link href="/settings/about" className="btn ghost">About DocPress</Link></div>
          </div>
        )}
        <Confirm question={question} close={() => setQuestion(null)} />
      </main>
    </>
  );
}
