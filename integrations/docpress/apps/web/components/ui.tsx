'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { crmOrigin, isAssistant, setToken } from '../lib/api';
import { useTheme } from '../lib/theme';
import { VoiceFill } from './voice';
import { EngineToggle } from './engine';

export const signOut = () => { setToken(null); location.href = '/'; };

export function ThemeButton() {
  const { shown, choose } = useTheme();
  const next = shown === 'dark' ? 'light' : 'dark';
  return (
    <button type="button" className="ghost icon" aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`} onClick={() => choose(next)}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{shown === 'dark' ? <><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M18.7 5.3l-1.5 1.5M6.8 17.2l-1.5 1.5" /></> : <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z" />}</svg>
    </button>
  );
}

export function TopBar({ online, children }: { online?: boolean; children?: React.ReactNode }) {
  // Decided after the first draw, because the server does not know who is signed in.
  const [helper, setHelper] = useState<boolean>();
  useEffect(() => setHelper(isAssistant()), []);
  return (
    <header className="topbar">
      <Link href="/" className="brand"><span className="logo">℞</span><span className="hide-sm">DocPress</span></Link>
      <div className="grow">{children}</div>
      {helper === false && <><VoiceFill /><EngineToggle /></>}
      {online !== undefined && <span className={`badge ${online ? 'ok' : 'warn'}`} role="status"><i className="dot" />{online ? 'Synced' : 'Reconnecting'}</span>}
      {helper === false && <><Link href={crmOrigin ? crmOrigin + "/dashboard/appointments" : "/appointments"} target={crmOrigin ? "_top" : undefined} className="btn ghost">Appointments</Link><Link href="/history" className="btn ghost">History</Link><Link href="/settings" className="btn ghost">Settings</Link></>}
      <ThemeButton />
      {!crmOrigin && <button className={`ghost ${helper ? '' : 'hide-sm'}`} onClick={signOut}>Sign out</button>}
    </header>
  );
}

export const Alert = ({ children }: { children: React.ReactNode }) => (children ? <div className="alert" role="alert">{children}</div> : null);
export const Avatar = ({ name }: { name?: string }) => <span className="avatar" aria-hidden>{name?.trim()[0]?.toUpperCase() ?? '?'}</span>;
export const Skeleton = ({ n = 3 }: { n?: number }) => <>{Array.from({ length: n }, (_, i) => <div key={i} className="skeleton" />)}</>;

export interface Question { title: string; text: string; action: string; danger?: boolean; run: () => void }

export function Confirm({ question, close }: { question: Question | null; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (question) ref.current?.showModal(); else ref.current?.close(); }, [question]);
  return (
    <dialog ref={ref} onClose={close}>
      {question && (
        <>
          <h2>{question.title}</h2>
          <p className="muted">{question.text}</p>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button className="ghost" onClick={close}>Cancel</button>
            <button className={question.danger ? 'danger' : ''} onClick={() => { close(); question.run(); }}>{question.action}</button>
          </div>
        </>
      )}
    </dialog>
  );
}

export function useDebounced<T>(value: T, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}
