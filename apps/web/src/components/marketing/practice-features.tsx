'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Baby,
  Bone,
  Brain,
  CalendarCheck,
  Check,
  Clock,
  Eye,
  Globe,
  HeartPulse,
  Languages,
  LayoutTemplate,
  Lock,
  MapPin,
  Moon,
  Pause,
  Play,
  Smile,
  Sun,
  Sunset,
  Wallet,
} from 'lucide-react';
import './practice-features.css';

/** Steps through `count` states while `running`; choosing one by hand stops the cycle for good. */
function useCycle(count: number, ms: number, running: boolean) {
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (!running || held) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), ms);
    return () => clearInterval(id);
  }, [count, ms, running, held]);

  const choose = (i: number) => {
    setHeld(true);
    setIndex(i);
  };
  return [index, choose] as const;
}

/* The route is drawn in a 640 x 320 box. `at` is how far along it each chamber sits. */
const ROUTE = 'M90 262 H170 V150 H280 H400 V70 H540';
const STOPS = [
  { sky: 'day', Icon: Sun, part: 'Morning', place: 'Dhanmondi', hours: '9 AM – 12 PM', x: 90, y: 262, at: 0 },
  { sky: 'dusk', Icon: Sunset, part: 'Evening', place: 'Mirpur', hours: '5 – 7 PM', x: 280, y: 150, at: 302 / 642 },
  { sky: 'night', Icon: Moon, part: 'Night', place: 'Uttara', hours: '8 – 10 PM', x: 540, y: 70, at: 1 },
] as const;

function ChamberMap({ running }: { running: boolean }) {
  const [active, choose] = useCycle(STOPS.length, 4200, running);
  const stop = STOPS[active];

  return (
    <article className="pf-tile pf-map" data-sky={stop.sky}>
      <div className="pf-map-copy">
        <span className="pf-icon">
          <MapPin size={20} aria-hidden />
        </span>
        <div>
          <h3 className="display">Every chamber, on the map</h3>
          <p>Addresses, hours, and Google Maps links for each practice location.</p>
        </div>
      </div>

      <div className="pf-canvas" aria-hidden>
        <svg viewBox="0 0 640 320" fill="none">
          <defs>
            <linearGradient id="pf-fade" x1="0" y1="0" x2="0" y2="70" gradientUnits="userSpaceOnUse">
              <stop stopColor="#000" />
              <stop offset="1" stopColor="#fff" />
            </linearGradient>
            <mask id="pf-streets" maskUnits="userSpaceOnUse" x="-20" y="0" width="680" height="700">
              <rect x="-20" width="680" height="700" fill="url(#pf-fade)" />
            </mask>
          </defs>
          <path className="pf-water" d="M-20 60 C90 90 40 170 -20 215 Z M430 480 V330 C450 250 540 250 570 200 S640 170 670 175 V700 Z" />
          <rect className="pf-park" x="296" y="186" width="88" height="112" rx="14" />
          <rect className="pf-park" x="186" y="18" width="78" height="66" rx="14" />
          <path
            className="pf-street"
            mask="url(#pf-streets)"
            d="M-10 262 H430 M-10 150 H660 M170 -10 V700 M400 -10 V700 M280 -10 V700 M-10 98 H400 M170 206 H280 M60 150 V700 M400 70 H660 M540 -10 V200 M470 70 V240 M400 206 H520 M90 -10 V98"
          />
          <path className="pf-route-bed" d={ROUTE} />
          <path
            className="pf-route"
            d={ROUTE}
            pathLength={1}
            strokeDasharray="1 1"
            style={{ strokeDashoffset: 1 - stop.at }}
          />
          {STOPS.map((s, i) => (
            <g key={s.place} transform={`translate(${s.x} ${s.y})`} className={i === active ? 'pf-pin is-on' : 'pf-pin'}>
              <circle className="pf-ping" r="16" />
              <circle className="pf-pin-dot" r="10" />
            </g>
          ))}
          <g className="pf-traveller" style={{ offsetPath: `path('${ROUTE}')`, offsetDistance: `${stop.at * 100}%` }}>
            <circle r="19" />
            <path d="M-8 0 H8 M0 -8 V8" />
          </g>
        </svg>
        {STOPS.map((s, i) => (
          <span
            key={s.place}
            className={i === active ? 'pf-place is-on' : 'pf-place'}
            style={{ left: `${(s.x / 640) * 100}%`, top: `${(s.y / 320) * 100}%` }}
          >
            {s.place}
          </span>
        ))}
      </div>

      <div className="pf-stops" role="group" aria-label="Example chambers">
        {STOPS.map((s, i) => (
          <button key={s.place} type="button" aria-pressed={i === active} onClick={() => choose(i)}>
            <s.Icon size={18} aria-hidden />
            <span className="pf-stop-part">{s.part}</span>
            <span className="pf-stop-hours">{s.hours}</span>
          </button>
        ))}
      </div>
    </article>
  );
}

