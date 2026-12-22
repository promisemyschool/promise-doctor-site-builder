'use client';

import { forwardRef, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export const inputClass =
  'h-12 w-full rounded-xl border border-[var(--color-rule)] bg-white px-4 text-[15px] text-[var(--color-foreground)] shadow-[0_1px_0_rgba(13,38,35,0.03)] outline-none transition placeholder:text-slate-400 focus:border-[var(--color-primary)] focus:ring-4 focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60 aria-[invalid=true]:border-red-400';

export function Field({
  label,
  htmlFor,
  required,
  optional,
  hint,
  error,
  action,
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  optional?: boolean;
  hint?: React.ReactNode;
  error?: string | null;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label htmlFor={htmlFor} className="text-sm font-medium text-[var(--color-foreground)]">
          {label}
          {required ? (
            <span className="ml-0.5 text-[var(--color-secondary)]" aria-hidden>
              *
            </span>
          ) : null}
          {optional ? (
            <span className="ml-1.5 text-xs font-normal text-[var(--color-muted)]">(optional)</span>
          ) : null}
        </label>
        {action}
      </div>
      {children}
      {error ? (
        <p className="mt-1.5 text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-[var(--color-muted)]">{hint}</p>
      ) : null}
    </div>
  );
}

export const TextInput = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cn(inputClass, className)} {...props} />
  ),
);
TextInput.displayName = 'TextInput';

export function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? 'text' : 'password'} className={cn(inputClass, 'pr-16')} />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute inset-y-0 right-2 my-auto h-8 rounded-lg px-2.5 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}

/** Keep only the 10 national digits of a Bangladesh mobile (1XXXXXXXXX). */
export function toNationalDigits(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('880')) d = d.slice(3);
  if (d.startsWith('0')) d = d.slice(1);
  return d.slice(0, 10);
}

export function isValidBdNational(d: string) {
  return /^1[3-9]\d{8}$/.test(d);
}

export function formatBdPhone(national: string) {
  return `+880 ${national.slice(0, 4)}-${national.slice(4)}`;
}

/** Country is fixed to Bangladesh (+880); value is the 10 national digits. */
export function PhoneInput({
  id,
  value,
  onChange,
  invalid,
  autoFocus,
}: {
  id?: string;
  value: string;
  onChange: (national: string) => void;
  invalid?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex h-12 w-full overflow-hidden rounded-xl border bg-white transition focus-within:border-[var(--color-primary)] focus-within:ring-4 focus-within:ring-[color:var(--color-primary-soft)]',
        invalid ? 'border-red-400' : 'border-[var(--color-rule)]',
      )}
    >
      <label className="relative flex items-center border-r border-[var(--color-rule)] bg-[var(--color-surface)]">
        <span className="sr-only">Country</span>
        <select
          aria-label="Country"
          defaultValue="BD"
          className="h-full cursor-pointer appearance-none bg-transparent pl-3 pr-7 text-[15px] font-medium text-[var(--color-foreground)] outline-none"
        >
          <option value="BD">🇧🇩 +880</option>
        </select>
        <span aria-hidden className="pointer-events-none absolute right-2.5 text-[10px] text-[var(--color-muted)]">
          ▼
        </span>
      </label>
      <input
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        autoFocus={autoFocus}
        placeholder="1712-345678"
        aria-invalid={invalid || undefined}
        value={value.length > 4 ? `${value.slice(0, 4)}-${value.slice(4)}` : value}
        onChange={(e) => onChange(toNationalDigits(e.target.value))}
        className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-[15px] tracking-wide text-[var(--color-foreground)] outline-none placeholder:text-slate-400"
      />
    </div>
  );
}

type OtpCredential = Credential & { code: string };

