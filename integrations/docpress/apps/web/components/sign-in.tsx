'use client';
import { AuthOptions, AuthResult, Doctor, SIGNUP_FIELDS, Target } from '@docpress/shared';
import { useEffect, useState } from 'react';
import { api, inDesktop, setToken, useAction } from '../lib/api';
import { RecoveryKey, UseKey } from './safety';
import { Alert, ThemeButton } from './ui';

// Development convenience only; never filled in a production build.
const dev = process.env.NODE_ENV !== 'production';
const demo = dev ? process.env.NEXT_PUBLIC_DEMO_EMAIL : undefined;
type Method = 'mobile' | 'email' | 'password' | 'assistant';

export async function startGoogle() {
  const secret = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  sessionStorage.setItem('google-secret', secret);
  location.href = api.googleUrl(`${location.origin}/auth`, Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join(''));
}

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth">
      <aside>
        <h1>Spend the visit on your patient, not on paperwork.</h1>
        <ul>
          <li>Bangla and English consultation transcripts</li>
          <li>Case summaries you review and approve</li>
          <li>Prescriptions by voice or keyboard</li>
          {inDesktop ? <><li>Works without internet</li><li>Records stay on this computer</li></> : <><li>Appointments your assistant can manage</li><li>Phone and laptop stay in step</li></>}
        </ul>
      </aside>
      <section>
        <div style={{ width: '100%', maxWidth: 420 }}>
          <div className="brand"><span className="logo">℞</span><span className="grow">DocPress</span><ThemeButton /></div>
          {children}
          <p className="muted" style={{ marginTop: 16, textAlign: 'center' }}><a href="/privacy">Privacy policy</a></p>
        </div>
      </section>
    </div>
  );
}

/** Shown once a mobile, email or Google account is verified but has no DocPress account yet. */
export function Signup({ ticket, done }: { ticket: Extract<AuthResult, { signupToken: string }>; done: () => void }) {
  const [busy, setBusy] = useState(false);
  const { error, run } = useAction();
  return (
    <form onSubmit={async (e) => {
      e.preventDefault();
      const b = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
      setBusy(true);
      await run(async () => { setToken((await api.signup({ ...b, signupToken: ticket.signupToken })).token); done(); });
      setBusy(false);
    }}>
      <h1 style={{ marginTop: 18 }}>Create your account</h1>
      <p className="muted">{ticket.suggested.mobile || ticket.suggested.email} is verified. You need a registration code from your administrator.</p>
      <Alert>{error}</Alert>
      <div className="grid2">{SIGNUP_FIELDS.map(([k, l]) => (<div key={k}><label htmlFor={k}>{l}</label><input id={k} name={k} required={k === 'code' || k === 'name'} defaultValue={k === 'name' ? ticket.suggested.name : ''} /></div>))}</div>
      <div className="row"><button disabled={busy} style={{ flex: 1 }}>{busy ? 'Please wait…' : 'Create account'}</button></div>
    </form>
  );
}

