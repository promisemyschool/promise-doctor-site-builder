import type { SiteLocale } from '../../i18n';
import { vars } from '../kit/vars';

const polar = (cx: number, cy: number, r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
};

/* ---------- 01 the open eye ---------- */

const UPPER_LID = 'M24 300C104 148 236 58 400 58C566 58 694 134 776 254';
const EYE = `${UPPER_LID}C694 392 560 466 400 466C240 466 106 410 24 300Z`;

/** Everything between the lids. The portrait sits in the pupil, above this drawing. */
export function EyeWhite() {
  return (
    <svg className="ey-eye" viewBox="0 0 800 500" aria-hidden focusable="false">
      <clipPath id="ey-opening">
        <path d={EYE} />
      </clipPath>
      <g clipPath="url(#ey-opening)">
        <path className="white" d={EYE} />
        <path className="corner" d="M24 300C56 282 84 288 98 304C84 326 56 326 24 300Z" />
        <circle className="iris" cx="400" cy="262" r="212" />
        <path
          className="rays"
          d={Array.from({ length: 96 }, (_, i) => `M${polar(400, 262, 174, i * 3.75)}L${polar(400, 262, i % 2 ? 190 : 198, i * 3.75)}`).join('')}
        />
        <circle className="limbus" cx="400" cy="262" r="209" />
        <path className="shade" d={`${UPPER_LID}C694 164 566 90 400 90C236 90 104 178 24 300Z`} />
      </g>
    </svg>
  );
}

export function EyeLids() {
  return (
    <svg className="ey-eye ey-lids" viewBox="0 0 800 500" aria-hidden focusable="false">
      <path className="crease" pathLength={1} d="M78 176C166 66 276 10 404 10C548 10 670 66 754 164" />
      <path className="lower" pathLength={1} d="M24 300C106 410 240 466 400 466C560 466 694 392 776 254" />
      <path className="upper" pathLength={1} d={UPPER_LID} />
      <circle className="glint" cx="270" cy="123" r="11" />
    </svg>
  );
}

/* ---------- 02 the sight chart ---------- */

// Letter heights keep the true proportions of a 6/60 to 6/6 chart.
const ROWS = [
  { metres: 60, size: 90, y: 30, turns: [0] },
  { metres: 36, size: 54, y: 150, turns: [90, 180] },
  { metres: 24, size: 36, y: 232, turns: [270, 0, 90] },
  { metres: 18, size: 27, y: 296, turns: [180, 90, 0, 270] },
  { metres: 12, size: 18, y: 350, turns: [0, 270, 180, 90, 0] },
  { metres: 9, size: 13.5, y: 396, turns: [90, 0, 270, 0, 180, 90] },
  { metres: 6, size: 9, y: 437, turns: [180, 270, 0, 90, 180, 0, 270] },
];

const E = 'M0 0H5V1H1V2H5V3H1V4H5V5H0Z';

function Letters() {
  return ROWS.map(({ metres, size, y, turns }) => {
    const step = size + Math.max(size * 0.8, 13);
    const left = 128 - (step * (turns.length - 1) + size) / 2;
    return turns.map((turn, i) => (
      <path key={`${metres}-${i}`} d={E} transform={`translate(${(left + i * step).toFixed(1)} ${y}) scale(${size / 5}) rotate(${turn} 2.5 2.5)`} />
    ));
  });
}

/** A tumbling E chart: no alphabet needed, so it reads the same in both languages. */
export function SightChart({ digits, label }: { digits: (n: number) => string; label: string }) {
  return (
    <svg className="ey-chart" viewBox="0 0 300 480" role="img" aria-label={label}>
      <g className="blurred">
        <Letters />
      </g>
      <g className="sharp">
        <Letters />
      </g>
      {ROWS.map(({ metres, size, y }, i) => (
        <text key={metres} x="282" y={y + size / 2} dy="0.35em" textAnchor="end" data-minor={i % 2 === 1 || undefined}>
          {`${digits(6)}/${digits(metres)}`}
        </text>
      ))}
      <circle className="reader" cx="16" cy="75" r="4.5" />
    </svg>
  );
}

/* ---------- 03 spectacles ---------- */

// The same rounded shape as `.ey-lens` in the stylesheet, so the portrait meets the rim exactly.
const lens = (x: number, y: number) =>
  `M${x} ${y + 113}A132 113 0 0 1 ${x + 132} ${y}H${x + 154}A132 113 0 0 1 ${x + 286} ${y + 113}A143 157 0 0 1 ${x} ${y + 113}Z`;
