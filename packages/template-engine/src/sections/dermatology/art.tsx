import type { SiteLocale } from '../../i18n';
import { vars } from '../kit/vars';
import { Follicle, SkinLayers, SweatGland } from './skin';

const polar = (cx: number, cy: number, r: number, degrees: number) => {
  const a = (degrees * Math.PI) / 180;
  return [(cx + r * Math.sin(a)).toFixed(1), (cy - r * Math.cos(a)).toFixed(1)] as const;
};

/* ---------- 01 ---------- */

/** A dermatoscope seen from the front: lens, ring of lights, handle. */
export function Dermatoscope() {
  return (
    <svg className="dt-scope" viewBox="0 0 620 620" aria-hidden focusable="false">
      <g transform="rotate(-45 262 262)">
        <path fill="#6d594d" d="M236 490H288V530H236Z" />
        <path fill="#54443b" d="M224 524H300C308 524 312 530 312 538L306 716C305 734 294 744 278 744H246C230 744 219 734 218 716L212 538C212 530 216 524 224 524Z" />
        <rect fill="#bd9d70" x="249" y="556" width="26" height="50" rx="13" />
        <path stroke="#33271f" strokeWidth="5" strokeLinecap="round" d="M242 640H282M242 656H282M242 672H282" />
      </g>
      <circle fill="#54443b" cx="262" cy="262" r="246" />
      <circle fill="#33271f" cx="262" cy="262" r="226" />
      <g fill="#c9a87e">
        {Array.from({ length: 24 }, (_, i) => {
          const [x, y] = polar(262, 262, 205, i * 15);
          return <circle key={i} cx={x} cy={y} r="7" />;
        })}
      </g>
      <g className="lit" fill="#fff3dc">
        <circle cx="262" cy="57" r="18" fill="#f6d49b" opacity="0.4" />
        <circle cx="262" cy="57" r="8" />
      </g>
      <circle fill="#1b1310" cx="262" cy="262" r="184" />
    </svg>
  );
}

/* ---------- 02 ---------- */

/** The skin in section, running the full width of the page. */
export function SkinGround() {
  return (
    <svg className="dt-ground" viewBox="0 -110 2400 410" preserveAspectRatio="xMidYMax slice" aria-hidden focusable="false">
      <SkinLayers width={2400} bottom={300} />
      {[180, 1200, 1660, 2230].map((x) => (
        <SweatGland key={x} x={x} flow={x === 1200} />
      ))}
      {[60, 350, 760, 1880, 2060, 2340].map((x, i) => (
        <Follicle key={x} x={x} tilt={i % 2 ? 6 : 12} />
      ))}
      {/* beside the portrait: one place on a wide screen, another on a phone */}
      <g className="on-wide">
        <Follicle x={960} />
      </g>
      <g className="on-phone">
        <Follicle x={1440} />
      </g>
    </svg>
  );
}

/* ---------- 03 ---------- */

/** The six skin types doctors use to judge how skin takes sun and laser, light to deep. */
const TONES = ['#f5dfd0', '#ecc9ae', '#d9aa85', '#b9825c', '#8a583b', '#533426'];
const leaf = (i: number) => i * 25 - 62.5;

export function ToneFan({ locale }: { locale: SiteLocale }) {
  const numeral = (i: number) => (locale === 'bn' ? (i + 1).toLocaleString('bn-BD') : ['I', 'II', 'III', 'IV', 'V', 'VI'][i]);
  const [x0, y0] = polar(400, 450, 424, leaf(0) - 4);
  const [x1, y1] = polar(400, 450, 424, leaf(5) + 4);
  return (
    <svg className="dt-fan" viewBox="0 0 800 640" role="img" aria-label={locale === 'bn' ? 'হালকা থেকে গাঢ়, ত্বকের ছয়টি ধরন' : 'The six skin types, from light to deep'}>
      {TONES.map((tone, i) => (
        <g key={tone} className="leaf" style={vars({ '--a': `${leaf(i)}deg`, '--i': i })}>
          <rect x="318" y="50" width="164" height="400" rx="30" fill={tone} />
          <text x="400" y="104" textAnchor="middle" fill={i < 3 ? '#4a2f22' : '#fff'}>
            {numeral(i)}
          </text>
        </g>
      ))}
      <path className="track" pathLength={1} d={`M${x0} ${y0}A424 424 0 0 1 ${x1} ${y1}`} />
      <g className="marker">
        <circle cx="400" cy="26" r="11" />
      </g>
    </svg>
  );
}

