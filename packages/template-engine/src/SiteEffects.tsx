'use client';

import { useEffect, useState } from 'react';
import { normalizeLocale, ui } from './i18n';
import type { RevealAnimation } from './types';

function whatsappHref(number: string) {
  const digits = number.replace(/\D/g, '');
  const normalized = digits.startsWith('0') ? `88${digits}` : digits;
  return normalized ? `https://wa.me/${normalized}` : '';
}

export function SiteEffects({
  websiteId,
  loadAnimation,
  replay,
  reveal,
  isPreview,
}: {
  websiteId: string;
  loadAnimation?: string | null;
  replay?: boolean;
  reveal?: RevealAnimation;
  isPreview?: boolean;
}) {
  const revealKey = reveal
    ? `${reveal.style}|${reveal.duration}|${reveal.stagger}|${reveal.once}|${reveal.easing}`
    : '';
  const stagger = reveal?.stagger ?? true;
  const once = reveal?.once ?? true;

  useEffect(() => {
    const root = document.querySelector('.ds-site-root');
    if (!(root instanceof HTMLElement)) return;
    const blocks = Array.from(root.querySelectorAll<HTMLElement>('.ds-reveal'));
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !blocks.length || typeof IntersectionObserver === 'undefined') {
      root.classList.remove('ds-js');
      blocks.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    // In the builder the preview scrolls inside its own container.
    let scroller: HTMLElement | null = null;
    if (isPreview) {
      let node = root.parentElement;
      while (node) {
        const overflow = getComputedStyle(node).overflowY;
        if (overflow === 'auto' || overflow === 'scroll') {
          scroller = node;
          break;
        }
        node = node.parentElement;
      }
    }

    const itemSelector =
      '.ds-grid > *, .ds-gallery-item, .ds-video-grid > *, .ds-guide-grid > *, .ds-social-grid > *';
    blocks.forEach((block) => {
      block.classList.remove('is-revealed');
      const items = stagger ? Array.from(block.querySelectorAll<HTMLElement>(itemSelector)) : [];
      if (items.length > 1) {
        block.dataset.split = '';
        items.forEach((item, i) => {
          item.setAttribute('data-reveal-item', '');
          item.style.setProperty('--ds-reveal-delay', `${Math.min(i * 80, 400)}ms`);
        });
      } else {
        delete block.dataset.split;
      }
    });

    // Anything already on screen shows at once instead of flashing hidden.
    const viewport = scroller ? scroller.getBoundingClientRect() : null;
    const top = viewport ? viewport.top : 0;
    const bottom = viewport ? viewport.bottom : window.innerHeight;
    blocks.forEach((block) => {
      const rect = block.getBoundingClientRect();
      if (rect.top < bottom && rect.bottom > top) block.classList.add('is-revealed');
    });
    root.classList.add('ds-js');

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const el = entry.target as HTMLElement;
          if (entry.isIntersecting) {
            el.classList.add('is-revealed');
            if (once) observer.unobserve(el);
          } else if (!once) {
            el.classList.remove('is-revealed');
          }
        });
      },
      { root: scroller, threshold: 0.15, rootMargin: '0px 0px -10% 0px' },
    );
    blocks.forEach((block) => observer.observe(block));
    return () => {
      observer.disconnect();
      root.classList.remove('ds-js');
    };
  }, [revealKey, stagger, once, isPreview, websiteId]);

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
