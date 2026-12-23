import type { SiteLocale } from '../../i18n';
import { vars } from '../kit/vars';

const digits = (n: number, locale: SiteLocale) => (locale === 'bn' ? n.toLocaleString('bn-BD') : String(n));
const polar = (cx: number, cy: number, r: number, degrees: number) => {
  const a = (degrees * Math.PI) / 180;
  return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
};

const BABY = 'M33 47C24 36 27 8 54 7C71 7 80 18 79 31C79.5 33 82.5 35 82 37C81.5 38.5 79.5 38.5 79.5 40C80 42 79 43.5 78 44.5C77.5 50 72 53 65 53C72 54 80 58 80 65C80 71 73 75 70 80C74 79.5 79 81 79 85C79 89.5 73 91 67 90C62 89.5 58 91 50 91.5C32 92 19 81 19 66C19 57 25 50 33 47Z';
const EARLY = 'M32 44C26 26 36 9 55 9C71 9 81 20 80 33C79 46 70 53 61 54C70 56 76 61 74 67C72 72 65 70 64 75C64 79 69 80 68 85C66 90 58 87 48 88C31 89 20 77 21 63C21 54 26 48 32 44Z';

/** A curled baby in profile, in a 100x100 box. `early` is the simpler shape of the first weeks. */
export function Baby({ transform, early }: { transform?: string; early?: boolean }) {
  return (
    <g className="gy-baby" transform={transform}>
      <g transform="rotate(8 50 50)">
        <path className="shape" d={early ? EARLY : BABY} />
        {/* arm, folded leg, closed eye */}
        {early ? null : <path className="folds" d="M40 58C44 67 57 68 66 58M48 81C54 73 61 70 68 70M65 35.5q3.5 2.6 7 0" />}
      </g>
    </g>
  );
}

/** A sleeping newborn wrapped in cloth, centred on 0,0. */
export function Bundle({ transform }: { transform: string }) {
  return (
    <g className="gy-bundle" transform={transform}>
      <g>
        <path className="cloth" d="M-108 6C-104 -34 -40 -54 34 -52C90 -50 116 -28 112 6C108 42 40 54 -22 48C-74 44 -110 32 -108 6Z" />
        <circle className="gy-skin" cx="66" cy="-4" r="33" />
        <path className="gy-face" d="M53 -3q5 5 11 0M71 -3q5 5 11 0M62 12q5 4 10 0" />
        <path className="fold" d="M-94 14C-52 -10 -10 -22 34 -36M-62 36C-22 24 10 8 34 24" />
      </g>
    </g>
  );
}

const onWheel = (week: number, r: number) => polar(320, 320, r, week * 9 - 90);
const arc = (from: number, to: number, r: number) => `M${onWheel(from, r)}A${r} ${r} 0 0 1 ${onWheel(to, r)}`;
const WEEKS = Array.from({ length: 40 }, (_, i) => i + 1);

// Weeks 1 to 13, 14 to 27 and 28 to 40. The lower label runs the other way so it reads upright.
const TRIMESTERS = [
  { from: 0, to: 13, text: `M${onWheel(0, 256)}A256 256 0 0 1 ${onWheel(13, 256)}`, en: 'First trimester', bn: 'প্রথম তিন মাস' },
  { from: 13, to: 27, text: `M${onWheel(27, 268)}A268 268 0 0 0 ${onWheel(13, 268)}`, en: 'Second trimester', bn: 'মাঝের তিন মাস' },
  { from: 27, to: 40, text: `M${onWheel(27, 256)}A256 256 0 0 1 ${onWheel(40, 256)}`, en: 'Third trimester', bn: 'শেষ তিন মাস' },
];

/** The pregnancy wheel used at antenatal visits: forty weeks in three trimesters, ending at the baby. */
export function PregnancyWheel({ locale }: { locale: SiteLocale }) {
  return (
    <svg className="gy-art gy-wheel" viewBox="0 0 640 640" role="img" aria-label={locale === 'bn' ? 'গর্ভাবস্থার চল্লিশ সপ্তাহের চাকা' : 'A wheel of the forty weeks of pregnancy'}>
      <g className="band">
        {TRIMESTERS.map((t, i) => (
          <g key={t.en}>
            <path className={`t${i + 1}`} pathLength={1} d={arc(t.from + 0.12, t.to - 0.12, 262)} style={vars({ '--i': i })} />
            <path id={`gy-t${i}`} d={t.text} style={{ stroke: 'none' }} />
            <text>
              <textPath href={`#gy-t${i}`} startOffset="50%" textAnchor="middle">
                {locale === 'bn' ? t.bn : t.en}
              </textPath>
            </text>
          </g>
        ))}
      </g>
      <path className="ticks" d={WEEKS.slice(0, -1).map((w) => `M${onWheel(w, 295)}L${onWheel(w, w % 4 ? 299 : 304)}`).join('')} />
      {WEEKS.filter((w) => w % 4 === 0 && w < 40).map((w) => {
        const [x, y] = onWheel(w, 322).split(' ');
        return (
          <text key={w} x={x} y={y} dy="0.35em" textAnchor="middle">
            {digits(w, locale)}
          </text>
        );
      })}
      <circle className="day" cx="320" cy="25" r="10" />
      <circle className="term" cx="320" cy="56" r="50" />
      <Baby transform="translate(283 19) scale(0.74)" />
    </svg>
  );
}

