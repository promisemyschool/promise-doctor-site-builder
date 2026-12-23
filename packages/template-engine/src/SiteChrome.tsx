'use client';

import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { SiteRenderModel } from './types';
import { normalizeLocale, pickText, ui, UI_COPY } from './i18n';
import { ctaHref, homeHref, languageHref, navHref, safeUserHref } from './href';
import { platformUrl } from './security';
import { isProfileUrl } from './display';
import { CloseIcon, MenuIcon, PulseIcon } from './icons';

type NavKey = 'home' | 'about' | 'services' | 'clinics' | 'education';

function navKey(href: string): NavKey | null {
  if (href === '/' || href === '') return 'home';
  if (href === '/about') return 'about';
  if (href === '/services') return 'services';
  if (href === '/contact' || href === '/chambers') return 'clinics';
  if (href === '/education') return 'education';
  return null;
}

/**
 * The doctor's own page title wins. Untouched titles (empty, or still the
 * English default) get the built-in word for the visitor's language.
 */
function navLabel(href: string, label: string, locale: 'en' | 'bn') {
  const key = navKey(href);
  const own = (label || '').trim();
  if (!key) return own || href;
  const defaults: string[] = [UI_COPY.en[key], UI_COPY.bn[key]];
  if (own && !defaults.includes(own)) return own;
  return ui(locale)[key];
}

export function SiteHeader({ model, mark }: { model: SiteRenderModel; mark?: ReactNode }) {
  const locale = normalizeLocale(model.locale);
  const copy = ui(locale);
  const [open, setOpen] = useState(false);
  const chrome = model.theme?.chrome ?? {};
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
              {mark ?? <PulseIcon />}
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
                onClick={() => setOpen(false)}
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
          {chrome.showHeaderCta !== false ? (
            <a
              href={ctaHref(
                safeUserHref(chrome.headerCtaHref) || '#appointment',
                locale,
                linkContext,
              )}
              className="ds-btn"
            >
              {pickText(chrome.headerCtaLabel, copy.book)}
            </a>
          ) : null}
          <button
            type="button"
            className="ds-toggle"
            aria-label={copy.menu}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>
      {model.isPreview ? (
        <div className="ds-preview-banner">Preview mode</div>
      ) : null}
    </header>
  );
}

function socialLinks(sections: SiteRenderModel['sections']) {
  const items = sections.find((s) => s.type === 'social-platforms' && s.enabled)?.data
    ?.items;
  if (!Array.isArray(items)) return [];
  return items
    .map((raw) => {
      const item = raw as { platform?: string; url?: string; label?: string };
      const url = typeof item.url === 'string' ? item.url.trim() : '';
      return {
        url,
        label: (item.label || item.platform || url).toString(),
      };
    })
    .filter((link) => isProfileUrl(link.url));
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
  const chrome = model.theme?.chrome ?? {};
  const social = chrome.showFooterSocial
    ? socialLinks(model.sections)
    : [];
  return (
    <footer className="ds-footer">
      <div className="ds-wrap ds-split">
        <div>
          <strong>{model.doctorName || model.name}</strong>
          <p style={{ margin: '0.35rem 0 0', color: 'var(--ds-muted)' }}>
            {pickText(chrome.footerText, model.professionalTitle || model.specialtyName || '')}
          </p>
          {social.length ? (
            <p className="ds-footer-social" style={{ margin: '0.6rem 0 0', display: 'flex', flexWrap: 'wrap', gap: '0.9rem' }}>
              {social.map((link) => (
                <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--ds-primary)' }}>
                  {link.label}
                </a>
              ))}
            </p>
          ) : null}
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
          {pickText(chrome.footerDisclaimer, copy.medicalDisclaimer)}
        </p>
      </div>
    </footer>
  );
}

export function MobileBar({
  phone,
  locale,
  bookHref = '#appointment',
  chamber,
}: {
  phone?: string;
  locale?: string | null;
  bookHref?: string;
  chamber?: { name: string; openDays?: number[]; fee?: string | null };
}) {
  const copy = ui(normalizeLocale(locale));
  // Fee and visiting days of the first chamber, visible without scrolling.
  const week = [6, 0, 1, 2, 3, 4, 5];
  const days = [...new Set(chamber?.openDays ?? [])]
    .sort((a, b) => week.indexOf(a) - week.indexOf(b))
    .map((d) => copy.weekdays[d])
    .join(', ');
  const facts = [
    chamber?.fee ? `${copy.consultationFee}: ${chamber.fee}` : '',
    days ? `${copy.openDays}: ${days}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <div className="ds-mobile-bar">
      {facts ? <p className="ds-mobile-facts">{facts}</p> : null}
      {phone ? (
        <a className="ds-outline" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
          {copy.call}
        </a>
      ) : null}
      <a className="ds-btn" href={bookHref}>
        {copy.book}
      </a>
    </div>
  );
}