const CARD_LINES = [
  { key: 'name', en: 'Dr. Ayesha Rahman', bn: 'ডা. আয়েশা রহমান' },
  { key: 'role', en: 'Cardiologist', bn: 'হৃদরোগ বিশেষজ্ঞ' },
  { key: 'hours', en: 'Sat – Thu, 5 PM – 9 PM', bn: 'শনি – বৃহস্পতি, বিকাল ৫টা – রাত ৯টা' },
  { key: 'book', en: 'Book appointment', bn: 'অ্যাপয়েন্টমেন্ট নিন' },
] as const;

function LanguageCard({ running }: { running: boolean }) {
  const [active, choose] = useCycle(2, 3400, running);
  const bangla = active === 1;

  const line = (i: number) => (
    <span className="pf-swap" style={{ '--i': i } as React.CSSProperties}>
      <span className={bangla ? '' : 'is-on'} aria-hidden={bangla}>
        {CARD_LINES[i].en}
      </span>
      <span className={bangla ? 'pf-bn is-on' : 'pf-bn'} lang="bn" aria-hidden={!bangla}>
        {CARD_LINES[i].bn}
      </span>
    </span>
  );

  return (
    <article className="pf-tile pf-lang">
      <div className="pf-lang-stage">
        <span className={bangla ? 'pf-glyph' : 'pf-glyph is-on'} aria-hidden>
          A
        </span>
        <span className={bangla ? 'pf-glyph pf-bn is-on' : 'pf-glyph pf-bn'} aria-hidden>
          অ
        </span>
        <div className="pf-switch" role="group" aria-label="Preview language" data-lang={bangla ? 'bn' : 'en'}>
          <button type="button" aria-pressed={!bangla} onClick={() => choose(0)}>
            English
          </button>
          <button type="button" aria-pressed={bangla} onClick={() => choose(1)} className="pf-bn" lang="bn">
            বাংলা
          </button>
        </div>
        <div className="pf-card">
          <div className="pf-card-head">
            <span className="pf-avatar" aria-hidden>
              <HeartPulse size={22} />
            </span>
            <div>
              <div className="pf-card-name">{line(0)}</div>
              <div className="pf-card-role">{line(1)}</div>
            </div>
          </div>
          <div className="pf-card-hours">
            <Clock size={16} aria-hidden />
            {line(2)}
          </div>
          <div className="pf-card-book">
            <CalendarCheck size={16} aria-hidden />
            {line(3)}
          </div>
        </div>
      </div>
      <div className="pf-copy">
        <span className="pf-icon">
          <Languages size={20} aria-hidden />
        </span>
        <h3 className="display">Bengali and English, side by side</h3>
        <p>
          Every section has both languages. Patients switch with one tap, and chamber hours read naturally in either.
        </p>
      </div>
    </article>
  );
}

