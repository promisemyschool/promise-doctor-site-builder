'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { errorMessage, useFeedback } from '@/components/feedback';
import { ImageUploadField } from '@/components/image-upload';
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
  photoUrl: z.string().optional().or(z.literal('')),
  subspecialty: z.string().max(160).optional().or(z.literal('')),
});

type ProfileForm = z.infer<typeof profileSchema>;

/** Existing entries may be plain text or objects; show whichever text they carry. */
function itemLabel(item: unknown): string {
  if (typeof item === 'string') return item;
  if (item && typeof item === 'object') {
    const o = item as Record<string, unknown>;
    const parts = [o.degree ?? o.title ?? o.name, o.institution ?? o.hospital, o.year]
      .filter((x) => typeof x === 'string' || typeof x === 'number')
      .join(', ');
    return parts || JSON.stringify(item);
  }
  return String(item ?? '');
}

type ListKey = 'qualifications' | 'hospitalAffiliations' | 'awards';
const LIST_FIELDS: { key: ListKey; label: string; hint: string }[] = [
  { key: 'qualifications', label: 'Degrees and qualifications', hint: 'e.g. MBBS, FCPS (Medicine)' },
  { key: 'hospitalAffiliations', label: 'Hospital affiliations', hint: 'e.g. Square Hospital, Dhaka' },
  { key: 'awards', label: 'Awards and memberships', hint: 'e.g. Best Young Cardiologist 2022' },
];

function ListEditor({
  label,
  hint,
  items,
  onChange,
}: {
  label: string;
  hint: string;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const v = draft.trim();
    if (!v) return;
    onChange([...items, v]);
    setDraft('');
  };
  return (
    <div className="md:col-span-2">
      <Label className="mb-1.5 block">{label}</Label>
      {items.length ? (
        <ul className="mb-2 space-y-1">
          {items.map((item, i) => (
            <li
              key={`${item}-${i}`}
              className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-1.5 text-sm"
            >
              <span>{item}</span>
              <button
                type="button"
                className="text-xs text-red-600"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex gap-2">
        <Input
          value={draft}
          placeholder={hint}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
        />
        <Button type="button" variant="outline" onClick={add} disabled={!draft.trim()}>
          Add
        </Button>
      </div>
    </div>
  );
}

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
  qualifications?: unknown[] | null;
  hospitalAffiliations?: unknown[] | null;
  awards?: unknown[] | null;
  specialty?: { name: string } | null;
  user?: { fullName: string; email: string; phone: string | null } | null;
};

export default function DoctorProfilePage() {
  const qc = useQueryClient();
  const feedback = useFeedback();
  const [lists, setLists] = useState<Record<ListKey, string[]>>({
    qualifications: [],
    hospitalAffiliations: [],
    awards: [],
  });
  const [listsChanged, setListsChanged] = useState<Partial<Record<ListKey, boolean>>>({});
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
    setLists({
      qualifications: (d.qualifications || []).map(itemLabel),
      hospitalAffiliations: (d.hospitalAffiliations || []).map(itemLabel),
      awards: (d.awards || []).map(itemLabel),
    });
    setListsChanged({});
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
          // Only send lists the doctor edited, so older structured entries are never flattened.
          ...(listsChanged.qualifications ? { qualifications: lists.qualifications } : {}),
          ...(listsChanged.hospitalAffiliations
            ? { hospitalAffiliations: lists.hospitalAffiliations }
            : {}),
          ...(listsChanged.awards ? { awards: lists.awards } : {}),
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['doctor-me-profile'] });
      qc.invalidateQueries({ queryKey: ['doctor-me'] });
      feedback.success('Profile saved.');
    },
    onError: (e) => feedback.error(`Could not save profile: ${errorMessage(e)}`),
  });

  const unsaved = form.formState.isDirty || Object.values(listsChanged).some(Boolean);
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);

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
            <Field label="Full name" note={LOCKED_NOTE}>
              <Input value={doctor.user?.fullName || ''} disabled />
            </Field>
            <Field label="Email" note={LOCKED_NOTE}>
              <Input value={doctor.user?.email || ''} disabled />
            </Field>
            <Field label="Professional title">
              <Input
                placeholder="Consultant Cardiologist"
                {...form.register('professionalTitle')}
              />
            </Field>
            <Field label="Phone" note={LOCKED_NOTE}>
              <Input value={doctor.user?.phone || ''} disabled />
            </Field>
            <Field label="BMDC number">
              <Input {...form.register('bmdcNumber')} />
            </Field>
            <Field label="Years of experience">
              <Input type="number" {...form.register('yearsExperience')} />
            </Field>
            <Field label="Specialty" note={LOCKED_NOTE}>
              <Input value={doctor.specialty?.name || '—'} disabled />
            </Field>
            <Field label="Subspecialty">
              <Input {...form.register('subspecialty')} />
            </Field>
            <Field label="Verification" note="Set by our team after reviewing your documents.">
              <Input value={doctor.verificationStatus.toLowerCase()} disabled className="capitalize" />
            </Field>
            <Field label="Languages (comma-separated)" className="md:col-span-2">
              <Input placeholder="Bangla, English" {...form.register('languages')} />
            </Field>
            <Field label="Profile photo" className="md:col-span-2">
              <ImageUploadField
                label="photo"
                value={form.watch('photoUrl') || ''}
                onChange={(url) => form.setValue('photoUrl', url, { shouldDirty: true })}
              />
            </Field>
            <Field label="Biography" className="md:col-span-2">
              <Textarea rows={5} {...form.register('biography')} />
            </Field>
            {LIST_FIELDS.map((f) => (
              <ListEditor
                key={f.key}
                label={f.label}
                hint={f.hint}
                items={lists[f.key]}
                onChange={(items) => {
                  setLists((l) => ({ ...l, [f.key]: items }));
                  setListsChanged((c) => ({ ...c, [f.key]: true }));
                }}
              />
            ))}
            <div className="md:col-span-2 flex items-center gap-3">
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? 'Saving…' : 'Save profile'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

const LOCKED_NOTE = 'Contact support to change this.';

function Field({
  label,
  children,
  error,
  note,
  className,
}: {
  label: string;
  children: React.ReactNode;
  error?: string;
  note?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label className="mb-1.5 block">{label}</Label>
      {children}
      {note ? <p className="mt-1 text-xs text-slate-500">{note}</p> : null}
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
