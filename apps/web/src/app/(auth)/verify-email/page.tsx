'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiFetch, ApiError } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

function VerifyEmail() {
  const token = useSearchParams().get('token') || '';
  const queryClient = useQueryClient();
  const [state, setState] = useState<'working' | 'ok' | 'error'>('working');
  const [message, setMessage] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!token) {
      setState('error');
      setMessage('This verification link is incomplete.');
      return;
    }
    apiFetch('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) })
      .then(() => {
        setState('ok');
        void queryClient.invalidateQueries({ queryKey: ['auth-me'] });
      })
      .catch((err) => {
        setState('error');
        setMessage(err instanceof ApiError ? err.message : 'Verification failed.');
      });
  }, [token, queryClient]);

  if (state === 'working') return <p className="text-sm text-slate-600">Confirming your email…</p>;
  if (state === 'ok') {
    return (
      <p className="text-sm text-slate-700">
        Your email is confirmed.{' '}
        <Link href="/dashboard" className="font-medium text-teal-700 hover:underline">
          Go to your dashboard
        </Link>
      </p>
    );
  }
  return (
    <p className="text-sm text-slate-700">
      {message} You can send a new link from the banner in your{' '}
      <Link href="/dashboard" className="font-medium text-teal-700 hover:underline">
        dashboard
      </Link>
      .
    </p>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,#d9f3ee,transparent_45%),#f7faf9] px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <p className="mb-1 text-sm font-medium text-teal-700">Doctor Pages</p>
          <CardTitle className="text-xl">Email verification</CardTitle>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<p className="text-sm text-slate-600">Loading…</p>}>
            <VerifyEmail />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