/* Six miniature page layouts: [x, y, width, height, tone] in a 120 x 150 box. */
type Block = readonly [number, number, number, number, 'a' | 'b' | 'c'];
const LAYOUTS: readonly { Icon: typeof Baby; name: string; hue: string; blocks: readonly Block[] }[] = [
  {
    Icon: HeartPulse,
    name: 'Cardiology',
    hue: '#0f766e',
    blocks: [[10, 22, 48, 52, 'b'], [66, 22, 44, 52, 'a'], [10, 84, 30, 26, 'c'], [45, 84, 30, 26, 'c'], [80, 84, 30, 26, 'c'], [10, 120, 100, 18, 'b']],
  },
  {
    Icon: Baby,
    name: 'Pediatrics',
    hue: '#c7852a',
    blocks: [[10, 22, 100, 58, 'a'], [30, 68, 60, 26, 'c'], [10, 104, 46, 34, 'b'], [64, 104, 46, 34, 'b']],
  },
  {
    Icon: Bone,
    name: 'Orthopedics',
    hue: '#3f6184',
    blocks: [[10, 22, 32, 116, 'a'], [50, 22, 60, 30, 'b'], [50, 60, 60, 34, 'c'], [50, 102, 60, 36, 'b']],
  },
  {
    Icon: Brain,
    name: 'Neurology',
    hue: '#7a4f74',
    blocks: [[10, 22, 100, 24, 'b'], [10, 54, 46, 84, 'a'], [64, 54, 46, 38, 'c'], [64, 100, 46, 38, 'c']],
  },
  {
    Icon: Eye,
    name: 'Ophthalmology',
    hue: '#2b7f9e',
    blocks: [[35, 22, 50, 50, 'a'], [20, 82, 80, 10, 'b'], [10, 102, 30, 36, 'c'], [45, 102, 30, 36, 'c'], [80, 102, 30, 36, 'c']],
  },
  {
    Icon: Smile,
    name: 'Dentistry',
    hue: '#e2603f',
    blocks: [[10, 22, 66, 40, 'b'], [84, 22, 26, 40, 'c'], [10, 70, 100, 34, 'a'], [10, 112, 46, 26, 'c'], [64, 112, 46, 26, 'c']],
  },
];

function TemplateDeck({ running }: { running: boolean }) {
  const [active] = useCycle(LAYOUTS.length, 2400, running);

  return (
    <article className="pf-tile pf-templates">
      <div className="pf-stage pf-deck" aria-hidden>
        {LAYOUTS.map((l, i) => (
          <div
            key={l.name}
            className="pf-sheet"
            data-pos={(i - active + LAYOUTS.length) % LAYOUTS.length}
            style={{ '--hue': l.hue } as React.CSSProperties}
          >
            <svg viewBox="0 0 120 150">
              <rect className="pf-b" x="10" y="9" width="26" height="5" rx="2.5" />
              <rect className="pf-a" x="92" y="8" width="18" height="7" rx="3.5" />
              {l.blocks.map(([x, y, w, h, tone]) => (
                <rect key={`${x}-${y}`} className={`pf-${tone}`} x={x} y={y} width={w} height={h} rx="4" />
              ))}
            </svg>
            <span className="pf-sheet-tag">
              <l.Icon size={14} /> {l.name}
            </span>
          </div>
        ))}
      </div>
      <div className="pf-copy">
        <span className="pf-icon">
          <LayoutTemplate size={20} aria-hidden />
        </span>
        <h3 className="display">Templates by specialty</h3>
        <p>Six layouts for each of 13 specialties, written for that practice.</p>
      </div>
    </article>
  );
}

function PayAndPublish({ running }: { running: boolean }) {
  const [active] = useCycle(2, 2800, running);
  const live = active === 1;

  return (
    <article className="pf-tile pf-pay" data-live={live}>
      <div className="pf-stage" aria-hidden>
        <div className="pf-track">
          <span className="pf-track-draft">Draft</span>
          <span className="pf-track-live">Live</span>
          <span className="pf-coin">
            <span className="pf-coin-taka">৳</span>
            <Check className="pf-coin-check" size={32} strokeWidth={3} />
          </span>
        </div>
      </div>
      <div className="pf-copy">
        <span className="pf-icon">
          <Wallet size={20} aria-hidden />
        </span>
        <h3 className="display">Pay with bKash, publish instantly</h3>
        <p>Build for free. Your site goes live as soon as your maintenance payment succeeds.</p>
      </div>
    </article>
  );
}

