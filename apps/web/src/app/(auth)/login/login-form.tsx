'use client';

import Link from 'next/link';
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
  Segmented,
  TextInput,
  TextLink,
  formatBdPhone,
  isValidBdNational,
  useCountdown,
} from '@/components/auth/fields';
import { type AuthResponse, useAuthRedirect } from '@/components/auth/use-auth-redirect';

type Mode = 'otp' | 'password';
type Channel = 'sms' | 'email';

const SHOW_DEMO = process.env.NEXT_PUBLIC_SHOW_DEMO_LOGIN === 'true';

function errorText(err: unknown, fallback: string) {
  return err instanceof ApiError ? err.message : fallback;
}

export function LoginForm() {
  const finish = useAuthRedirect();
  const [remember, setRemember] = useState(true);
  const [mode, setMode] = useState<Mode>('otp');
  const [channel, setChannel] = useState<Channel>('sms');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'enter' | 'code'>('enter');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [captcha, setCaptcha] = useState('');
  const [captchaReset, setCaptchaReset] = useState(0);
  const countdown = useCountdown();

  const target = channel === 'sms' ? { channel, phone } : { channel, email };
  const targetLabel = channel === 'sms' ? formatBdPhone(phone) : email;

  function switchMode(next: Mode) {
    setMode(next);
    setStep('enter');
    setCode('');
    setError(null);
  }

  function validTarget() {
    if (channel === 'sms' && !isValidBdNational(phone)) {
      setError('Enter a valid Bangladesh mobile number, like 1712-345678.');
      return false;
    }
    if (channel === 'email' && !/^\S+@\S+\.\S+$/.test(email)) {
      setError('Enter a valid email address.');
      return false;
    }
    return true;
  }

  async function sendCode() {
    setError(null);
    if (!validTarget()) return;
    if (turnstileSiteKey() && !captcha) {
      setError('Please complete the security check.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ resendIn: number }>('/auth/otp/request', {
        method: 'POST',
        headers: captchaHeaders(captcha),
        body: JSON.stringify({ ...target, purpose: 'login' }),
      });
      setStep('code');
      setCode('');
      countdown.start(res.resendIn ?? 60);
    } catch (err) {
      setError(errorText(err, 'Could not send the code. Try again.'));
    } finally {
      setBusy(false);
      setCaptchaReset((n) => n + 1);
    }
  }

  async function verify(value = code) {
    if (value.length !== 4 || busy) return;
    setError(null);
    setBusy(true);
    try {
      const data = await apiFetch<AuthResponse>('/auth/otp/login', {
        method: 'POST',
        body: JSON.stringify({ ...target, code: value }),
      });
      finish(data, undefined, remember);
    } catch (err) {
      setError(errorText(err, 'That code did not work.'));
      setCode('');
      setBusy(false);
    }
  }

  async function passwordLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!validTarget()) return;
    if (password.length < 8) {
      setError('Enter your password (at least 8 characters).');
      return;
    }
    setBusy(true);
    try {
      const data = await apiFetch<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: channel === 'sms' ? `+880${phone}` : email,
          password,
        }),
      });
      finish(data, undefined, remember);
    } catch (err) {
      setError(errorText(err, 'Sign in failed.'));
      setBusy(false);
    }
  }

  function fillDemo(which: 'doctor' | 'admin') {
    setMode('password');
    setChannel('email');
    setEmail(
      (which === 'doctor'
        ? process.env.NEXT_PUBLIC_DEMO_DOCTOR_EMAIL
        : process.env.NEXT_PUBLIC_DEMO_ADMIN_EMAIL) || '',
    );
    setPassword(
      (which === 'doctor'
        ? process.env.NEXT_PUBLIC_DEMO_DOCTOR_PASSWORD
        : process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD) || '',
    );
  }

  const identifierField =
    channel === 'sms' ? (
      <Field label="Mobile number" htmlFor="phone" required>
        <PhoneInput id="phone" value={phone} onChange={setPhone} autoFocus />
      </Field>
    ) : (
      <Field label="Email address" htmlFor="email" required>
        <TextInput
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoFocus
        />
      </Field>
    );

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to manage your website and appointments."
      footer={
        <>
          New to Doctor Pages?{' '}
          <Link href="/register" className="font-semibold !text-[var(--color-primary)] hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <div className="space-y-5">
        <Segmented<Mode>
          label="Sign-in method"
          value={mode}
          onChange={switchMode}
          options={[
            { value: 'otp', label: 'One-time code' },
            { value: 'password', label: 'Password' },
          ]}
        />

        {step === 'code' && mode === 'otp' ? (
          <div className="space-y-5">
            <div>
              <p className="text-sm text-[var(--color-ink-soft)]">
                Enter the 4-digit code we sent to{' '}
                <strong className="text-[var(--color-foreground)]">{targetLabel}</strong>.
              </p>
              <button
                type="button"
                className="mt-1 text-sm font-semibold text-[var(--color-primary)] hover:underline"
                onClick={() => {
                  setStep('enter');
                  setError(null);
                }}
              >
                Change {channel === 'sms' ? 'number' : 'email'}
              </button>
            </div>
            <Field label="Verification code" required>
              <OtpInput
                value={code}
                onChange={setCode}
                onComplete={(v) => void verify(v)}
                listenSms={channel === 'sms'}
                disabled={busy}
                invalid={!!error}
              />
            </Field>
            {error ? <Alert>{error}</Alert> : null}
            <PrimaryButton busy={busy} disabled={code.length !== 4} onClick={() => void verify()}>
              Verify and sign in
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
          <form
            className="space-y-5"
            onSubmit={(e) => {
              if (mode === 'otp') {
                e.preventDefault();
                void sendCode();
              } else {
                void passwordLogin(e);
              }
            }}
            noValidate
          >
            <Segmented<Channel>
              label={mode === 'otp' ? 'Send the code to' : 'Sign in with'}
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
            {identifierField}
            {mode === 'password' ? (
              <Field
                label="Password"
                htmlFor="password"
                required
                action={
                  <Link
                    href="/forgot-password"
                    className="text-xs font-semibold !text-[var(--color-primary)] hover:underline"
                  >
                    Forgot password?
                  </Link>
                }
              >
                <PasswordInput
                  id="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
            ) : null}
            {mode === 'otp' ? <CaptchaWidget onToken={setCaptcha} resetKey={captchaReset} /> : null}
            {error ? <Alert>{error}</Alert> : null}
            <PrimaryButton type="submit" busy={busy}>
              {mode === 'otp'
                ? channel === 'sms'
                  ? 'Send code by SMS'
                  : 'Send code by email'
                : 'Sign in'}
            </PrimaryButton>
            {mode === 'otp' ? (
              <p className="text-center text-xs text-[var(--color-muted)]">
                We&apos;ll send a 4-digit code. It expires in 5 minutes.
              </p>
            ) : null}
          </form>
        )}

        <label className="flex items-center gap-2 text-sm text-[var(--color-ink-soft)]">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--color-primary)]"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
          />
          Remember me on this device
        </label>

        {SHOW_DEMO ? (
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <span className="text-xs text-[var(--color-muted)]">Demo:</span>
            <button type="button" className="text-xs font-semibold text-[var(--color-primary)]" onClick={() => fillDemo('doctor')}>
              Doctor
            </button>
            <button type="button" className="text-xs font-semibold text-[var(--color-primary)]" onClick={() => fillDemo('admin')}>
              Admin
            </button>
          </div>
        ) : null}
      </div>
    </AuthShell>
  );
}
