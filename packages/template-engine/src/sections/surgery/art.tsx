import type { SiteLocale } from '../../i18n';
import { vars } from '../kit/vars';

/** A ceiling theatre light, seen from a little below, with its beam. */
export function TheatreLight() {
  const lenses = Array.from({ length: 8 }, (_, i) => ((i * 45 + 22.5) * Math.PI) / 180);
  return (
    <svg className="sg-light" viewBox="0 0 640 700" aria-hidden focusable="false">
      <defs>
        <linearGradient id="sg-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4ffe9" stopOpacity="0.34" />
          <stop offset="1" stopColor="#f4ffe9" stopOpacity="0.03" />
        </linearGradient>
      </defs>
      <path className="beam" fill="url(#sg-beam)" d="M134 142L16 660C130 712 510 712 624 660L506 142Z" />
      <g className="arm">
        <path d="M560 -120V8C560 30 548 38 530 38H366C336 38 320 48 320 74" />
        <circle cx="560" cy="4" r="17" />
      </g>
      <path className="dome" d="M120 138C132 92 214 62 320 62S508 92 520 138Z" />
      <ellipse className="face" cx="320" cy="142" rx="202" ry="62" />
      {lenses.map((a) => (
        <ellipse key={a} className="lens" cx={(320 + 146 * Math.cos(a)).toFixed(1)} cy={(141 + 42 * Math.sin(a)).toFixed(1)} rx="42" ry="13" />
      ))}
      <ellipse className="lens" cx="320" cy="141" rx="56" ry="17" />
      <path className="grip" d="M320 146V196" />
    </svg>
  );
}

// A running stitch: short dashes of equal length lying along an oval just outside the portrait.
const STITCHES = (() => {
  const from = 96, turn = 326, count = 54, step = 0.5;
  const points = Array.from({ length: turn / step + 1 }, (_, i) => {
    const a = ((from - i * step) * Math.PI) / 180;
    return [350 + 242 * Math.cos(a), 310 + 300 * Math.sin(a)] as const;
  });
  const run = [0];
  points.slice(1).forEach(([x, y], i) => run.push(run[i]! + Math.hypot(x - points[i]![0], y - points[i]![1])));
  const pitch = run[run.length - 1]! / (count - 0.4);
  const at = (length: number) => {
    const [x, y] = points[Math.max(0, run.findIndex((l) => l >= length - 0.01))]!;
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  };
  return Array.from({ length: count }, (_, n) => `M${at(n * pitch)}L${at((n + 0.6) * pitch)}`);
})();

/** The portrait sewn to the page with one fine thread, the curved needle still on it. */
export function Suture() {
  return (
    <svg className="sg-suture" viewBox="0 0 640 700" aria-hidden focusable="false">
      <g className="stitches">
        {STITCHES.map((d, i) => (
          <path key={d} d={d} style={vars({ '--i': i })} />
        ))}
      </g>
      <path className="thread" pathLength={1} d="M194.4 539.8C230 577 266 640 224 652C182 662 160 562 144.7 609.9" />
      <path className="needle" d="M146.9 610.4A50 50 0 0 1 48.2 595.6L49.0 591.7L50.1 587.8L51.5 584.1L53.2 580.5L55.1 577.1L57.4 573.9L59.8 570.8L62.5 568.0L62.5 568.0L60.3 571.2L58.3 574.5L56.6 577.9L55.2 581.4L54.1 585.0L53.4 588.7L52.9 592.3L52.7 596.0A45.5 45.5 0 0 0 142.5 609.5Z" />
    </svg>
  );
}

