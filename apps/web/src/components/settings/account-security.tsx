'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { clearTokens } from '@/lib/auth-storage';
import { useLang, useT } from '@/lib/i18n';
import { useMe } from '@/lib/use-me';
import { errorMessage, useFeedback } from '@/components/feedback';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-slate-700">{children}</CardContent>
    </Card>
  );
}

function Field(props: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const { label, ...input } = props;
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      <Input {...input} />
    </label>
  );
}

export function LanguageCard() {
  const t = useT();
  const { lang, setLang } = useLang();
  return (
    <Section title={t('Language')}>
      <div className="flex gap-2">
        {(['en', 'bn'] as const).map((l) => (
          <Button key={l} variant={lang === l ? 'primary' : 'outline'} size="sm" onClick={() => setLang(l)}>
            {l === 'en' ? 'English' : 'বাংলা'}
          </Button>
        ))}
      </div>
      <p className="text-xs text-slate-500">
        Menus, the overview and appointment actions are translated. Other screens are still in English.
      </p>
    </Section>
  );
}

export function TwoStepCard() {
  const t = useT();
  const qc = useQueryClient();
  const feedback = useFeedback();
  const me = useMe();
  const [password, setPassword] = useState('');
  const enabled = !!me.data?.twoFactorEnabled;
  const toggle = useMutation({
    mutationFn: () =>
      apiFetch('/auth/two-factor', {
        method: 'POST',
        body: JSON.stringify({ enabled: !enabled, password }),
      }),
    onSuccess: () => {
      setPassword('');
      qc.invalidateQueries({ queryKey: ['auth-me'] });
      feedback.success(enabled ? 'Two-step sign-in turned off.' : 'Two-step sign-in turned on.');
    },
    onError: (e) => feedback.error(errorMessage(e)),
  });
  return (
    <Section title={t('Two-step sign-in')}>
      <p>
        {enabled
          ? 'On. Signing in needs your password and a code sent to your mobile.'
          : 'Off. Turn it on to require a mobile code as well as your password.'}
      </p>
      <Field label="Your password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <Button disabled={!password || toggle.isPending} onClick={() => toggle.mutate()}>
        {enabled ? 'Turn off' : 'Turn on'}
      </Button>
    </Section>
  );
}

export function PhoneCard() {
  const t = useT();
  const qc = useQueryClient();
  const feedback = useFeedback();
  const me = useMe();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState(false);
  const request = useMutation({
    mutationFn: () => apiFetch('/auth/phone/request', { method: 'POST', body: JSON.stringify({ phone }) }),
    onSuccess: () => {
      setSent(true);
      feedback.success('Code sent to the new number.');
    },
    onError: (e) => feedback.error(errorMessage(e)),
  });
  const confirm = useMutation({
    mutationFn: () =>
      apiFetch('/auth/phone/confirm', { method: 'POST', body: JSON.stringify({ phone, code, password }) }),
    onSuccess: () => {
      setPhone('');
      setCode('');
      setPassword('');
      setSent(false);
      qc.invalidateQueries();
      feedback.success('Mobile number changed.');
    },
    onError: (e) => feedback.error(errorMessage(e)),
  });
  return (
    <Section title={t('Change mobile number')}>
      <p>Current: {me.data?.phone || '—'}. You sign in and get booking alerts on this number.</p>
      <Field label="New mobile number" type="tel" placeholder="01XXXXXXXXX" value={phone} onChange={(e) => { setPhone(e.target.value); setSent(false); }} />
      {sent ? (
        <>
          <Field label="4-digit code" inputMode="numeric" maxLength={4} value={code} onChange={(e) => setCode(e.target.value)} />
          <Field label="Your password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button disabled={code.length !== 4 || !password || confirm.isPending} onClick={() => confirm.mutate()}>
            Confirm new number
          </Button>
        </>
      ) : (
        <Button variant="outline" disabled={phone.trim().length < 11 || request.isPending} onClick={() => request.mutate()}>
          Send code
        </Button>
      )}
    </Section>
  );
}

export function SessionsCard() {
  const t = useT();
  const feedback = useFeedback();
  const signOut = useMutation({
    mutationFn: () => apiFetch('/auth/sign-out-all', { method: 'POST' }),
    onSuccess: () => {
      clearTokens();
      window.location.assign('/login');
    },
    onError: (e) => feedback.error(errorMessage(e)),
  });
  return (
    <Section title={t('Sign out everywhere')}>
      <p>Lost a phone or used a shared computer? This ends every sign-in, including this one.</p>
      <Button variant="outline" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
        {t('Sign out everywhere')}
      </Button>
    </Section>
  );
}

type Staff = { id: string; fullName: string; phone: string | null };

export function StaffCard() {
  const t = useT();
  const qc = useQueryClient();
  const feedback = useFeedback();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const list = useQuery({ queryKey: ['staff'], queryFn: () => apiFetch<Staff[]>('/staff') });
  const add = useMutation({
    mutationFn: () => apiFetch('/staff', { method: 'POST', body: JSON.stringify({ fullName, phone, password }) }),
    onSuccess: () => {
      setFullName('');
      setPhone('');
      setPassword('');
      qc.invalidateQueries({ queryKey: ['staff'] });
      feedback.success('Staff account added.');
    },
    onError: (e) => feedback.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => apiFetch(`/staff/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['staff'] }),
    onError: (e) => feedback.error(errorMessage(e)),
  });
  return (
    <Section title={t('Staff accounts')}>
      <p>Give your assistant their own login for appointments, so you never share your password.</p>
      {(list.data ?? []).map((s) => (
        <div key={s.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
          <span>
            {s.fullName} · {s.phone}
          </span>
          <Button
            variant="danger"
            size="sm"
            onClick={async () => {
              if (await feedback.confirm({ title: `Remove ${s.fullName}?`, message: 'They are signed out and can no longer sign in.', confirmLabel: 'Remove' })) {
                remove.mutate(s.id);
              }
            }}
          >
            Remove
          </Button>
        </div>
      ))}
      <Field label="Name *" value={fullName} onChange={(e) => setFullName(e.target.value)} />
      <Field label="Mobile number *" type="tel" placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <Field label="Temporary password * (8+ with upper, lower case and a number)" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <Button disabled={fullName.trim().length < 2 || !phone || password.length < 8 || add.isPending} onClick={() => add.mutate()}>
        Add staff account
      </Button>
    </Section>
  );
}

export function ExportCard() {
  const t = useT();
  const feedback = useFeedback();
  const download = useMutation({
    mutationFn: async () => {
      const [profile, chambers, services, patients] = await Promise.all([
        apiFetch('/doctors/me/profile'),
        apiFetch('/chambers'),
        apiFetch('/services'),
        apiFetch('/appointments/patients'),
      ]);
      const url = URL.createObjectURL(
        new Blob([JSON.stringify({ profile, chambers, services, patients }, null, 2)], { type: 'application/json' }),
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = 'doctor-pages-data.json';
      link.click();
      URL.revokeObjectURL(url);
    },
    onError: (e) => feedback.error(errorMessage(e)),
  });
  return (
    <Section title={t('Download your data')}>
      <p>Your profile, chambers, services and patient list as one file.</p>
      <Button variant="outline" disabled={download.isPending} onClick={() => download.mutate()}>
        Download
      </Button>
    </Section>
  );
}
