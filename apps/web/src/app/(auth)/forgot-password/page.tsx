'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CaptchaWidget, captchaHeaders, turnstileSiteKey } from '@doctorsite/template-engine';
import { apiFetch, ApiError } from '@/lib/api';
import { clearTokens } from '@/lib/auth-storage';
import { AuthShell } from '@/components/auth/auth-shell';
import {
  Alert,
  Field,
  OtpInput,
  PasswordInput,
  PhoneInput,
  PrimaryButton,
  Segmented,
  TextInput,
  TextLink,
  formatBdPhone,
  isValidBdNational,
  useCountdown,
} from '@/components/auth/fields';

type Channel = 'sms' | 'email';

function passwordProblem(pw: string): string | null {
  if (pw.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Z]/.test(pw) || !/[a-z]/.test(pw)) return 'Use upper and lower case letters.';
  if (!/\d/.test(pw)) return 'Include a number.';
  return null;
}

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [channel, setChannel] = useState<Channel>('sms');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'enter' | 'reset' | 'done'>('enter');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);
  const countdown = useCountdown();

  const target = channel === 'sms' ? { channel, phone } : { channel, email };

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    if (channel === 'sms' && !isValidBdNational(phone)) {
      return setError('Enter a valid Bangladesh mobile number, like 1712-345678.');
    }
    if (channel === 'email' && !/^\S+@\S+\.\S+$/.test(email)) {
      return setError('Enter a valid email address.');
    }
    if (turnstileSiteKey() && !captcha) return setError('Please complete the security check.');
    setBusy(true);
    try {
      const res = await apiFetch<{ resendIn: number }>('/auth/otp/request', {
        method: 'POST',
        headers: captchaHeaders(captcha),
        body: JSON.stringify({ ...target, purpose: 'reset' }),
      });
      countdown.start(res.resendIn ?? 60);
      setStep('reset');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send the code.');
    } finally {
      setBusy(false);
      setCaptchaReset((n) => n + 1);
    }
  }

  async function reset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (code.length !== 4) return setError('Enter the 4-digit code.');
    const problem = passwordProblem(password);
    if (problem) return setError(problem);
    if (password !== confirm) return setError('The two passwords do not match.');
    setBusy(true);
    try {
      await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ ...target, code, password }),
      });
      clearTokens();
      setStep('done');
      setTimeout(() => router.push('/login'), 2500);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reset the password.');
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title={step === 'done' ? 'Password changed' : 'Reset your password'}
      subtitle={
        step === 'enter'
          ? "We'll send a 4-digit code to confirm it's you."
          : step === 'reset'
            ? undefined
            : undefined
      }
      footer={
        <>
          Remembered it?{' '}
          <Link href="/login" className="font-semibold !text-[var(--color-primary)] hover:underline">
            Back to sign in
          </Link>
        </>
      }
    >
      {step === 'done' ? (
        <Alert tone="info">
          Your password has been changed and you&apos;ve been signed out on all devices. Taking you
          to sign in…
        </Alert>
      ) : step === 'enter' ? (
        <form className="space-y-5" onSubmit={sendCode} noValidate>
          <Segmented<Channel>
            label="Send the code to"
            value={channel}
            onChange={(v) => {
              setChannel(v);
              setError(null);
            }}
            options={[
              { value: 'sms', label: 'Mobile number' },
              { value: 'email', label: 'Email' },
            ]}
          />
          {channel === 'sms' ? (
            <Field label="Mobile number" htmlFor="phone" required>
              <PhoneInput id="phone" value={phone} onChange={setPhone} autoFocus />
            </Field>
          ) : (
            <Field label="Email address" htmlFor="email" required>
              <TextInput
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus
              />
            </Field>
          )}
          <CaptchaWidget onToken={setCaptcha} resetKey={captchaReset} />
          {error ? <Alert>{error}</Alert> : null}
          <PrimaryButton type="submit" busy={busy}>
            Send code
          </PrimaryButton>
        </form>
      ) : (
        <form className="space-y-5" onSubmit={reset} noValidate>
          <p className="text-sm text-[var(--color-ink-soft)]">
            Enter the code sent to{' '}
            <strong className="text-[var(--color-foreground)]">
              {channel === 'sms' ? formatBdPhone(phone) : email}
            </strong>{' '}
            and choose a new password.{' '}
            <button
              type="button"
              className="font-semibold text-[var(--color-primary)] hover:underline"
              onClick={() => {
                setStep('enter');
                setError(null);
              }}
            >
              Change
            </button>
          </p>
          <Field label="Verification code" required>
            <OtpInput value={code} onChange={setCode} listenSms={channel === 'sms'} disabled={busy} />
          </Field>
          <Field label="New password" htmlFor="password" required hint="8+ characters, upper and lower case, and a number.">
            <PasswordInput
              id="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <Field label="Confirm new password" htmlFor="confirm" required>
            <PasswordInput
              id="confirm"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </Field>
          {error ? <Alert>{error}</Alert> : null}
          <PrimaryButton type="submit" busy={busy}>
            Set new password
          </PrimaryButton>
          <div className="space-y-3 text-center">
            <CaptchaWidget onToken={setCaptcha} resetKey={captchaReset} />
            {countdown.left > 0 ? (
              <p className="text-sm text-[var(--color-muted)]">Resend code in {countdown.left}s</p>
            ) : (
              <TextLink onClick={() => void sendCode()}>Resend code</TextLink>
            )}
          </div>
        </form>
      )}
    </AuthShell>
  );
}
