'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ui, type SiteLocale } from '../../i18n';
import { BD_WEEK, clockLabel, dayLabel, dhakaClock, minutesOf, upcomingVisits, type VisitChamber } from '../../visits';

const DAY = 360 / 7;
const point = (deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [(300 + r * Math.cos(a)).toFixed(1), (300 + r * Math.sin(a)).toFixed(1)] as const;
};
const arc = (from: number, to: number, r: number) =>
  `M${point(from, r).join(' ')}A${r} ${r} 0 0 1 ${point(to, r).join(' ')}`;

const COPY = {
  en: { next: 'Next chamber', open: 'Chamber open now', until: 'until' },
  bn: { next: 'পরবর্তী চেম্বার', open: 'চেম্বার এখন খোলা', until: 'পর্যন্ত' },
};

function useNow() {
  // Set after mount: the server cannot know when the page will be read.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/**
 * The week as a clock around the portrait: seven arcs from Saturday, chamber hours lit
 * at their true time of day, and a hand showing where in the week it is now.
 */
export function WeekDial({
  chambers,
  locale,
  children,
}: {
  chambers: VisitChamber[];
  locale: SiteLocale;
  children: ReactNode;
}) {
  const now = useNow();
  const box = useRef<HTMLDivElement>(null);
  const copy = ui(locale);
  const text = COPY[locale];
  const hours = chambers.flatMap((c) => c.hours ?? []);
  const openDays = new Set(hours.map((h) => h.day));
  const clock = now === null ? null : dhakaClock(now);
  const next = now === null ? undefined : upcomingVisits(chambers, now)[0];
  const at = (day: number, minutes: number) => (BD_WEEK.indexOf(day) + minutes / 1440) * DAY;

  useEffect(() => {
    const el = box.current;
    const area = el?.closest<HTMLElement>('.sig-hero');
    if (!el || !area || !window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
    const move = (e: PointerEvent) => {
      el.style.setProperty('--px', (e.clientX / window.innerWidth - 0.5).toFixed(3));
      el.style.setProperty('--py', (e.clientY / window.innerHeight - 0.5).toFixed(3));
    };
    area.addEventListener('pointermove', move);
    return () => area.removeEventListener('pointermove', move);
  }, []);

  return (
    <div className="sig-dial" ref={box}>
      {hours.length ? (
        <svg className="sig-dial-ring" viewBox="0 0 600 600" aria-hidden focusable="false">
          {BD_WEEK.map((day, i) => (
            <g key={day} data-open={openDays.has(day) || undefined} data-today={clock?.day === day || undefined} style={{ ['--i' as string]: i }}>
              <path className="sig-dial-day" pathLength={1} d={arc(i * DAY + 1.4, (i + 1) * DAY - 1.4, 240)} />
              <text x={point((i + 0.5) * DAY, 281)[0]} y={point((i + 0.5) * DAY, 281)[1]} dy="0.35em" textAnchor="middle">
                {copy.weekdays[day]}
              </text>
            </g>
          ))}
          {hours.map((h, i) => (
            <path
              key={`${h.day}-${h.open}-${i}`}
              className="sig-dial-hours"
              pathLength={1}
              d={arc(at(h.day, minutesOf(h.open)), at(h.day, Math.max(minutesOf(h.close), minutesOf(h.open) + 60)), 240)}
            />
          ))}
          {clock ? (
            <g className="sig-dial-now" style={{ transform: `rotate(${at(clock.day, clock.minutes).toFixed(2)}deg)` }}>
              <path d="M300 76v-32" />
              <circle className="sig-dial-ping" cx="300" cy="60" r="8" />
              <circle cx="300" cy="60" r="6" />
            </g>
          ) : null}
        </svg>
      ) : null}
      <div className="sig-dial-face">{children}</div>
      {next ? (
        <a className="sig-next" href="#appointment" data-now={next.now || undefined}>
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
      ) : null}
    </div>
  );
}