const RIGHT_LENS = lens(410, 40);
const READING = { en: ['F P', 'T O Z', 'L P E D'], bn: ['ক খ', 'গ ঘ চ', 'ছ জ ত দ'] };
const LINES = [{ y: 146, size: 84 }, { y: 216, size: 54 }, { y: 264, size: 34 }];

/** The right lens: letters that come clear through it. */
export function Reading({ locale }: { locale: SiteLocale }) {
  const lines = READING[locale === 'bn' ? 'bn' : 'en'].map((line, i) => (
    <text key={line} x="553" y={LINES[i].y} fontSize={LINES[i].size} textAnchor="middle">
      {line}
    </text>
  ));
  return (
    <svg className="ey-specs ey-reading" viewBox="0 0 720 350" aria-hidden focusable="false">
      <clipPath id="ey-lens">
        <path d={RIGHT_LENS} />
      </clipPath>
      <g clipPath="url(#ey-lens)">
        <path className="glass" d={RIGHT_LENS} />
        <path className="glint" d="M470 20L380 340H424L514 20Z" />
        <g className="blurred">{lines}</g>
        <g className="sharp">{lines}</g>
      </g>
    </svg>
  );
}

export function Spectacles() {
  return (
    <svg className="ey-specs" viewBox="0 0 720 350" aria-hidden focusable="false">
      <path className="pad" d="M316 178C326 186 328 206 320 222M404 178C394 186 392 206 400 222" />
      <path className="rim" pathLength={1} d={lens(24, 40)} />
      <path className="rim" pathLength={1} d={RIGHT_LENS} />
      <path className="bridge" pathLength={1} d="M307 128C326 92 394 92 413 128" />
      <path className="hinge" d="M31 110C22 104 13 103 3 105M689 110C698 104 707 103 717 105" />
    </svg>
  );
}

/* ---------- 04 and the services figure: the eye in section, looking left, centred on 0 0 with radius 100 ---------- */

function Globe() {
  return (
    <>
      <path className="nerve" d="M80 34C98 40 112 44 130 46" />
      <path className="vitreous" d="M-84 -54A100 100 0 1 1 -84 54A62 62 0 0 1 -84 -54Z" />
      <path className="wall" d="M-84 -54A100 100 0 1 1 -84 54" />
      <path className="retina" pathLength={1} d="M-36 -82A89.5 89.5 0 1 1 -36 82" />
      <path className="cornea" d="M-84 54A62 62 0 0 1 -84 -54" />
      <path className="zonule" d="M-59 -39L-68 -60M-59 39L-68 60" />
      <path className="lens" d="M-60 -39C-80 -20 -80 20 -60 39C-34 20 -34 -20 -60 -39Z" />
      <path className="iris" d="M-81 -51L-77 -29M-81 51L-77 29" />
    </>
  );
}

/** The lids in section. They stay put when the globe turns. */
function Lids() {
  return (
    <g className="ey-lid">
      <path d="M-52 -103C-94 -102 -124 -76 -129 -38C-130 -30 -120 -29 -117 -36C-109 -58 -95 -74 -74 -84Z" />
      <path d="M-56 101C-92 98 -118 78 -125 46C-126 38 -117 37 -114 43C-106 62 -94 76 -74 86Z" />
      <path className="lash" d="M-128 -38C-138 -33 -147 -35 -153 -43M-125 47C-132 45 -138 47 -143 53" />
    </g>
  );
}

// From one point on the portrait, through the cornea and lens, to one point on the retina.
const RAYS = ['M324 236L436 204L506 204L696 236', 'M324 236L436 268L506 268L696 236'];

export function HowWeSee() {
  return (
    <svg className="ey-optics" viewBox="0 0 780 460" aria-hidden focusable="false">
      <g className="ey-globe" transform="translate(577 236) scale(1.33)">
        <Globe />
        <Lids />
      </g>
      <path className="ray axis" pathLength={1} d="M324 236H696" />
      {RAYS.map((d) => (
        <path key={d} className="ray" pathLength={1} d={d} />
      ))}
      <circle className="source" cx="324" cy="236" r="6" />
      <circle className="focus" cx="696" cy="236" r="6" />
      <circle className="light" r="6" style={{ offsetPath: `path('${RAYS[0]}')` }} />
    </svg>
  );
}