export function SignIn({ done }: { done: () => void }) {
  const [options, setOptions] = useState<AuthOptions>();
  const [method, setMethod] = useState<Method>(demo ? 'password' : 'mobile');
  const [sent, setSent] = useState<Target>();
  const [ticket, setTicket] = useState<Extract<AuthResult, { signupToken: string }>>();
  const [busy, setBusy] = useState(false);
  const { error, run, setError } = useAction();
  useEffect(() => { void run(async () => setOptions(await api.authOptions())); }, []);
  const submit = async (job: () => Promise<void>) => { setBusy(true); await run(job); setBusy(false); };
  const finish = (r: AuthResult) => { if (r.token) { setToken(r.token); done(); } else setTicket(r as Extract<AuthResult, { signupToken: string }>); };
  const switchTo = (m: Method) => { setMethod(m); setSent(undefined); setError(''); };

  if (options?.desktop) return <AuthShell><DesktopSignIn first={options.desktop === 'new'} error={error} busy={busy} submit={submit} done={(t) => { setToken(t); done(); }} /></AuthShell>;
  if (inDesktop) return <AuthShell><p className="muted" style={{ marginTop: 18 }}>{error || 'Opening…'}</p></AuthShell>;
  if (ticket) return <AuthShell><Signup ticket={ticket} done={done} /></AuthShell>;
  return (
    <AuthShell>
      <h1 style={{ marginTop: 18 }}>Sign in or register</h1>
      <Alert>{error}</Alert>
      {method !== 'assistant' && options && (
        <>
          <button type="button" className="ghost" style={{ width: '100%' }} disabled={!options.google} onClick={() => void run(startGoogle)}><GoogleMark /> Continue with Google</button>
          {!options.google && <p className="muted" style={{ textAlign: 'center' }}>Google sign-in is not set up on this server yet.</p>}
        </>
      )}
      {method !== 'assistant' && <div className="row" role="group" aria-label="Sign-in method">
        {(['mobile', 'email', 'password'] as const).map((m) => (
          <button key={m} type="button" className={method === m ? '' : 'ghost'} aria-pressed={method === m} style={{ flex: 1 }} onClick={() => switchTo(m)}>{m === 'mobile' ? 'Mobile' : m === 'email' ? 'Email code' : 'Password'}</button>
        ))}
      </div>}
      {method === 'assistant' ? (
        <AssistantSignIn busy={busy} submit={submit} clear={() => setError('')} done={(t) => { setToken(t); done(); }} />
      ) : method === 'password' ? (
        <form key="password" onSubmit={(e) => {
          e.preventDefault();
          const b = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
          void submit(async () => finish(await api.login(b.email, b.password)));
        }}>
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="username" required defaultValue={demo} />
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required minLength={8} defaultValue={dev ? process.env.NEXT_PUBLIC_DEMO_PASSWORD : ''} />
          <div className="row"><button disabled={busy} style={{ flex: 1 }}>{busy ? 'Please wait…' : 'Sign in'}</button></div>
        </form>
      ) : !sent ? (
        <form key={method} onSubmit={(e) => {
          e.preventDefault();
          const value = String(new FormData(e.currentTarget).get('to'));
          const to: Target = method === 'mobile' ? { mobile: value } : { email: value };
          void submit(async () => { await api.otpRequest(to); setSent(to); });
        }}>
          <label htmlFor="to">{method === 'mobile' ? 'Mobile number' : 'Email'}</label>
          <input id="to" name="to" required {...(method === 'mobile' ? { type: 'tel', inputMode: 'tel' as const, placeholder: '01XXXXXXXXX', autoComplete: 'tel' } : { type: 'email', autoComplete: 'email' })} />
          <div className="row"><button disabled={busy} style={{ flex: 1 }}>{busy ? 'Sending…' : 'Send code'}</button></div>
        </form>
      ) : (
        <form key="code" onSubmit={(e) => {
          e.preventDefault();
          const code = String(new FormData(e.currentTarget).get('code'));
          void submit(async () => finish(await api.otpVerify(sent, code)));
        }}>
          <label htmlFor="code">6-digit code sent to {sent.mobile ?? sent.email}</label>
          <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required autoFocus />
          <div className="row"><button disabled={busy} style={{ flex: 1 }}>{busy ? 'Checking…' : 'Verify'}</button></div>
          <div className="row"><button type="button" className="ghost" style={{ flex: 1 }} onClick={() => { setSent(undefined); setError(''); }}>Change or send again</button></div>
        </form>
      )}
      <p style={{ textAlign: 'center' }}><button type="button" className="chip link" onClick={() => switchTo(method === 'assistant' ? 'mobile' : 'assistant')}>{method === 'assistant' ? 'I am a doctor' : 'I am an assistant'}</button></p>
    </AuthShell>
  );
}

/** The desktop app works without internet, so there are no codes: one account with a password, kept on this computer. */
function DesktopSignIn({ first, error, busy, submit, done }: { first: boolean; error: string; busy: boolean; submit: (job: () => Promise<void>) => Promise<void>; done: (token: string) => void }) {
  const [key, setKey] = useState<{ token: string; recovery: string }>();
  const [useKey, setUseKey] = useState(false);
  if (key) return <RecoveryKey recovery={key.recovery} done={() => done(key.token)} />;
  if (useKey) return <UseKey restore={first} back={() => setUseKey(false)} done={done} />;
  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      const b = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
      void submit(async () => {
        if (!first) return done((await api.login(b.email, b.password)).token);
        const { token } = await api.register({ ...b, password: b.password });
        setToken(token);
        setKey({ token, recovery: (await api.recoveryKey(b.password)).key });
      });
    }}>
      <h1 style={{ marginTop: 18 }}>{first ? 'Create your account' : 'Sign in'}</h1>
      <p className="muted">{first ? 'The account and all records stay on this computer. Next you get a recovery key to write down, in case you forget the password.' : 'Your records are on this computer.'}</p>
      <Alert>{error}</Alert>
      {first && <div className="grid2">{SIGNUP_FIELDS.filter(([k]) => k !== 'code').map(([k, l]) => (<div key={k}><label htmlFor={k}>{l}</label><input id={k} name={k} required={k === 'name'} /></div>))}</div>}
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" autoComplete="username" required />
      <label htmlFor="password">Password{first ? ' (at least 8 characters)' : ''}</label>
      <input id="password" name="password" type="password" autoComplete={first ? 'new-password' : 'current-password'} required minLength={8} />
      <div className="row"><button disabled={busy} style={{ flex: 1 }}>{busy ? 'Please wait…' : first ? 'Create account' : 'Sign in'}</button></div>
      <p style={{ textAlign: 'center', margin: '8px 0 0' }}><button type="button" className="chip link" onClick={() => setUseKey(true)}>{first ? 'Restore from a backup' : 'Forgot password?'}</button></p>
    </form>
  );
}

