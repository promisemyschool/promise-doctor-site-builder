'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { apiFetch, ApiError } from '@/lib/api';

type Me = { email: string; emailVerified?: boolean };

export function EmailVerifyBanner() {
  const meQuery = useQuery({
    queryKey: ['auth-me'],
    queryFn: () => apiFetch<Me>('/auth/me'),
  });
  const resend = useMutation({
    mutationFn: () => apiFetch('/auth/resend-verification', { method: 'POST' }),
  });

  if (!meQuery.data || meQuery.data.emailVerified !== false) return null;

  return (
    <div className="border-b border-amber-200 bg-amber-50 px-6 py-3 text-sm text-amber-900">
      Please confirm your email address. We sent a link to{' '}
      <strong>{meQuery.data.email}</strong>.{' '}
      {resend.isSuccess ? (
        <span className="font-medium">A new link is on its way.</span>
      ) : (
        <button
          type="button"
          className="font-medium underline disabled:opacity-60"
          disabled={resend.isPending}
          onClick={() => resend.mutate()}
        >
          {resend.isPending ? 'Sending…' : 'Send it again'}
        </button>
      )}
      {resend.isError ? (
        <span className="ml-2 text-red-700">
          {resend.error instanceof ApiError ? resend.error.message : 'Could not send.'}
        </span>
      ) : null}
    </div>
  );
}