/** Beside the services: the part of the eye each service is about answers in turn. */
export function EyeFigure() {
  return (
    <svg className="ey-figure" viewBox="-195 -140 350 280" aria-hidden focusable="false">
      <g className="ey-globe">
        <Globe />
        <path className="cloud" d="M-60 -39C-80 -20 -80 20 -60 39C-34 20 -34 -20 -60 -39Z" />
        <path className="vessels" pathLength={1} d="M80 36C66 16 60 -10 36 -48M69 18C50 8 34 6 18 -6M80 36C60 48 40 54 14 72M58 50C46 42 36 38 20 38" />
        <path className="pressure" d="M10 -36V-66M3 -58L10 -66L17 -58M10 36V66M3 58L10 66L17 58M34 0H64M56 -7L64 0L56 7" />
      </g>
      <g className="light">
        <path d="M-192 -22H-109L-60 -19L89 0L-60 19L-109 22H-192" />
        <circle cx="89" cy="0" r="4" />
      </g>
      <Lids />
      <path className="glasses" d="M-170 -52C-158 -20 -158 20 -170 52C-180 20 -180 -20 -170 -52Z" />
      <path className="sight" d="M-192 0H-20" />
      <g className="tears">
        <path d="M-110 36A66 66 0 0 1 -110 -36" />
        <path className="drop" d="M-148 64C-140 76 -136 82 -136 89A12 12 0 0 1 -160 89C-160 82 -156 76 -148 64Z" />
      </g>
    </svg>
  );
}

/* ---------- 05 the lens wheel ---------- */

const CHOSEN = -38;
const LENSES = Array.from({ length: 10 }, (_, i) => i + 1);

/** A wheel of trial lenses around the portrait. The letter clears as the wheel reaches the right one. */
export function LensWheel({ power, label }: { power: string; label: string }) {
  return (
    <svg className="ey-wheel" viewBox="0 0 640 640" role="img" aria-label={label}>
      <circle className="disc" cx="310" cy="330" r="286" />
      <circle className="inner" cx="310" cy="330" r="176" />
      <g className="turn">
        {LENSES.map((i) => {
          const [x, y] = polar(310, 330, 231, CHOSEN + (i * 360) / 11).split(' ');
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <circle className="glass" r="43" />
              <path className="letter" d={E} transform="translate(-16 -16) scale(6.4)" style={vars({ '--d': Math.min(i, 11 - i) })} />
            </g>
          );
        })}
      </g>
      <g className="chosen" transform={`translate(${polar(310, 330, 231, CHOSEN)})`}>
        <circle className="glass" r="62" />
        <path className="letter" d={E} transform="translate(-24 -24) scale(9.6)" />
        <path className="glint" d="M-46 -18A49 49 0 0 1 -18 -46" />
      </g>
      <text x="546" y="122">
        {power}
      </text>
    </svg>
  );
}

/* ---------- 06 the iris ---------- */

// Uneven but fixed, so the server and the browser draw the same fibres.
const uneven = (i: number, step: number) => ((i * step) % 41) / 41;
const at = (r: number, deg: number) => polar(400, 400, r, deg);
const FIBRES = Array.from({ length: 180 }, (_, i) => i * 2);
// Where the inner and outer fibres meet: a soft wave, never a perfect ring.
const FRILL = `M${Array.from({ length: 180 }, (_, i) => at(270 + 2.5 * Math.sin((i * Math.PI) / 5) + 3 * Math.sin((i * Math.PI) / 15), i * 2)).join('L')}Z`;
const LID = 'M-10 262C120 120 256 66 400 66S680 120 810 262';
const LOWER_LID = 'C690 690 546 744 400 744S110 690 -10 560';

/** An iris seen from close by, its edge just under the lids. */
export function Iris() {
  return (
    <svg className="ey-iris" viewBox="0 0 800 800" aria-hidden focusable="false">
      <clipPath id="ey-between">
        <path d={`${LID}V560${LOWER_LID}Z`} />
      </clipPath>
      <g clipPath="url(#ey-between)">
        <circle className="base" cx="400" cy="400" r="378" />
        <path className="warm" d={FRILL} />
        <path className="fibres" d={FIBRES.map((a, i) => `M${at(286 + 14 * uneven(i, 23), a)}L${at(322 + 42 * uneven(i, 29), a + 1.6 * uneven(i, 13) - 0.8)}`).join('')} />
        <path className="fibres near" d={FIBRES.map((a, i) => `M${at(206, a)}L${at(230 + 30 * uneven(i, 31), a)}`).join('')} />
        <circle className="limbus" cx="400" cy="400" r="374" />
      </g>
      <circle className="pupil" cx="400" cy="400" r="212" />
      <path className="lid" pathLength={1} d={LID} />
      <path className="lid low" pathLength={1} d={`M810 560${LOWER_LID}`} />
    </svg>
  );
}
