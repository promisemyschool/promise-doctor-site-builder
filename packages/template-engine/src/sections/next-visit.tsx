'use client';

import { useEffect, useState } from 'react';
import type { SiteLocale } from '../i18n';
import { clockLabel, dayLabel, upcomingVisits, type VisitChamber } from '../visits';

const COPY = {
  en: { next: 'Next chamber', open: 'Chamber open now', until: 'until' },
  bn: { next: 'পরবর্তী চেম্বার', open: 'চেম্বার এখন খোলা', until: 'পর্যন্ত' },
};

export function useNow() {
  // Set after mount: the server cannot know when the page will be read.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** The soonest opening as a link to booking. Renders nothing until the time is known. */
export function NextVisit({ chambers, locale, className }: { chambers: VisitChamber[]; locale: SiteLocale; className: string }) {
  const now = useNow();
  const next = now === null ? undefined : upcomingVisits(chambers, now)[0];
  if (!next) return null;
  const text = COPY[locale];
  return (
    <a className={className} href="#appointment" data-now={next.now || undefined}>
      <i aria-hidden />
      <span>
        <small>{next.now ? text.open : text.next}</small>
        <b>
          {next.now
            ? locale === 'bn'
              ? `${clockLabel(next.close, locale)} ${text.until}`
              : `${text.until} ${clockLabel(next.close, locale)}`
            : `${dayLabel(next.day, next.inDays, locale)}, ${clockLabel(next.open, locale)}`}
        </b>
      </span>
    </a>
  );
}
