'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  registerDoctorSchema,
  type RegisterDoctorInput,
} from '@doctorsite/validation';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { apiFetch, ApiError } from '@/lib/api';
import { setTokens } from '@/lib/auth-storage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type Specialty = { id: string; name: string; slug: string };

type RegisterResponse = {
  accessToken: string;
  refreshToken: string;
};

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const specialtiesQuery = useQuery({
    queryKey: ['specialties'],
    queryFn: () => apiFetch<Specialty[]>('/specialties'),
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterDoctorInput>({
    resolver: zodResolver(registerDoctorSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      const payload = {
        ...values,
        professionalTitle: values.professionalTitle || undefined,
        phone: values.phone || undefined,
        bmdcNumber: values.bmdcNumber || undefined,
      };
      const data = await apiFetch<RegisterResponse>('/auth/register/doctor', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setTokens(data.accessToken, data.refreshToken);
      router.push('/dashboard/website');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed');
    }
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,#d9f3ee,transparent_45%),#f7faf9] px-4 py-10">
      <Card className="w-full max-w-xl">
        <CardHeader>
          <p className="mb-1 text-sm font-medium text-teal-700">Doctor Pages</p>
          <CardTitle className="text-xl">Register as a doctor</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit}>
            <div className="md:col-span-2">
              <Label htmlFor="fullName">Full name</Label>
              <Input id="fullName" {...register('fullName')} />
              {errors.fullName && (
                <p className="mt-1 text-sm text-red-600">{errors.fullName.message}</p>
              )}
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="clinicName">Clinic / practice name</Label>
              <Input id="clinicName" {...register('clinicName')} />
              {errors.clinicName && (
                <p className="mt-1 text-sm text-red-600">{errors.clinicName.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" {...register('email')} />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" {...register('password')} />
              {errors.password && (
                <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="specialtyId">Specialty</Label>
              <select
                id="specialtyId"
                className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30"
                {...register('specialtyId')}
                defaultValue=""
              >
                <option value="" disabled>
                  Select specialty
                </option>
                {(specialtiesQuery.data || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              {errors.specialtyId && (
                <p className="mt-1 text-sm text-red-600">{errors.specialtyId.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="phone">Phone (optional)</Label>
              <Input id="phone" {...register('phone')} />
            </div>
            <div>
              <Label htmlFor="professionalTitle">Title (optional)</Label>
              <Input id="professionalTitle" {...register('professionalTitle')} />
            </div>
            <div>
              <Label htmlFor="bmdcNumber">BMDC number (optional)</Label>
              <Input id="bmdcNumber" {...register('bmdcNumber')} />
            </div>
            {error && (
              <div className="md:col-span-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}
            <div className="md:col-span-2">
              <Button className="w-full" disabled={isSubmitting || specialtiesQuery.isLoading}>
                {isSubmitting ? 'Creating account…' : 'Create account'}
              </Button>
            </div>
          </form>
          <p className="mt-4 text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link href="/login" className="font-medium text-teal-700 hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
