'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { CaptchaWidget, captchaHeaders, turnstileSiteKey } from '@doctorsite/template-engine';
import { apiFetch, ApiError } from '@/lib/api';
import { AuthShell } from '@/components/auth/auth-shell';
import {
  Alert,
  Field,
  OtpInput,
  PasswordInput,
  PhoneInput,
  PrimaryButton,
  TextInput,
  TextLink,
  formatBdPhone,
  inputClass,
  isValidBdNational,
  useCountdown,
} from '@/components/auth/fields';
import { type AuthResponse, useAuthRedirect } from '@/components/auth/use-auth-redirect';

type Specialty = { id: string; name: string; slug: string };

type Form = {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  clinicName: string;
  specialtyId: string;
  professionalTitle: string;
  bmdcNumber: string;
};

const EMPTY: Form = {
  fullName: '',
  phone: '',
  email: '',
  password: '',
  clinicName: '',
  specialtyId: '',
  professionalTitle: '',
  bmdcNumber: '',
};

function validate(f: Form, agreed: boolean) {
  const e: Partial<Record<keyof Form | 'agreed', string>> = {};
  if (f.fullName.trim().length < 2) e.fullName = 'Enter your full name.';
  if (!isValidBdNational(f.phone)) e.phone = 'Enter a valid Bangladesh mobile number.';
  if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email or leave it empty.';
  if (f.password.length < 8 || !/[A-Z]/.test(f.password) || !/[a-z]/.test(f.password) || !/\d/.test(f.password))
    e.password = 'Use 8+ characters with upper and lower case letters and a number.';
  if (f.clinicName.trim().length < 2) e.clinicName = 'Enter your clinic or practice name.';
  if (!f.specialtyId) e.specialtyId = 'Choose your specialty.';
  if (!agreed) e.agreed = 'Please accept the terms to continue.';
  return e;
}

function PasswordChecks({ value }: { value: string }) {
  const checks = [
    { ok: value.length >= 8, label: '8+ characters' },
    { ok: /[A-Z]/.test(value) && /[a-z]/.test(value), label: 'Upper & lower case' },
    { ok: /\d/.test(value), label: 'A number' },
  ];
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
      {checks.map((c) => (
        <li
          key={c.label}
          className={`text-xs ${c.ok ? 'text-[var(--color-primary)]' : 'text-[var(--color-muted)]'}`}
        >
          {c.ok ? '✓' : '○'} {c.label}
        </li>
      ))}
    </ul>
  );
}