const ADDRESSES = ['yourname.doctorpages.site', 'yourname.com'];

function OwnDomain({ running }: { running: boolean }) {
  const [active] = useCycle(ADDRESSES.length, 3800, running);

  return (
    <article className="pf-tile pf-domain">
      <div className="pf-stage" aria-hidden>
        <svg className="pf-globe" viewBox="-101 -101 202 202" fill="none">
          <circle r="100" />
          <path d="M-100 0 H100 M-87 -50 H87 M-87 50 H87" />
          {[0, 1, 2, 3].map((i) => (
            <ellipse key={i} rx="100" ry="100" style={{ animationDelay: `${i * -3}s` }} />
          ))}
        </svg>
        <div className="pf-address">
          <Lock size={14} />
          {ADDRESSES.map((a, i) => (
            <span
              key={a}
              className={i === active ? 'pf-typed is-on' : 'pf-typed'}
              style={{ '--n': a.length, '--steps': `steps(${a.length})` } as React.CSSProperties}
            >
              {a}
            </span>
          ))}
          <span className="pf-caret" />
        </div>
      </div>
      <div className="pf-copy">
        <span className="pf-icon">
          <Globe size={20} aria-hidden />
        </span>
        <h3 className="display">Your own domain</h3>
        <p>Start on a Doctor Pages subdomain, then connect a custom domain whenever you are ready.</p>
      </div>
    </article>
  );
}

export function PracticeFeatures() {
  const ref = useRef<HTMLElement>(null);
  /* 'static' until JavaScript runs, so the section is never blank without it. */
  const [reveal, setReveal] = useState<'static' | 'armed' | 'shown'>('static');
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPaused(true);
      return;
    }
    if (el.getBoundingClientRect().top > window.innerHeight) setReveal('armed');
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (entry.isIntersecting) setReveal('shown');
      },
      { rootMargin: '0px 0px -15% 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const running = visible && !paused;

  return (
    <section
      ref={ref}
      className="pf mx-auto w-full max-w-7xl px-4 py-20 md:px-6 md:py-28"
      data-reveal={reveal}
      data-running={running}
    >
      <div className="grid gap-6 px-2 md:grid-cols-[1.25fr_1fr] md:items-end md:px-0">
        <div>
          <div className="eyebrow">Why doctors choose us</div>
          <h2 className="display mt-5 text-[clamp(2.3rem,5vw,4.2rem)]">
            Made for how doctors
            <br />
            <em className="pf-actually">
              actually
              <svg viewBox="0 0 200 16" preserveAspectRatio="none" aria-hidden>
                <path d="M3 11 C45 3 90 3 118 8 S175 13 197 5" pathLength={1} />
              </svg>
            </em>{' '}
            practise.
          </h2>
        </div>
        <div className="max-w-md md:justify-self-end">
          <p className="text-[16px] leading-relaxed" style={{ color: 'var(--color-ink-soft)' }}>
            Most specialists in Bangladesh see patients across several chambers and in two languages. Doctor Pages is
            built around that from the start, not adapted from a generic builder.
          </p>
          <button type="button" className="pf-pause" onClick={() => setPaused((p) => !p)}>
            {paused ? <Play size={14} aria-hidden /> : <Pause size={14} aria-hidden />}
            {paused ? 'Play animation' : 'Pause animation'}
          </button>
        </div>
      </div>

      <div className="pf-grid">
        <ChamberMap running={running} />
        <LanguageCard running={running} />
        <TemplateDeck running={running} />
        <PayAndPublish running={running} />
        <OwnDomain running={running} />
      </div>
    </section>
  );
}