/** Scalpel, forceps, scissors and needle holder, laid in order on a tray. */
export function InstrumentTray() {
  const mirrored = (d: string, className?: string) => (
    <>
      <path className={className} d={d} />
      <path className={className} d={d} transform="scale(-1 1)" />
    </>
  );
  return (
    <svg className="sg-tray" viewBox="0 0 680 560" aria-hidden focusable="false">
      <defs>
        <clipPath id="sg-knife">
          <path d="M-8 128V34C-8 16 -4 5 3 0C12 18 14 56 11 84L8 128Z" />
        </clipPath>
      </defs>
      <rect className="rim" width="680" height="560" rx="34" />
      <rect className="cloth" x="16" y="16" width="648" height="528" rx="22" />
      <path className="fold" d="M336 16V544" />

      <g transform="translate(372 56)">
        <path className="light" d="M-8 128V34C-8 16 -4 5 3 0C12 18 14 56 11 84L8 128Z" />
        <g clipPath="url(#sg-knife)">
          <path className="glint" d="M-20 118L24 88" />
        </g>
        <path className="steel" d="M-7 112H7L10 168V430C10 444 -10 444 -10 430V168Z" />
        <path className="mark" d="M0 74V122M-4 196H4M-4 208H4M-4 220H4M-4 232H4M-4 244H4M-4 256H4M-4 268H4" />
      </g>

      <g transform="translate(428 56)">
        {mirrored('M-2 0H-6C-9 72 -21 140 -21 232C-21 322 -13 380 -11 424C-11 438 -6 441 0 441V414C-6 378 -12 312 -12 232C-12 150 -4 82 -2 0Z', 'steel')}
        {mirrored('M-19.5 196H-14M-20 206H-14M-20.5 216H-14M-20.5 226H-14M-20.5 236H-14M-20.5 246H-14M-20 256H-14', 'mark')}
      </g>

      <g transform="translate(502 56)">
        <path className="shank" d="M-7 160C-2 200 18 280 24 372" />
        <path className="shank" d="M7 160C2 200 -18 280 -24 372" />
        <ellipse className="loop" cx="25" cy="403" rx="17" ry="30" transform="rotate(-6 25 403)" />
        <ellipse className="loop" cx="-25" cy="403" rx="17" ry="30" transform="rotate(6 -25 403)" />
        {mirrored('M0 2C-6 6 -8 20 -9 44L-14 160C-14 182 -4 190 0 190Z', 'light')}
        <path className="mark" d="M0 10V150" />
        <circle className="screw" cy="172" r="6" />
      </g>

      <g transform="translate(598 56)">
        <path className="shank" d="M-6 118C0 160 16 260 22 372" />
        <path className="shank" d="M6 118C0 160 -16 260 -22 372" />
        <path className="ratchet" d="M-20 338H20" />
        <ellipse className="loop" cx="24" cy="403" rx="17" ry="30" transform="rotate(-6 24 403)" />
        <ellipse className="loop" cx="-24" cy="403" rx="17" ry="30" transform="rotate(6 -24 403)" />
        {mirrored('M0 24C-7 24 -8 30 -8.5 40L-14 116C-14 136 -4 142 0 142Z', 'light')}
        <path className="mark" d="M0 26V108M-6 46L6 54M-6 58L6 66M-7 70L7 78M-7 82L7 90M6 46L-6 54M6 58L-6 66M7 70L-7 78M7 82L-7 90" />
        <circle className="screw" cy="126" r="6" />
      </g>
    </svg>
  );
}

/** One long keyhole instrument: jaws at the origin, handle to the left. */
function Grasper({ className }: { className?: string }) {
  return (
    <g className={className}>
      <path className="handle" d="M-352 4C-366 26 -384 38 -396 52M-322 6C-320 30 -324 46 -324 58" />
      <ellipse className="loop" cx="-412" cy="74" rx="19" ry="27" transform="rotate(38 -412 74)" />
      <ellipse className="loop" cx="-325" cy="90" rx="18" ry="32" />
      <path className="grip" d="M-300 -13H-344C-360 -13 -366 4 -356 14H-300Z" />
      <path className="knob" d="M-300 -15H-280V15H-300Z" />
      <path className="shaft" d="M-282 0H-34" />
      <path className="sleeve" d="M-168 0H-74" />
      <path className="port" d="M-206 -24H-178C-170 -24 -172 -10 -162 -10V10C-172 10 -170 24 -178 24H-206Z" />
      <path className="jaw" d="M-36 -4C-24 -15 -10 -15 0 -9L-32 1Z" />
      <path className="jaw lower" d="M-36 4C-24 15 -10 15 0 9L-32 -1Z" />
    </g>
  );
}

