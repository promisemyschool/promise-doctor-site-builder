'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ErrorState, LoadingBlock } from '@/components/empty-state';

const profileSchema = z.object({
  professionalTitle: z.string().max(120).optional().or(z.literal('')),
  bmdcNumber: z.string().max(40).optional().or(z.literal('')),
  biography: z.string().max(4000).optional().or(z.literal('')),
  languages: z.string().max(200).optional().or(z.literal('')),
  yearsExperience: z.coerce.number().min(0).max(80).optional(),
  photoUrl: z.string().url().optional().or(z.literal('')),
  subspecialty: z.string().max(160).optional().or(z.literal('')),
});

type ProfileForm = z.infer<typeof profileSchema>;

type DoctorProfile = {
  id: string;
  verificationStatus: string;
  professionalTitle: string | null;
  bmdcNumber: string | null;
  biography?: string | null;
  languages?: string[] | null;
  yearsExperience?: number | null;
  photoUrl?: string | null;
  subspecialty?: string | null;
  specialty?: { name: string } | null;
  user?: { fullName: string; email: string; phone: string | null } | null;
};

export default function DoctorProfilePage() {
  const qc = useQueryClient();
  const doctorQuery = useQuery({
    queryKey: ['doctor-me-profile'],
    queryFn: () => apiFetch<DoctorProfile>('/doctors/me/profile'),
  });

  const form = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      professionalTitle: '',
      bmdcNumber: '',
      biography: '',
      languages: '',
      yearsExperience: undefined,
      photoUrl: '',
      subspecialty: '',
    },
  });

  useEffect(() => {
    const d = doctorQuery.data;
    if (!d) return;
    form.reset({
      professionalTitle: d.professionalTitle || '',
      bmdcNumber: d.bmdcNumber || '',
      biography: d.biography || '',
      languages: (d.languages || []).join(', '),
      yearsExperience: d.yearsExperience ?? undefined,
      photoUrl: d.photoUrl || '',
      subspecialty: d.subspecialty || '',
    });
  }, [doctorQuery.data, form]);

  const saveMutation = useMutation({
    mutationFn: (values: ProfileForm) =>
      apiFetch('/doctors/me/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          professionalTitle: values.professionalTitle || undefined,
          bmdcNumber: values.bmdcNumber || undefined,
          biography: values.biography || undefined,
          languages: values.languages
            ? values.languages.split(',').map((s) => s.trim()).filter(Boolean)
            : [],
          yearsExperience: values.yearsExperience ?? undefined,
          photoUrl: values.photoUrl || undefined,
          subspecialty: values.subspecialty || undefined,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['doctor-me-profile'] });
      qc.invalidateQueries({ queryKey: ['doctor-me'] });
    },
  });

  if (doctorQuery.isLoading) return <LoadingBlock />;
  if (doctorQuery.isError || !doctorQuery.data) {
    return <ErrorState message="Could not load doctor profile." />;
  }

  const doctor = doctorQuery.data;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Professional profile
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          This information appears on your public website and appointment flows.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile details</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4 md:grid-cols-2"
            onSubmit={form.handleSubmit((v) => saveMutation.mutate(v))}
          >
            <Field label="Full name">
              <Input value={doctor.user?.fullName || ''} disabled />
            </Field>
            <Field label="Email">
              <Input value={doctor.user?.email || ''} disabled />
            </Field>
            <Field label="Professional title">
              <Input
                placeholder="Consultant Cardiologist"
                {...form.register('professionalTitle')}
              />
            </Field>
            <Field label="Phone">
              <Input value={doctor.user?.phone || ''} disabled />
            </Field>
            <Field label="BMDC number">
              <Input {...form.register('bmdcNumber')} />
            </Field>
            <Field label="Years of experience">
              <Input type="number" {...form.register('yearsExperience')} />
            </Field>
            <Field label="Specialty">
              <Input value={doctor.specialty?.name || '—'} disabled />
            </Field>
            <Field label="Subspecialty">
              <Input {...form.register('subspecialty')} />
            </Field>
            <Field label="Verification">
              <Input value={doctor.verificationStatus} disabled className="capitalize" />
            </Field>
            <Field label="Languages (comma-separated)" className="md:col-span-2">
              <Input placeholder="Bangla, English" {...form.register('languages')} />
            </Field>
            <Field label="Photo URL" className="md:col-span-2">
              <Input placeholder="https://..." {...form.register('photoUrl')} />
            </Field>
            <Field label="Biography" className="md:col-span-2">
              <Textarea rows={5} {...form.register('biography')} />
            </Field>
            <div className="md:col-span-2 flex items-center gap-3">
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? 'Saving…' : 'Save profile'}
              </Button>
              {saveMutation.isSuccess ? (
                <span className="text-sm text-teal-700">Saved</span>
              ) : null}
              {saveMutation.isError ? (
                <span className="text-sm text-red-600">
                  {(saveMutation.error as Error).message || 'Save failed'}
                </span>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({
  label,
  children,
  error,
  className,
}: {
  label: string;
  children: React.ReactNode;
  error?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label className="mb-1.5 block">{label}</Label>
      {children}
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
