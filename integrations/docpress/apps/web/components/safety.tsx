'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { SafetyStatus, api, desktop, useAction } from '../lib/api';
import { Alert } from './ui';

/* Desktop only: the recovery key, and backups to a folder or USB drive. */

/** The key itself. The doctor types the end of it, which shows that it was written down. */
export function RecoveryKey({ recovery, done }: { recovery: string; done: () => void }) {
  const [wrong, setWrong] = useState(false);
  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      const last = String(new FormData(e.currentTarget).get('last')).trim().toUpperCase();
      if (last !== recovery.slice(-4)) return setWrong(true);
      void desktop?.recoverySaved().finally(done);
    }}>
      <h1 style={{ marginTop: 18 }}>Keep your recovery key</h1>
      <p>Write this down or print it, and keep it away from this computer.</p>
      <div className="recovery" aria-label="Recovery key">{recovery.split('-').map((g, i) => <span key={i}>{g}</span>)}</div>
      <p className="muted">It is the only way to set a new password, or to open a backup on another computer. <b>If you lose both the password and this key, your records cannot be opened by anyone.</b> Anyone who has this key and a backup can read your records.</p>
      <div className="row no-print"><button type="button" className="ghost" style={{ flex: 1 }} onClick={() => window.print()}>Print this page</button></div>
      <div className="no-print">
        <Alert>{wrong ? 'That is not the last group. Check what you wrote down.' : ''}</Alert>
        <label htmlFor="last">Type the last 4 letters or numbers from your copy</label>
        <input id="last" name="last" required maxLength={4} autoComplete="off" autoCapitalize="characters" />
        <div className="row"><button style={{ flex: 1 }}>I have kept it safe</button></div>
      </div>
    </form>
  );
}

/** Reads the key from paper: to set a new password, or to open a backup on a new computer. */
export function UseKey({ restore, back, done }: { restore?: boolean; back: () => void; done: (token: string) => void }) {
  const [busy, setBusy] = useState(false);
  const { error, run } = useAction();
  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      const b = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
      setBusy(true);
      void run(async () => { if (restore) await desktop!.restore(b.key); else done((await api.recover(b.key, b.password)).token); }).then(() => setBusy(false));
    }}>
      <h1 style={{ marginTop: 18 }}>{restore ? 'Restore from a backup' : 'Set a new password'}</h1>
      <p className="muted">{restore ? 'Brings back your account, patients, visits and settings from a DocPress backup file. DocPress opens again when it is done. Then sign in with the password you had.' : 'Use the recovery key you wrote down when you made the account.'}</p>
      <Alert>{error}</Alert>
      <label htmlFor="key">Recovery key</label>
      <input id="key" name="key" required autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" />
      {!restore && <><label htmlFor="password">New password (at least 8 characters)</label><input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} /></>}
      <div className="row"><button disabled={busy} style={{ flex: 1 }}>{busy ? (restore ? 'Restoring… do not close DocPress' : 'Please wait…') : restore ? 'Choose the backup file' : 'Set password and sign in'}</button></div>
      <p style={{ textAlign: 'center', margin: '8px 0 0' }}><button type="button" className="chip link" disabled={busy} onClick={back}>Back</button></p>
    </form>
  );
}

const days = (at: string) => Math.floor((Date.now() - new Date(at).getTime()) / 86_400_000);
const when = (at: string) => new Date(at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

export function BackupCard() {
  const [s, setS] = useState<SafetyStatus>();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [recovery, setRecovery] = useState('');
  const { error, run } = useAction();
  useEffect(() => { void desktop?.status().then(setS); }, []);
  if (!desktop || !s) return null;
  const go = (job: () => Promise<void>) => { setBusy(true); setMsg(''); void run(job).then(() => setBusy(false)); };
  return (
    <>
      <div className="card" id="backup">
        <div className="card-head"><h2>Backup</h2><span className="muted">{s.last ? `Last: ${when(s.last.at)}` : 'None yet'}</span></div>
        <p className="muted">One encrypted file with all your records. Keep it on a USB drive away from this computer. Only your recovery key opens it.</p>
        <Alert>{error}</Alert>
        {msg && <div className="note" role="status">{msg}</div>}
        {s.folder && <p>Folder: <b>{s.folder}</b>{!s.here && ' (not connected)'}</p>}
        {s.sameDrive && <p className="note">This folder is on this computer’s own drive. If the computer breaks or is stolen, the backup is lost too. Choose a USB drive.</p>}
        <div className="row">
          <button type="button" disabled={busy} onClick={() => go(async () => {
            const at = s.folder && s.here ? s : await desktop!.chooseFolder();
            setS(at);
            if (!at.folder) return;
            const r = await desktop!.backup();
            setS(r);
            setMsg(`Backup made and checked (${Math.max(1, Math.round(r.last!.size / 1e6))} MB).`);
          })}>{busy ? 'Backing up…' : 'Back up now'}</button>
          <button type="button" className="ghost" disabled={busy} onClick={() => go(async () => setS(await desktop!.chooseFolder()))}>{s.folder ? 'Change folder' : 'Choose folder'}</button>
        </div>
      </div>
      <div className="card">
        {recovery ? <RecoveryKey recovery={recovery} done={() => { setRecovery(''); void desktop?.status().then(setS); }} /> : (
          <form onSubmit={(e) => { e.preventDefault(); const p = String(new FormData(e.currentTarget).get('password')); go(async () => setRecovery((await api.recoveryKey(p)).key)); }}>
            <div className="card-head"><h2>Recovery key</h2><span className="muted">{s.recoverySaved ? 'Kept' : 'Not written down yet'}</span></div>
            <p className="muted">Sets a new password if you forget yours, and opens backups on another computer.</p>
            <label htmlFor="key-password">Password</label>
            <input id="key-password" name="password" type="password" autoComplete="current-password" required />
            <div className="row"><button className="ghost" disabled={busy}>Show recovery key</button></div>
          </form>
        )}
      </div>
    </>
  );
}

/** On the first screen, until the records are safe. */
export function SafetyReminder() {
  const [s, setS] = useState<SafetyStatus>();
  useEffect(() => { void desktop?.status().then(setS); }, []);
  if (!s) return null;
  const text = !s.recoverySaved ? 'Write down your recovery key. Without it, a forgotten password cannot be reset.'
    : !s.last ? 'Your records have no backup yet.' : days(s.last.at) >= 7 ? `Your last backup is ${days(s.last.at)} days old.` : '';
  return text ? <div className="note row" role="status" style={{ marginBottom: 12, justifyContent: 'space-between' }}><span>{text}</span><Link href="/settings#backup" className="btn ghost">{s.recoverySaved ? 'Back up' : 'Show it'}</Link></div> : null;
}
