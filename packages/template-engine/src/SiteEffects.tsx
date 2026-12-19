'use client';

import { useEffect, useState } from 'react';
import { normalizeLocale, ui } from './i18n';

function whatsappHref(number: string) {
  const digits = number.replace(/\D/g, '');
  const normalized = digits.startsWith('0') ? `88${digits}` : digits;
  return normalized ? `https://wa.me/${normalized}` : '';
}

export function SiteEffects({
  websiteId,
  loadAnimation,
  replay,
}: {
  websiteId: string;
  loadAnimation?: string | null;
  replay?: boolean;
}) {
  useEffect(() => {
    const root = document.querySelector('.ds-site-root');
    if (!(root instanceof HTMLElement)) return;
    const style = loadAnimation && loadAnimation !== 'none' ? loadAnimation : '';
    root.dataset.loadAnimation = style;
    if (!style) {
      root.classList.remove('ds-load-play');
      return;
    }
    const key = `ds-loaded:${websiteId}`;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    if (!replay && sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    root.classList.remove('ds-load-play');
    void root.offsetWidth;
    root.classList.add('ds-load-play');
  }, [websiteId, loadAnimation, replay]);

  return null;
}

export function WhatsAppWidget({
  enabled,
  number,
  doctorName,
  locale,
}: {
  enabled?: boolean;
  number?: string | null;
  doctorName: string;
  locale?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const copy = ui(normalizeLocale(locale));
  const href = number ? whatsappHref(number) : '';
  if (!enabled || !href) return null;

  return (
    <div className="ds-whatsapp">
      {open ? (
        <div className="ds-whatsapp-popup" role="dialog" aria-label={copy.whatsappChat}>
          <div className="ds-whatsapp-head">
            <strong>{doctorName}</strong>
            <button type="button" onClick={() => setOpen(false)} aria-label={copy.whatsappClose}>
              ×
            </button>
          </div>
          <p>{copy.whatsappIntro}</p>
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            onClick={(event) => {
              event.preventDefault();
              window.open(href, 'whatsapp-chat', 'noopener,noreferrer,width=420,height=640');
            }}
          >
            {copy.whatsappOpen}
          </a>
        </div>
      ) : null}
      <button
        type="button"
        className="ds-whatsapp-fab"
        aria-expanded={open}
        aria-label={copy.whatsappChat}
        onClick={() => setOpen((value) => !value)}
      >
        WA
      </button>
    </div>
  );
}
