'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { localDigits } from '../../visits';
import type { SiteLocale } from '../../i18n';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * data-seen: "wait" while below the screen, "yes" once reached. Markup starts without it,
 * so the page is complete with no script, and CSS only hides what is waiting.
 */
export function useSeen<T extends HTMLElement>(threshold = 0.25) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState<'wait' | 'yes' | undefined>();
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || typeof IntersectionObserver === 'undefined') return;
    if (el.getBoundingClientRect().top > window.innerHeight * 0.9) setSeen('wait');
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen('yes');
        observer.disconnect();
      },
      { threshold },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);
  return { ref, seen };
}

export function Seen({ className, style, children }: { className?: string; style?: CSSProperties; children: ReactNode }) {
  const { ref, seen } = useSeen<HTMLDivElement>();
  return (
    <div ref={ref} className={className} style={style} data-seen={seen}>
      {children}
    </div>
  );
}

function grouped(value: number, locale: SiteLocale) {
  return localDigits(value.toLocaleString(locale === 'bn' ? 'en-IN' : 'en-US'), locale);
}

/** Counts up once when reached. The server and screen readers always get the real number. */
export function CountUp({ value, suffix = '', locale }: { value: number; suffix?: string; locale: SiteLocale }) {
  const { ref, seen } = useSeen<HTMLSpanElement>(0.6);
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (seen === 'wait') setShown(0);
    if (seen !== 'yes') return;
    let frame = 0;
    const start = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - start) / 1500));
      setShown(Math.round(value * (1 - (1 - p) ** 4)));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      setShown(value);
    };
  }, [seen, value]);
  const final = `${grouped(value, locale)}${suffix}`;
  return (
    <span ref={ref} className="sig-count" style={{ ['--w' as string]: `${final.length}ch` }}>
      <span className="sig-sr">{final}</span>
      <span aria-hidden>{`${grouped(shown, locale)}${suffix}`}</span>
    </span>
  );
}