/** A mother in a shawl holding her newborn, standing in front of the arched portrait. */
export function MotherAndChild() {
  return (
    <svg className="gy-art gy-front gy-mother" viewBox="-10 0 632 590" aria-hidden focusable="false">
      <g className="fill">
        <path className="shawl" d="M18 580C10 500 28 440 66 402C92 376 102 356 100 326C96 262 128 218 180 216C236 214 266 262 256 322C252 354 266 376 292 398C332 434 348 500 340 580Z" />
        <g transform="rotate(12 184 300)">
          <path className="gy-skin" d="M184 238C214 238 230 262 228 294C226 328 206 354 184 354C162 354 142 328 140 294C138 262 154 238 184 238Z" />
          <path className="hair" d="M184 237C160 237 137 260 139 297C152 292 176 276 186 252C194 276 214 292 229 297C231 260 208 237 184 237Z" />
          <path className="gy-face" d="M156 308q8 6 16 0M196 308q8 6 16 0M177 332q7 5 14 0" />
        </g>
        <path className="wrap" d="M18 580C10 500 28 440 66 402C86 440 98 478 130 506C180 540 250 530 300 486C318 470 316 440 292 398C332 434 348 500 340 580Z" />
        <Bundle transform="translate(196 460) rotate(-14)" />
        <path className="wrap" d="M66 402C60 470 84 520 150 536C190 546 226 540 250 524C262 516 258 502 244 504C190 512 130 480 66 402Z" />
        <path className="gy-skin" d="M240 504C258 497 280 494 288 502C294 511 270 524 247 526C256 519 252 508 240 504Z" />
      </g>
      <path className="line" pathLength={1} d="M-6 580H18C10 500 28 440 66 402C92 376 102 356 100 326C96 262 128 218 180 216C236 214 266 262 256 322C252 354 266 376 292 398C332 434 348 500 340 580H618" />
    </svg>
  );
}

export function Arch() {
  return (
    <svg className="gy-art gy-arch" viewBox="-10 0 632 590" aria-hidden focusable="false">
      <path pathLength={1} d="M278 580V175a167 167 0 0 1 334 0V580" />
    </svg>
  );
}

/** One night's moon: the lit part grows from the right until day 14, then shrinks to the left. */
function moonPath(day: number, r: number) {
  const lit = day <= 14 ? day / 14 : (28 - day) / 14;
  const rx = Math.abs(1 - 2 * lit) * r;
  const outer = day <= 14 ? 1 : 0;
  const inner = lit < 0.5 ? 1 - outer : outer;
  return `M0 ${-r}A${r} ${r} 0 0 ${outer} 0 ${r}A${rx.toFixed(1)} ${r} 0 0 ${inner} 0 ${-r}Z`;
}
// Day 14 sits at the very top; the arch opens at the feet.
const nightAt = (day: number, r: number) => polar(350, 354, r, -90 + (day - 14) * 7.1);
const DAYS = Array.from({ length: 28 }, (_, i) => i + 1);

/** A 28 day cycle as moon phases over the portrait: period first, full moon at ovulation. */
export function MoonCycle({ locale }: { locale: SiteLocale }) {
  const bn = locale === 'bn';
  return (
    <svg className="gy-art gy-moon" viewBox="0 0 700 600" role="img" aria-label={bn ? '২৮ দিনের মাসিক চক্র, ১৪তম দিনে ডিম্বস্ফোটন' : 'A 28 day menstrual cycle with ovulation on day 14'}>
      <path className="fertile" d={`M${nightAt(8.7, 258)}A258 258 0 0 1 ${nightAt(14.3, 258)}`} />
      <path id="gy-fertile" fill="none" d={`M${nightAt(6, 230)}A230 230 0 0 1 ${nightAt(17, 230)}`} />
      <text className="night" style={vars({ '--i': 14 })}>
        <textPath href="#gy-fertile" startOffset="50%" textAnchor="middle">{bn ? 'উর্বর দিন' : 'Fertile days'}</textPath>
      </text>
      {DAYS.map((day) => (
        <g key={day} className="night" transform={`translate(${nightAt(day, 287)})`} style={vars({ '--i': day })}>
          {day <= 5 ? (
            <path className="drop" d="M0 -17C7 -7 11.5 -1 11.5 5.5A11.5 11.5 0 0 1 -11.5 5.5C-11.5 -1 -7 -7 0 -17Z" />
          ) : (
            <>
              <circle className="dark" r={day === 14 ? 21 : 14.5} />
              <path className="lit" d={moonPath(day, day === 14 ? 21 : 14.5)} />
            </>
          )}
        </g>
      ))}
      <circle className="halo" cx="350" cy="67" r="23" />
      <text className="key" x="350" y="26" textAnchor="middle">{bn ? '১৪তম দিন, ডিম্বস্ফোটন' : 'Day 14, ovulation'}</text>
      <text x="62" y="416" textAnchor="middle">{bn ? 'মাসিক' : 'Period'}</text>
      <text x="642" y="446" textAnchor="middle">{bn ? '২৮তম দিন' : 'Day 28'}</text>
    </svg>
  );
}

