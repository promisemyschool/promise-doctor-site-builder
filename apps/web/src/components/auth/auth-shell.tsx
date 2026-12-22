'use client';

import Link from 'next/link';
import { useLang, useT } from '@/lib/i18n';
import { BrandMark } from '@/components/marketing/site-header';
import '@/app/marketing.css';

const POINTS = [
  'A professional website built for your specialty',
  'Patients book across all your chambers',
  'SMS confirmations, in Bangla and English',
];

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const t = useT();
  const { lang, setLang } = useLang();
  return (
    <div className="ds-marketing min-h-dvh lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Brand panel (desktop) */}
      <aside
        className="sticky top-0 hidden h-dvh overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16"
        style={{
          background:
            'radial-gradient(120% 80% at 0% 0%, #17786c 0%, transparent 55%), radial-gradient(90% 70% at 100% 100%, #0b4a43 0%, transparent 60%), var(--color-night)',
          color: '#eaf4f1',
        }}
      >
        <Link
          href="/"
          aria-label="Doctor Pages home"
          className="w-fit [&_.display]:!text-white [&_em]:!text-teal-200"
        >
          <BrandMark />
        </Link>
        <div className="max-w-md">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-teal-200/80">
            For doctors in Bangladesh
          </p>
          <h2 className="display mt-4 !text-[2.6rem] !text-white xl:!text-5xl [&_em]:!text-teal-300">
            Your practice, <em>online</em> in an afternoon.
          </h2>
          <ul className="mt-8 space-y-3.5">
            {POINTS.map((p) => (
              <li key={p} className="flex items-start gap-3 text-[15px] text-teal-50/90">
                <span
                  aria-hidden
                  className="mt-0.5 inline-flex h-5 w-5 flex-none items-center justify-center rounded-full bg-teal-400/20 text-[11px] text-teal-200"
                >
                  ✓
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mt-10 h-52 xl:h-60" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/templates/previews/cardiology-01.webp"
            alt=""
            className="absolute bottom-0 left-0 w-[64%] rounded-xl border border-white/10 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/templates/previews/dental-03.webp"
            alt=""
            className="absolute bottom-8 right-0 w-[52%] rounded-xl border border-white/10 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]"
          />
        </div>
      </aside>

      {/* Form panel */}
      <main className="flex min-h-dvh flex-col bg-[var(--color-background)]">
        <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-8 sm:pt-7">
          <Link
            href="/"
            className="inline-flex flex-none items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--color-rule)] bg-white/70 px-3 py-1.5 text-[13px] font-medium sm:gap-2 sm:px-3.5 sm:text-sm !text-[var(--color-ink-soft)] transition hover:border-[var(--color-primary)] hover:!text-[var(--color-primary)]"
          >
            <span aria-hidden>←</span> {t('Back to homepage')}
          </Link>
          <Link href="/" className="min-w-0 lg:hidden [&_.display]:!text-[1.1rem] sm:[&_.display]:!text-[1.25rem]" aria-label="Doctor Pages home">
            <BrandMark />
          </Link>
        </div>
        <div className="flex flex-1 items-start justify-center px-5 pb-10 pt-8 sm:items-center sm:px-8">
          <div className="w-full max-w-[440px]">
            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
              className="mb-3 rounded-full border border-[var(--color-rule)] px-3 py-1 text-xs font-medium"
            >
              {lang === 'en' ? 'বাংলা' : 'English'}
            </button>
            <h1 className="display text-[2rem] sm:text-[2.3rem]">{t(title)}</h1>
            {subtitle ? (
              <p className="mt-2 text-[15px] text-[var(--color-muted)]">
                {typeof subtitle === 'string' ? t(subtitle) : subtitle}
              </p>
            ) : null}
            <div className="mt-7">{children}</div>
            {footer ? (
              <div className="mt-8 border-t border-[var(--color-rule)] pt-6 text-center text-sm text-[var(--color-ink-soft)]">
                {footer}
              </div>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
