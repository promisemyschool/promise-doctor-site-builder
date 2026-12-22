'use client';

import { useEffect, useRef } from 'react';

// Next.js inlines NEXT_PUBLIC_* values at build time.
declare const process: { env: Record<string, string | undefined> };

/**
 * In the browser, public hosts (platform, subdomains, custom domains) reach
 * the API through same-origin `/v1`; local development keeps the given URL.
 */
export function resolveBrowserApiUrl(apiUrl?: string): string | undefined {
  if (typeof window === 'undefined') return apiUrl;
  const host = window.location.hostname;
  const local =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.localhost') ||
    /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host);
  return local ? apiUrl : `${window.location.origin}/v1`;
}

type TurnstileApi = {
  render: (
    el: HTMLElement,
    opts: {
      sitekey: string;
      callback: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
      size?: 'normal' | 'flexible' | 'compact';
    },
  ) => string;
  reset: (id?: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let scriptPromise: Promise<void> | null = null;

function loadTurnstile(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = SCRIPT_SRC;
      s.async = true;
      s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => {
        scriptPromise = null;
        reject(new Error('captcha script failed'));
      };
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
}

export const CAPTCHA_HEADER = 'x-captcha-token';

export function turnstileSiteKey(): string {
  return process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
}

/**
 * Cloudflare Turnstile widget. Renders nothing when no site key is set
 * (local development). Bump `resetKey` after each submit: tokens are
 * single-use.
 */
export function CaptchaWidget({
  onToken,
  resetKey = 0,
}: {
  onToken: (token: string) => void;
  resetKey?: number;
}) {
  const siteKey = turnstileSiteKey();
  const ref = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  useEffect(() => {
    if (!siteKey || !ref.current) return;
    let cancelled = false;
    const el = ref.current;
    loadTurnstile()
      .then(() => {
        if (cancelled || !window.turnstile || widgetId.current) return;
        widgetId.current = window.turnstile.render(el, {
          sitekey: siteKey,
          size: 'flexible',
          callback: (t) => onTokenRef.current(t),
          'expired-callback': () => onTokenRef.current(''),
          'error-callback': () => onTokenRef.current(''),
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) {
        window.turnstile.remove(widgetId.current);
      }
      widgetId.current = null;
    };
  }, [siteKey]);

  useEffect(() => {
    if (resetKey && widgetId.current && window.turnstile) {
      onTokenRef.current('');
      window.turnstile.reset(widgetId.current);
    }
  }, [resetKey]);

  if (!siteKey) return null;
  return <div ref={ref} style={{ minHeight: 65 }} />;
}

export function captchaHeaders(token: string): Record<string, string> {
  return token ? { [CAPTCHA_HEADER]: token } : {};
}

/** Platform legal pages, linked from every doctor site. */
export function platformUrl(path = ''): string {
  const base = (
    process.env.NEXT_PUBLIC_PLATFORM_URL || 'https://doctorpages.site'
  ).replace(/\/$/, '');
  return `${base}${path}`;
}

export function ConsentCheckbox({
  checked,
  onChange,
  label,
  linkText,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  linkText: string;
}) {
  return (
    <label
      style={{
        display: 'flex',
        gap: '0.5rem',
        alignItems: 'flex-start',
        fontSize: '0.82rem',
        color: 'var(--ds-muted)',
        lineHeight: 1.45,
      }}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        style={{ marginTop: '0.2rem' }}
      />
      <span>
        {label}{' '}
        <a
          href={platformUrl('/privacy')}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: 'var(--ds-primary)' }}
        >
          {linkText}
        </a>
        .
      </span>
    </label>
  );
}