/* ---------- 04 ---------- */

/** The sun's path from 6 to 18 h on a circle segment, noon at the top, with the strong-UV hours marked. */
export function SunPath({ locale, compact }: { locale: SiteLocale; compact?: boolean }) {
  const bn = locale === 'bn';
  const [w, h, half, rise, top] = compact ? [360, 142, 158, 74, 48] : [1240, 236, 570, 150, 64];
  const r = (half * half + rise * rise) / (2 * rise);
  const span = (Math.asin(half / r) * 180) / Math.PI;
  const cx = w / 2;
  const cy = top + r;
  const angle = (hour: number) => ((hour - 12) / 6) * span;
  const spot = (hour: number, offset = 0) => polar(cx, cy, r + offset, angle(hour));
  const arc = (from: number, to: number) => `M${spot(from).join(' ')}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${spot(to).join(' ')}`;
  const label = (hour: number, offset: number, words: string, anchor: 'start' | 'middle' | 'end', className?: string) => {
    const [along, y] = spot(hour, offset);
    // on a phone the ends of the day sit at the page edge, clear of the portrait
    const x = compact && hour === 6 ? 2 : compact && hour === 18 ? w - 2 : along;
    return (
      <text className={className} x={x} y={y} textAnchor={anchor}>
        {words}
      </text>
    );
  };
  const gap = compact ? 16 : 26;
  return (
    <svg
      className={`dt-sky ${compact ? 'compact' : 'wide'}`}
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label={bn ? 'সকাল ১০টা থেকে বিকেল ৪টা পর্যন্ত রোদ সবচেয়ে তীব্র' : 'The sun is strongest from 10 am to 4 pm'}
    >
      <path className="day" pathLength={1} d={arc(6, 18)} />
      <path className="strong" pathLength={1} d={arc(10, 16)} />
      {label(6, compact ? -26 : -34, bn ? 'সকাল ৬টা' : '6 am', 'start')}
      {label(18, compact ? -26 : -34, bn ? 'সন্ধ্যা ৬টা' : '6 pm', 'end')}
      {label(10, gap, bn ? 'সকাল ১০টা' : '10 am', 'end')}
      {label(16, gap, bn ? 'বিকেল ৪টা' : '4 pm', 'start')}
      {label(13, gap + (compact ? 6 : 4), bn ? 'তীব্র রোদ' : 'Strongest sun', 'middle', 'key')}
      <g className="sun" style={vars({ '--from': `${angle(7).toFixed(2)}deg`, '--to': `${angle(17).toFixed(2)}deg`, '--rest': `${angle(8.6).toFixed(2)}deg`, transformOrigin: `${cx}px ${cy.toFixed(1)}px` })}>
        <circle className="glow" cx={cx} cy={top} r={compact ? 17 : 31} />
        <circle cx={cx} cy={top} r={compact ? 10 : 18} />
      </g>
    </svg>
  );
}

/** A tube of sunscreen standing on its cap. */
export function Sunscreen({ locale }: { locale: SiteLocale }) {
  return (
    <svg className="dt-tube" viewBox="0 0 120 230" aria-hidden focusable="false">
      <path className="cap" d="M32 188H88V220C88 226 84 230 78 230H42C36 230 32 226 32 220Z" />
      <path fill="#fff" stroke="#e6dcbc" strokeWidth="2" d="M10 14H110L94 180C93 186 90 190 84 190H36C30 190 27 186 26 180Z" />
      <path fill="#f3bf4e" d="M8 0H112V16H8Z" />
      <circle fill="#f3bf4e" cx="60" cy="66" r="17" />
      <text x="60" y="122" textAnchor="middle">SPF</text>
      <text x="60" y="152" textAnchor="middle">{locale === 'bn' ? '৩০+' : '30+'}</text>
    </svg>
  );
}

/* ---------- 05 ---------- */