const LEFT_TUBE = 'M172 122C126 62 56 66 36 126C28 152 32 172 42 190';
const EGG_PATH = 'M100 238C82 236 48 216 42 190C32 172 28 152 36 126C56 66 126 62 172 122';

/** Uterus, tubes and ovaries in flat tints. The right side mirrors the left. */
export function WombShape() {
  const side = (
    <>
      <path className="cord" d="M146 252L204 238" />
      <path className="tube" pathLength={1} d={LEFT_TUBE} />
      <path className="fringe" d="M28 180C27 200 19 211 9 220C7 232 22 238 29 229C32 242 47 242 51 230C56 240 72 237 71 225C62 214 55 202 53 180Z" />
      <ellipse className="ovary" cx="114" cy="262" rx="45" ry="30" transform="rotate(-16 114 262)" />
    </>
  );
  return (
    <>
      <g>{side}</g>
      <g transform="matrix(-1 0 0 1 640 0)">{side}</g>
      <path className="body" d="M320 56C400 56 462 72 484 118C510 176 488 274 440 344C406 392 384 410 380 452V512C380 536 260 536 260 512V452C256 410 234 392 200 344C152 274 130 176 156 118C178 72 240 56 320 56Z" />
      <path className="neck" d="M296 514C306 520 334 520 344 514" />
    </>
  );
}

/** The uterus holds the portrait, while an egg makes its way along the tube. */
export function Womb() {
  return (
    <svg className="gy-art gy-womb" viewBox="0 36 640 500" aria-hidden focusable="false">
      <WombShape />
      {[96, 116, 134].map((x, i) => (
        <g key={x} className="follicle">
          <circle cx={x} cy={[269, 255, 258][i]} r={[6, 8, 5][i]} />
          <circle cx={640 - x} cy={[269, 255, 258][i]} r={[6, 8, 5][i]} />
        </g>
      ))}
      <circle className="egg" r="7.5" style={{ offsetPath: `path('${EGG_PATH}')` }} />
    </svg>
  );
}

const STAGES = [
  { week: 8, size: 0.2 },
  { week: 14, size: 0.36 },
  { week: 20, size: 0.53 },
  { week: 26, size: 0.7 },
  { week: 32, size: 0.86 },
  { week: 40, size: 1 },
];

/** A row of babies growing week by week, all in one pose so they stay readable when small. */
export function Growth({ locale }: { locale: SiteLocale }) {
  return (
    <ul className="gy-growth">
      {STAGES.map(({ week, size }, i) => (
        <li key={week}>
          <svg viewBox="0 0 100 100" aria-hidden focusable="false" style={vars({ '--s': size, '--i': i })}>
            <circle className="sac" cx="50" cy="50" r="50" />
            <Baby early={week < 20} transform="translate(6 6) scale(0.88)" />
          </svg>
          {locale === 'bn' ? `${digits(week, locale)} সপ্তাহ` : `Week ${week}`}
        </li>
      ))}
      <li className="glide" aria-hidden />
    </ul>
  );
}

const PETAL = 'M300 480C178 384 186 170 300 36C414 170 422 384 300 480Z';
const petal = (angle: number, scale: number, kind = '') => (
  <path key={angle} className={`petal ${kind}`} d={PETAL} style={vars({ '--a': `${angle}deg`, '--k': scale })} />
);

/** Shapla, the national flower, opening behind the portrait. */
export function LilyBack() {
  return (
    <svg className="gy-art gy-lily" viewBox="-12 24 624 560" aria-hidden focusable="false">
      <ellipse className="leaf" cx="300" cy="536" rx="236" ry="28" />
      <ellipse className="water" cx="300" cy="548" rx="286" ry="32" />
      <ellipse className="water ripple" cx="300" cy="548" rx="286" ry="32" />
      {[petal(-70, 0.78, 'outer'), petal(70, 0.78, 'outer'), petal(-46, 0.92), petal(46, 0.92), petal(-23, 0.98), petal(23, 0.98), petal(0, 1)]}
    </svg>
  );
}

/** The near petals hold a sleeping newborn. */
export function LilyFront() {
  return (
    <svg className="gy-art gy-front gy-lily" viewBox="-12 24 624 560" aria-hidden focusable="false">
      <Bundle transform="translate(282 414) rotate(-9)" />
      <path className="petal near" style={vars({ '--a': '0deg', '--k': 1 })} d="M300 540C190 544 82 484 44 372C160 366 262 428 300 540Z" />
      <path className="petal near" style={vars({ '--a': '0deg', '--k': 1 })} d="M300 540C410 544 518 484 556 372C440 366 338 428 300 540Z" />
      <path className="petal near" style={vars({ '--a': '0deg', '--k': 1 })} d="M300 553C232 530 222 478 300 440C378 478 368 530 300 553Z" />
    </svg>
  );
}
