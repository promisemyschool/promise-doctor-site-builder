'use client';
import { AuthResult } from '@docpress/shared';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { AuthShell, Signup } from '../../components/sign-in';
import { Alert } from '../../components/ui';
import { api, setToken, useAction } from '../../lib/api';

/** Google sends the browser back here with a one-time code. */
export default function GoogleReturn() {
  const [ticket, setTicket] = useState<Extract<AuthResult, { signupToken: string }>>();
  const { error, run, setError } = useAction();
  const started = useRef(false);
  const home = () => location.replace('/');
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const code = new URLSearchParams(location.search).get('code');
    const secret = sessionStorage.getItem('google-secret');
    sessionStorage.removeItem('google-secret');
    history.replaceState(null, '', '/auth');
    if (!code || !secret) return setError('Google sign-in did not finish. Please try again.');
    void run(async () => {
      const r = await api.googleExchange(code, secret);
      if (r.token) { setToken(r.token); home(); }
      else setTicket(r as Extract<AuthResult, { signupToken: string }>);
    });
  }, []);
  return (
    <AuthShell>
      {ticket ? <Signup ticket={ticket} done={home} /> : <div style={{ marginTop: 18 }}><Alert>{error}</Alert>{error ? <Link href="/">Back to sign in</Link> : <p className="muted">Signing you in…</p>}</div>}
    </AuthShell>
  );
}
