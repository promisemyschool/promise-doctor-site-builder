'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginInput } from '@doctorsite/validation';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiFetch, ApiError } from '@/lib/api';
import { setTokens } from '@/lib/auth-storage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type LoginResponse = {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    roles: string[];
  };
};

const DEMO_ACCOUNTS = {
  doctor: { email: 'doctor@doctorsite.app', password: 'DoctorSite123!' },
  admin: { email: 'admin@doctorsite.app', password: 'ChangeMeAdmin123!' },
} as const;

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: DEMO_ACCOUNTS.doctor,
  });

  function fillAccount(account: keyof typeof DEMO_ACCOUNTS) {
    setValue('email', DEMO_ACCOUNTS[account].email, { shouldValidate: true });
    setValue('password', DEMO_ACCOUNTS[account].password, { shouldValidate: true });
  }

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      const data = await apiFetch<LoginResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      setTokens(data.accessToken, data.refreshToken);
      queryClient.clear();
      const next = params.get('next');
      const isAdmin = data.user.roles?.some((r) =>
        ['SUPER_ADMIN', 'PLATFORM_ADMIN'].includes(r),
      );
      const fallback = isAdmin ? '/admin' : '/dashboard';
      const nextAllowed =
        !!next &&
        ((isAdmin && next.startsWith('/admin')) ||
          (!isAdmin &&
            (next.startsWith('/dashboard') ||
              next.startsWith('/preview') ||
              next.startsWith('/about') ||
              next.startsWith('/services') ||
              next.startsWith('/contact'))));
      router.push(nextAllowed ? next : fallback);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed');
    }
  });

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <p className="mb-1 text-sm font-medium text-teal-700">Doctor Pages</p>
        <CardTitle className="text-xl">Sign in to your account</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800"
              onClick={() => fillAccount('doctor')}
            >
              Doctor demo
            </button>
            <button
              type="button"
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
              onClick={() => fillAccount('admin')}
            >
              Admin demo
            </button>
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="username" {...register('email')} />
            {errors.email && (
              <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
            )}
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              {...register('password')}
            />
            {errors.password && (
              <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
            )}
          </div>
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}
          <Button className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-600">
          New doctor?{' '}
          <Link href="/register" className="font-medium text-teal-700 hover:underline">
            Create an account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