/** The skin barrier: flat cells laid over living ones, with a drop of moisture landing on them. */
export function MoistBarrier() {
  const flat = 'c14 -11 32 -13 56 -13s42 2 56 13c-14 11 -32 13 -56 13s-42 -2 -56 -13Z';
  return (
    <svg className="dt-barrier" viewBox="0 0 640 700" aria-hidden focusable="false">
      <g fill="#e9b8a5">
        {[0, 1].map((row) =>
          Array.from({ length: 6 - row }, (_, i) => <path key={`${row}-${i}`} d={`M${-28 + row * 58 + i * 116} ${592 + row * 27}${flat}`} opacity={1 - row * 0.2} />),
        )}
      </g>
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i}>
          <ellipse cx={34 + i * 71.5} cy="665" rx="33" ry="25" fill="#f3d3c5" />
          <circle cx={34 + i * 71.5} cy="667" r="8" fill="#dba592" />
        </g>
      ))}
      <ellipse className="ripple" cx="82" cy="575" rx="34" ry="6" fill="none" stroke="#5cb0c6" strokeWidth="3" />
      <path className="fall" fill="#6db9cd" d="M82 512C92 530 102 541 102 553A20 20 0 0 1 62 553C62 541 72 530 82 512Z" />
    </svg>
  );
}

/* ---------- 06 ---------- */

const SPOTS = [
  {
    en: ['Asymmetry', 'One half unlike the other'], bn: ['অসমতা', 'দুই অর্ধেক এক রকম নয়'],
    art: (
      <>
        <path fill="#a06a4a" d="M36 17C50 13 63 22 61 36C60 46 52 47 47 53C42 59 32 59 27 51C23 45 25 41 22 35C18 27 25 20 36 17Z" />
        <path className="rule" d="M40 8V64" strokeDasharray="4 4" />
      </>
    ),
  },
  {
    en: ['Border', 'Edges uneven or blurred'], bn: ['কিনারা', 'ধার অসমান বা ঝাপসা'],
    art: <path fill="#a06a4a" d="M34 15C39 11 42 18 47 16C53 14 54 21 58 24C63 28 57 32 60 37C63 43 56 44 55 50C53 57 47 52 42 56C37 61 33 54 28 55C21 56 23 48 18 45C13 41 20 37 17 32C14 26 22 26 24 21C26 16 30 19 34 15Z" />,
  },
  {
    en: ['Colour', 'More than one shade'], bn: ['রং', 'একাধিক রঙের ছোপ'],
    art: (
      <>
        <circle fill="#a06a4a" cx="38" cy="36" r="21" />
        <path fill="#5c3626" d="M38 15A21 21 0 0 1 55 48C47 46 48 38 41 34C34 30 33 22 38 15Z" />
        <path fill="#d5a988" d="M18.5 43.5C26 41 34 45 36 57A21 21 0 0 1 18.5 43.5Z" />
      </>
    ),
  },
  {
    en: ['Diameter', 'Wider than 6 mm'], bn: ['ব্যাস', '৬ মিলিমিটারের বেশি'],
    art: (
      <>
        <circle fill="#a06a4a" cx="38" cy="30" r="18" />
        <path className="rule" d="M20 60H56M20 55V65M56 55V65" />
      </>
    ),
  },
  {
    en: ['Evolving', 'Changing over time'], bn: ['পরিবর্তন', 'সময়ের সঙ্গে বদলানো'],
    art: (
      <>
        <circle fill="none" stroke="#b98a6d" strokeWidth="1.8" strokeDasharray="4 4" cx="38" cy="36" r="24" />
        <circle fill="#d5a988" cx="38" cy="36" r="17" />
        <circle fill="#a06a4a" cx="38" cy="36" r="9.5" />
      </>
    ),
  },
];

/** The ABCDE check: five signs in a mole worth showing to a doctor. */
export function MoleCheck({ locale }: { locale: SiteLocale }) {
  return (
    <ol className="dt-check" lang={locale}>
      {SPOTS.map((spot, i) => {
        const [name, hint] = locale === 'bn' ? spot.bn : spot.en;
        return (
          <li key={spot.en[0]} style={vars({ '--i': i })}>
            <svg viewBox="0 0 76 72" aria-hidden focusable="false">{spot.art}</svg>
            <p>
              <b>{name}</b>
              <span>{hint}</span>
            </p>
          </li>
        );
      })}
    </ol>
  );
}