export function RegisterForm() {
  const finish = useAuthRedirect();
  const template = useSearchParams().get('template');
  const [form, setForm] = useState<Form>(EMPTY);
  const [agreed, setAgreed] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<ReturnType<typeof validate>>({});
  const [step, setStep] = useState<'details' | 'verify'>('details');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);
  const countdown = useCountdown();

  const specialties = useQuery({
    queryKey: ['specialties'],
    queryFn: () => apiFetch<Specialty[]>('/specialties'),
  });

  const set = (k: keyof Form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  async function sendCode() {
    setError(null);
    if (turnstileSiteKey() && !captcha) {
      setError('Please complete the security check.');
      return false;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ resendIn: number }>('/auth/otp/request', {
        method: 'POST',
        headers: captchaHeaders(captcha),
        body: JSON.stringify({ channel: 'sms', phone: form.phone, purpose: 'register' }),
      });
      countdown.start(res.resendIn ?? 60);
      return true;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send the code.');
      return false;
    } finally {
      setBusy(false);
      setCaptchaReset((n) => n + 1);
    }
  }

  async function onContinue(e: React.FormEvent) {
    e.preventDefault();
    const v = validate(form, agreed);
    if (!v.password && confirmPassword !== form.password) {
      v.password = 'The two passwords do not match.';
    }
    setErrors(v);
    if (Object.values(v).some(Boolean)) {
      setError('Please fix the highlighted fields.');
      return;
    }
    if (await sendCode()) {
      setCode('');
      setStep('verify');
    }
  }

  async function createAccount(value = code) {
    if (value.length !== 4 || busy) return;
    setError(null);
    setBusy(true);
    try {
      const data = await apiFetch<AuthResponse>('/auth/register/doctor', {
        method: 'POST',
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          phone: form.phone,
          email: form.email.trim() || undefined,
          password: form.password,
          clinicName: form.clinicName.trim(),
          specialtyId: form.specialtyId,
          professionalTitle: form.professionalTitle.trim() || undefined,
          bmdcNumber: form.bmdcNumber.trim() || undefined,
          otpCode: value,
        }),
      });
      finish(
        data,
        template ? `/dashboard/website?template=${encodeURIComponent(template)}` : '/dashboard/website',
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed.');
      setCode('');
      setBusy(false);
    }
  }

  const stepper = (
    <ol className="mb-6 flex items-center gap-3 text-xs font-medium">
      {['Your details', 'Verify mobile'].map((label, i) => {
        const active = (step === 'details' ? 0 : 1) === i;
        const done = step === 'verify' && i === 0;
        return (
          <li key={label} className="flex items-center gap-2">
            <span
              className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] ${
                active || done
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'border border-[var(--color-rule)] text-[var(--color-muted)]'
              }`}
            >
              {done ? '✓' : i + 1}
            </span>
            <span className={active ? 'text-[var(--color-foreground)]' : 'text-[var(--color-muted)]'}>
              {label}
            </span>
            {i === 0 ? <span aria-hidden className="mx-1 h-px w-8 bg-[var(--color-rule)]" /> : null}
          </li>
        );
      })}
    </ol>
  );

  return (
    <AuthShell
      title={step === 'details' ? 'Create your account' : 'Verify your mobile'}
      subtitle={
        step === 'details'
          ? 'Set up your practice website in minutes. Free to start.'
          : undefined
      }
      footer={
        <>
          Already have an account?{' '}
          <Link href="/login" className="font-semibold !text-[var(--color-primary)] hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {stepper}
      {step === 'verify' ? (
        <div className="space-y-5">
          <div>
            <p className="text-sm text-[var(--color-ink-soft)]">
              Enter the 4-digit code sent by SMS to{' '}
              <strong className="text-[var(--color-foreground)]">{formatBdPhone(form.phone)}</strong>.
            </p>
            <button
              type="button"
              className="mt-1 text-sm font-semibold text-[var(--color-primary)] hover:underline"
              onClick={() => {
                setStep('details');
                setError(null);
              }}
            >
              Edit details
            </button>
          </div>
          <Field label="Verification code" required>
            <OtpInput
              value={code}
              onChange={setCode}
              onComplete={(v) => void createAccount(v)}
              listenSms
              disabled={busy}
              invalid={!!error}
            />
          </Field>
          {error ? <Alert>{error}</Alert> : null}
          <PrimaryButton busy={busy} disabled={code.length !== 4} onClick={() => void createAccount()}>
            Create account
          </PrimaryButton>
          <div className="space-y-3 text-center">
            <CaptchaWidget onToken={setCaptcha} resetKey={captchaReset} />
            {countdown.left > 0 ? (
              <p className="text-sm text-[var(--color-muted)]">
                Didn&apos;t get it? Resend in {countdown.left}s
              </p>
            ) : (
              <TextLink onClick={() => void sendCode()}>Resend code</TextLink>
            )}
          </div>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={onContinue} noValidate>
          <Field label="Full name" htmlFor="fullName" required error={errors.fullName}>
            <TextInput
              id="fullName"
              autoComplete="name"
              placeholder="Dr. Ayesha Rahman"
              value={form.fullName}
              onChange={(e) => set('fullName')(e.target.value)}
              aria-invalid={!!errors.fullName || undefined}
            />
          </Field>
          <Field
            label="Mobile number"
            htmlFor="phone"
            required
            error={errors.phone}
            hint="We'll text a 4-digit code to verify it. Patients' booking alerts go here too."
          >
            <PhoneInput id="phone" value={form.phone} onChange={set('phone')} invalid={!!errors.phone} />
          </Field>
          <Field
            label="Email"
            htmlFor="email"
            optional
            error={errors.email}
            hint="Lets you sign in and get receipts by email too."
          >
            <TextInput
              id="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => set('email')(e.target.value)}
              aria-invalid={!!errors.email || undefined}
            />
          </Field>
          <Field label="Password" htmlFor="password" required error={errors.password}>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => set('password')(e.target.value)}
              aria-invalid={!!errors.password || undefined}
            />
            <PasswordChecks value={form.password} />
          </Field>
          <Field label="Confirm password" htmlFor="confirmPassword" required>
            <PasswordInput
              id="confirmPassword"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </Field>

          <div className="pt-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--color-muted)]">
              Your practice
            </p>
          </div>
          <Field label="Clinic or practice name" htmlFor="clinicName" required error={errors.clinicName}>
            <TextInput
              id="clinicName"
              autoComplete="organization"
              placeholder="Rahman Heart Care"
              value={form.clinicName}
              onChange={(e) => set('clinicName')(e.target.value)}
              aria-invalid={!!errors.clinicName || undefined}
            />
          </Field>
          <Field label="Specialty" htmlFor="specialtyId" required error={errors.specialtyId}>
            <select
              id="specialtyId"
              className={`${inputClass} cursor-pointer`}
              value={form.specialtyId}
              onChange={(e) => set('specialtyId')(e.target.value)}
              aria-invalid={!!errors.specialtyId || undefined}
            >
              <option value="">{specialties.isLoading ? 'Loading…' : 'Choose a specialty'}</option>
              {(specialties.data ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" htmlFor="professionalTitle" optional>
              <TextInput
                id="professionalTitle"
                placeholder="MBBS, FCPS"
                value={form.professionalTitle}
                onChange={(e) => set('professionalTitle')(e.target.value)}
              />
            </Field>
            <Field label="BMDC number" htmlFor="bmdcNumber" optional>
              <TextInput
                id="bmdcNumber"
                placeholder="A-12345"
                value={form.bmdcNumber}
                onChange={(e) => set('bmdcNumber')(e.target.value)}
              />
            </Field>
          </div>

          <div>
            <label className="flex items-start gap-3 text-sm text-[var(--color-ink-soft)]">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 flex-none accent-[var(--color-primary)]"
                checked={agreed}
                onChange={(e) => {
                  setAgreed(e.target.checked);
                  setErrors((er) => ({ ...er, agreed: undefined }));
                }}
              />
              <span>
                I agree to the{' '}
                <Link href="/terms" target="_blank" className="font-semibold !text-[var(--color-primary)] underline">
                  Terms
                </Link>
                ,{' '}
                <Link href="/privacy" target="_blank" className="font-semibold !text-[var(--color-primary)] underline">
                  Privacy Policy
                </Link>{' '}
                and{' '}
                <Link href="/data-processing" target="_blank" className="font-semibold !text-[var(--color-primary)] underline">
                  Patient Data terms
                </Link>
                <span className="ml-0.5 text-[var(--color-secondary)]" aria-hidden>
                  *
                </span>
              </span>
            </label>
            {errors.agreed ? <p className="mt-1.5 text-sm text-red-600">{errors.agreed}</p> : null}
          </div>
          <CaptchaWidget onToken={setCaptcha} resetKey={captchaReset} />
          {error ? <Alert>{error}</Alert> : null}
          <PrimaryButton type="submit" busy={busy}>
            Continue
          </PrimaryButton>
          <p className="text-center text-xs text-[var(--color-muted)]">
            <span className="text-[var(--color-secondary)]">*</span> Required fields
          </p>
        </form>
      )}
    </AuthShell>
  );
}