/**
 * 4-digit code boxes. Supports paste, iOS/Android keyboard suggestions
 * (autocomplete="one-time-code") and Chrome's WebOTP auto-read for SMS.
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  disabled,
  listenSms,
  invalid,
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  disabled?: boolean;
  listenSms?: boolean;
  invalid?: boolean;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;
  const changeRef = useRef(onChange);
  changeRef.current = onChange;

  useEffect(() => {
    refs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (!listenSms || typeof window === 'undefined' || !('OTPCredential' in window)) return;
    const ac = new AbortController();
    navigator.credentials
      .get({ otp: { transport: ['sms'] }, signal: ac.signal } as CredentialRequestOptions)
      .then((cred) => {
        const code = (cred as OtpCredential | null)?.code?.replace(/\D/g, '').slice(0, 4);
        if (code && code.length === 4) {
          changeRef.current(code);
          completeRef.current?.(code);
        }
      })
      .catch(() => undefined);
    return () => ac.abort();
  }, [listenSms]);

  function set(next: string, focusIndex?: number) {
    const clean = next.replace(/\D/g, '').slice(0, 4);
    onChange(clean);
    if (focusIndex !== undefined) refs.current[Math.min(focusIndex, 3)]?.focus();
    if (clean.length === 4) onComplete?.(clean);
  }

  return (
    <div className="flex gap-3" role="group" aria-label="4-digit code">
      {[0, 1, 2, 3].map((i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          aria-label={`Digit ${i + 1}`}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={i === 0 ? 4 : 1}
          disabled={disabled}
          value={value[i] ?? ''}
          aria-invalid={invalid || undefined}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const typed = e.target.value.replace(/\D/g, '');
            if (!typed) {
              set(value.slice(0, i) + value.slice(i + 1));
              return;
            }
            if (typed.length > 1) {
              // Paste or keyboard autofill into one box.
              set(typed, typed.length);
              return;
            }
            const chars = value.padEnd(4, ' ').split('');
            chars[i] = typed;
            set(chars.join('').replace(/\s/g, ''), i + 1);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !value[i] && i > 0) {
              refs.current[i - 1]?.focus();
              set(value.slice(0, i - 1));
              e.preventDefault();
            } else if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
            else if (e.key === 'ArrowRight' && i < 3) refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            const text = e.clipboardData.getData('text').replace(/\D/g, '');
            if (text) {
              e.preventDefault();
              set(text, text.length);
            }
          }}
          className={cn(
            'h-16 w-full min-w-0 max-w-[4.25rem] rounded-2xl border bg-white text-center font-mono text-[1.75rem] font-semibold text-[var(--color-foreground)] outline-none transition focus:border-[var(--color-primary)] focus:ring-4 focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60',
            invalid ? 'border-red-400' : 'border-[var(--color-rule)]',
          )}
        />
      ))}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string }>;
  label: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="grid rounded-xl border border-[var(--color-rule)] bg-[var(--color-surface)] p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.value)}
            className={cn(
              'h-10 rounded-lg text-sm font-medium transition',
              on
                ? 'bg-white text-[var(--color-foreground)] shadow-[0_1px_3px_rgba(13,38,35,0.12)]'
                : 'text-[var(--color-muted)] hover:text-[var(--color-foreground)]',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function PrimaryButton({
  children,
  busy,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return (
    <button
      {...props}
      disabled={props.disabled || busy}
      className={cn(
        'inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 text-[15px] font-semibold text-white shadow-[0_8px_20px_-8px_rgba(15,95,86,0.6)] transition hover:bg-[var(--color-primary-ink)] disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
    >
      {busy ? (
        <span
          aria-hidden
          className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
        />
      ) : null}
      {children}
    </button>
  );
}

export function Alert({ children, tone = 'error' }: { children: React.ReactNode; tone?: 'error' | 'info' }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-xl border px-4 py-3 text-sm',
        tone === 'error'
          ? 'border-red-200 bg-red-50 text-red-700'
          : 'border-[color:var(--color-primary-soft)] bg-[color:var(--color-primary-soft)]/60 text-[var(--color-primary-ink)]',
      )}
    >
      {children}
    </div>
  );
}

/** Seconds remaining; `start(n)` restarts the countdown. */
export function useCountdown() {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return { left, start: (n: number) => setLeft(n) };
}

export function TextLink({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-sm font-semibold text-[var(--color-primary)] hover:underline disabled:opacity-50"
    >
      {children}
    </button>
  );
}