/** The round view of a keyhole operation, with an instrument entering from each side. */
export function KeyholeView() {
  return (
    <svg className="sg-scope" viewBox="0 0 1200 480" aria-hidden focusable="false">
      <circle className="ring" cx="600" cy="240" r="226" />
      <path className="notch" d="M588 27H612L600 45Z" />
      <g transform="translate(474 362) rotate(33)">
        <Grasper />
      </g>
      <g transform="translate(726 362) scale(-1 1) rotate(33)">
        <Grasper className="moving" />
      </g>
    </svg>
  );
}

/** The double doors of an operating theatre. The portrait sits in the larger door's round window. */
export function TheatreDoors({ locale }: { locale: SiteLocale }) {
  return (
    <svg className="sg-doors" viewBox="0 0 600 700" aria-hidden focusable="false">
      <rect className="halo" x="122" y="0" width="356" height="86" rx="26" />
      <rect className="sign" x="136" y="12" width="328" height="60" rx="12" />
      <text x="300" y="51" textAnchor="middle">
        {locale === 'bn' ? 'অপারেশন থিয়েটার' : 'Operation Theatre'}
      </text>
      <path className="frame" d="M8 700V112C8 104 14 98 22 98H578C586 98 592 104 592 112V700Z" />
      <path className="leaf" d="M24 114H384V700H24ZM390 114H576V700H390Z" />
      <path className="kick" d="M24 606H384V700H24ZM390 606H576V700H390Z" />
      <circle className="rim" cx="194" cy="310" r="162" />
      <circle className="rim" cx="490" cy="310" r="72" />
      <circle className="glass" cx="490" cy="310" r="60" />
      <path className="lamp" d="M490 250V280M458 296C462 284 474 280 490 280S518 284 522 296Z" />
      <ellipse className="bulb" cx="490" cy="297" rx="33" ry="8" />
      <rect className="plate" x="354" y="426" width="14" height="124" rx="7" />
      <rect className="plate" x="406" y="426" width="14" height="124" rx="7" />
      <path className="seam" pathLength={1} d="M387 700V114" />
    </svg>
  );
}

const PATH = 'M84 566H456C584 566 584 398 456 398H150C24 398 12 236 122 196C150 186 176 184 206 184';
const STEPS: Array<{ x: number; y: number; en: string; bn: string; d: string; beside?: boolean }> = [
  { x: 84, y: 566, en: 'Consultation', bn: 'পরামর্শ', d: 'M-15 -11H15V8H-2L-9 15V8H-15ZM-7 -4H7M-7 2H3' },
  { x: 300, y: 566, en: 'Tests', bn: 'পরীক্ষা', d: 'M-6 -15H6M-4 -15V-4L-13 11C-14 14 -13 15 -10 15H10C13 15 14 14 13 11L4 -4V-15M-9 5H9' },
  { x: 440, y: 398, en: 'Operation', bn: 'অপারেশন', d: 'M-2 -1L3 4L-10 17L-15 12ZM-2 -1L7 -10C10 -13 13 -14 16 -14C16 -5 11 1 3 4' },
  { x: 214, y: 398, en: 'Home', bn: 'বাড়ি', d: 'M-16 0L0 -14L16 0M-11 -4V14H11V-4M-3 14V4H3V14' },
  { x: 48, y: 312, beside: true, en: 'Follow-up', bn: 'ফলোআপ', d: 'M-14 -11H14V14H-14ZM-14 -4H14M-7 -15V-9M7 -15V-9M-5 5L-1 9L6 1' },
];

/** The road from first visit to follow-up, ending at the doctor. */
export function RecoveryPath({ locale }: { locale: SiteLocale }) {
  return (
    <svg className="sg-path" viewBox="0 0 600 640" role="img" aria-label={STEPS.map((s) => s[locale]).join(', ')}>
      <path className="road" d={PATH} />
      <path className="line" pathLength={1} d={PATH} />
      <circle className="walker" r="8" style={{ offsetPath: `path('${PATH}')` }} />
      {STEPS.map((s, i) => (
        <g key={s.en} className="stop" style={vars({ '--i': i })}>
          <circle cx={s.x} cy={s.y} r="33" />
          <path d={s.d} transform={`translate(${s.x} ${s.y})`} />
          <text x={s.beside ? s.x + 46 : s.x} y={s.beside ? s.y + 7 : s.y + 60} textAnchor={s.beside ? undefined : "middle"}>
            {s[locale]}
          </text>
        </g>
      ))}
    </svg>
  );
}
