'use client';

import { useEffect, useState } from 'react';
import type { SiteRenderModel } from './types';
import { normalizeLocale, ui } from './i18n';
import { homeHref, languageHref, navHref } from './href';
import { platformUrl } from './security';

function navLabel(href: string, fallback: string, locale: 'en' | 'bn') {
  const copy = ui(locale);
  if (href === '/' || href === '') return copy.home;
  if (href === '/about') return copy.about;
  if (href === '/services') return copy.services;
  if (href === '/contact' || href === '/chambers') return copy.clinics;
  if (href === '/education') return copy.education;
  return fallback;
}

export function SiteHeader({ model }: { model: SiteRenderModel }) {
  const locale = normalizeLocale(model.locale);
  const copy = ui(locale);
  const [open, setOpen] = useState(false);
  const nav = model.nav?.length
    ? model.nav
    : model.pages.map((p) => ({
        label: p.title,
        href: p.slug === '/' ? '/' : p.slug,
      }));

  const currentPath = model.currentPath || '/';
  const linkContext = {
    demoSlug: model.demoSlug,
    basePath: model.basePath,
    currentPath,
  };
  const [hash, setHash] = useState('');
  useEffect(() => {
    setHash(window.location.hash);
  }, [currentPath, locale]);
  const langHref = (next: 'en' | 'bn') => languageHref(next, linkContext, hash);

  return (
    <header className="ds-header">
      <div className="ds-wrap ds-header-inner">
        <a href={homeHref(locale, linkContext)} className="ds-brand">
          {model.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={model.logoUrl} alt="" width={46} height={46} />
          ) : (
            <span className="ds-brand-mark" aria-hidden>
              ♥
            </span>
          )}
          <span>
            {model.doctorName || model.name}
            <small>{model.professionalTitle || model.specialtyName}</small>
          </span>
        </a>
        <nav className={open ? 'ds-nav open' : 'ds-nav'} aria-label="Primary">
          {nav.map((item) => {
            const active =
              model.currentPath === item.href ||
              (item.href === '/' &&
                (model.currentPath === '/' || !model.currentPath));
            return (
              <a
                key={item.href}
                href={navHref(item.href, locale, linkContext)}
                data-active={active ? 'true' : 'false'}
              >
                {navLabel(item.href, item.label, locale)}
              </a>
            );
          })}
        </nav>
        <div className="ds-header-actions">
          <div className="ds-lang">
            <a href={langHref('bn')} aria-current={locale === 'bn' ? 'page' : undefined} lang="bn">
              {copy.languageBn}
            </a>
            <a href={langHref('en')} aria-current={locale === 'en' ? 'page' : undefined} lang="en">
              {copy.languageEn}
            </a>
          </div>
          <a href={navHref('/appointment', locale, linkContext)} className="ds-btn">
            {copy.book}
          </a>
          <button
            type="button"
            className="ds-toggle"
            aria-label={copy.menu}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? '✕' : '☰'}
          </button>
        </div>
      </div>
      {model.isPreview ? (
        <div className="ds-preview-banner">Preview mode</div>
      ) : null}
    </header>
  );
}

export function SiteFooter({
  model,
  phone,
}: {
  model: SiteRenderModel;
  phone?: string;
}) {
  const locale = normalizeLocale(model.locale);
  const copy = ui(locale);
  return (
    <footer className="ds-footer">
      <div className="ds-wrap ds-split">
        <div>
          <strong>{model.doctorName || model.name}</strong>
          <p style={{ margin: '0.35rem 0 0', color: 'var(--ds-muted)' }}>
            {model.professionalTitle || model.specialtyName}
          </p>
        </div>
        {phone ? (
          <a className="ds-more" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
            {phone}
          </a>
        ) : null}
        <small style={{ color: 'var(--ds-muted)' }}>
          Powered by Doctor Pages · {copy.privacyNote} ·{' '}
          <a href={platformUrl('/privacy')} style={{ color: 'inherit' }}>
            {copy.privacy}
          </a>{' '}
          ·{' '}
          <a href={platformUrl('/terms')} style={{ color: 'inherit' }}>
            {copy.terms}
          </a>
        </small>
      </div>
      <div className="ds-wrap">
        <p
          role="note"
          style={{
            margin: '1rem 0 0',
            fontSize: '0.78rem',
            lineHeight: 1.5,
            color: 'var(--ds-muted)',
          }}
        >
          {copy.medicalDisclaimer}
        </p>
      </div>
    </footer>
  );
}

export function MobileBar({
  phone,
  locale,
}: {
  phone?: string;
  locale?: string | null;
}) {
  const copy = ui(normalizeLocale(locale));
  return (
    <div className="ds-mobile-bar">
      {phone ? (
        <a className="ds-outline" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
          {copy.call}
        </a>
      ) : null}
      <a className="ds-btn" href="#appointment">
        {copy.book}
      </a>
    </div>
  );
}