/** Mobile number and password, and a new password by SMS code when it is forgotten. */
function AssistantSignIn({ busy, submit, clear, done }: { busy: boolean; submit: (job: () => Promise<void>) => Promise<void>; clear: () => void; done: (token: string) => void }) {
  const [mobile, setMobile] = useState('');
  const [step, setStep] = useState<'in' | 'forgot' | 'code'>('in');
  const go = (to: typeof step) => { clear(); setStep(to); };
  const number = <><label htmlFor="mobile">Mobile number</label><input id="mobile" type="tel" inputMode="tel" placeholder="01XXXXXXXXX" autoComplete="username" required value={mobile} onChange={(e) => setMobile(e.target.value)} /></>;
  return (
    <form key={step} onSubmit={(e) => {
      e.preventDefault();
      const b = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
      void submit(async () => {
        if (step === 'in') done((await api.assistantLogin(mobile, b.password)).token);
        else if (step === 'forgot') { await api.assistantForgot(mobile); go('code'); }
        else done((await api.assistantReset({ mobile, code: b.code, password: b.password })).token);
      });
    }}>
      <p className="muted">{step === 'in' ? 'For the person who takes appointments. The doctor makes this account in Settings.' : step === 'forgot' ? 'We send a code to your mobile. The doctor can also set a new password for you.' : `If ${mobile} belongs to an assistant, a code was sent to it.`}</p>
      {step !== 'code' && number}
      {step === 'code' && <><label htmlFor="code">6-digit code</label><input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required autoFocus /></>}
      {step !== 'forgot' && <><label htmlFor="a-password">{step === 'in' ? 'Password' : 'New password (at least 8 characters)'}</label><input id="a-password" name="password" type="password" autoComplete={step === 'in' ? 'current-password' : 'new-password'} minLength={step === 'in' ? undefined : 8} required /></>}
      <div className="row"><button disabled={busy} style={{ flex: 1 }}>{busy ? 'Please wait…' : { in: 'Sign in', forgot: 'Send code', code: 'Set password and sign in' }[step]}</button></div>
      <p style={{ textAlign: 'center', margin: '8px 0 0' }}><button type="button" className="chip link" onClick={() => go(step === 'in' ? 'forgot' : 'in')}>{step === 'in' ? 'Forgot password?' : 'Back to sign in'}</button></p>
    </form>
  );
}

const GoogleMark = () => <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z" /><path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-7.9-6.2a24 24 0 0 0 0 21.6z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.2C6.5 42.6 14.6 48 24 48z" /></svg>;

/** Lets a signed-in doctor add a mobile number or a verified email. */
export function SignInMethods({ me, changed }: { me: Doctor; changed: (d: Doctor) => void }) {
  const [sent, setSent] = useState<Target>();
  const { error, run } = useAction();
  return (
    <div className="card">
      <div className="card-head"><h2>Sign-in methods</h2></div>
      <p className="muted">Mobile: {me.mobile ?? 'not added'} · Email: {me.email ?? 'not added'}{me.email && !me.emailVerified ? ' (not verified)' : ''} · Google: {me.hasGoogle ? 'connected' : 'connects when you sign in with Google using your verified email'}</p>
      <Alert>{error}</Alert>
      <form onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const value = String(new FormData(form).get('v')).trim();
        void run(async () => {
          if (sent) { changed(await api.linkVerify(sent, value)); setSent(undefined); }
          else { const to = value.includes('@') ? { email: value } : { mobile: value }; await api.linkRequest(to); setSent(to); }
          form.reset();
        });
      }}>
        <label htmlFor="link">{sent ? `Code sent to ${sent.mobile ?? sent.email}` : 'Add or verify a mobile number or email'}</label>
        <input id="link" name="v" required />
        <div className="row"><button>{sent ? 'Verify' : 'Send code'}</button></div>
      </form>
    </div>
  );
}
