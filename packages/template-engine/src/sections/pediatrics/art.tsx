type Digits = (n: number) => string;

const cm = (n: number) => 604 - n * 3.4;

/** A giraffe whose neck is a height chart, 0 at the floor. */
export function GiraffeChart({ digits, label }: { digits: Digits; label: string }) {
  return (
    <svg className="pd-giraffe" viewBox="0 0 600 620" role="img" aria-label={label}>
      <path className="coat" d="M58 150H142L150 604H50Z" />
      <path className="spots" d="M57 210C72 206 80 216 76 230C73 240 62 242 55 238ZM54 300C70 294 80 306 76 322C72 334 60 336 53 330ZM52 392C68 388 78 398 74 414C71 424 60 428 51 422ZM51 484C66 480 78 490 74 506C70 518 60 520 50 514ZM50 566C64 562 74 572 72 584C70 594 62 598 50 594Z" />
      <path className="ticks" d={Array.from({ length: 24 }, (_, i) => (i + 1) * 5).map((n) => `M${142 + (cm(n) - 150) * 0.0176} ${cm(n)}h${n % 20 ? -11 : -22}`).join('')} />
      {[40, 60, 80, 100, 120].map((n) => (
        <text key={n} x="122" y={cm(n)} dy="0.35em" textAnchor="end">
          {digits(n)}
        </text>
      ))}
      <g className="horns">
        <path d="M82 62L77 26M118 62L123 26" />
        <circle cx="77" cy="22" r="9" />
        <circle cx="123" cy="22" r="9" />
      </g>
      <path className="ear" d="M60 78C40 58 18 56 4 64C10 84 34 96 60 92Z" />
      <path className="ear right" d="M140 78C160 58 182 56 196 64C190 84 166 96 140 92Z" />
      <path className="coat head" d="M100 48C128 48 146 62 146 86C146 104 136 118 134 136C132 160 120 174 100 174C80 174 68 160 66 136C64 118 54 104 54 86C54 62 72 48 100 48Z" />
      <path className="muzzle" d="M100 122C120 122 134 132 134 148C134 164 120 176 100 176C80 176 66 164 66 148C66 132 80 122 100 122Z" />
      <g className="face">
        <circle cx="74" cy="92" r="5" />
        <circle cx="126" cy="92" r="5" />
        <circle cx="90" cy="140" r="2.6" />
        <circle cx="110" cy="140" r="2.6" />
        <path d="M86 156C93 163 107 163 114 156" />
      </g>
    </svg>
  );
}

/** A two-year-old standing at the chart, and the marker that comes to rest on their head. */
export function MeasuredChild() {
  return (
    <svg className="pd-child" viewBox="0 0 600 620" aria-hidden focusable="false">
      <path className="floor" d="M20 605H580" />
      <g className="skin">
        <path d="M217 520V584M251 520V584" strokeWidth="25" />
        <path d="M197 420L188 474M271 420L280 474" strokeWidth="20" />
        <path d="M234 378V396" strokeWidth="24" />
        <circle cx="234" cy="346" r="39" />
        <circle cx="194" cy="352" r="8" />
        <circle cx="274" cy="352" r="8" />
      </g>
      <path className="shirt" d="M214 392H254C274 392 284 402 286 418L290 442L268 447V474H200V447L178 442L182 418C184 402 194 392 214 392Z" />
      <path className="shorts" d="M200 470H268L270 530H239L234 508L229 530H198Z" />
      <path className="shoes" d="M202 584H230V604H192C190 594 194 588 202 584ZM238 584H266C274 588 278 594 276 604H238Z" />
      <path className="hair" d="M194 346C188 316 208 300 236 300C262 300 280 318 274 346C268 338 266 330 262 326C246 334 222 334 210 324C204 330 200 338 194 346Z" />
      <g className="face">
        <circle cx="220" cy="350" r="3.4" />
        <circle cx="248" cy="350" r="3.4" />
        <path d="M225 363C230 369 238 369 243 363" />
      </g>
      <g className="marker">
        <path d="M46 298H276" />
        <circle cx="46" cy="298" r="8" />
      </g>
    </svg>
  );
}

const STAR = 'M0 -40L11.8 -16.200L38 -12.400L19 6.200L23.5 32.400L0 20L-23.5 32.400L-19 6.200L-38 -12.400L-11.8 -16.200Z';

/** A cot mobile. The largest piece is a crescent moon that carries the portrait. */
export function CotMobile() {
  return (
    <svg className="pd-mobile" viewBox="0 0 600 620" aria-hidden focusable="false">
      <path className="thread" pathLength={1} d="M300 -60V62" />
      <path className="thread" pathLength={1} d="M300 66V240" />
      <circle className="moon" cx="272" cy="404" r="190" />
      <g className="hang" style={{ transformOrigin: '50px 100px' }}>
        <path className="thread" pathLength={1} d="M50 98V236" />
        <g className="bird" transform="translate(52 268)">
          <path d="M-46 -4C-34 -10 -30 -30 -8 -32C16 -34 24 -18 28 -8L50 -20C52 4 34 28 4 28C-18 28 -32 14 -34 0Z" />
          <path className="wing" d="M-8 -8C8 -10 22 -4 28 4C18 16 -4 16 -8 -8Z" />
          <circle className="eye" cx="-20" cy="-14" r="3.2" />
        </g>
      </g>
      <g className="hang" style={{ transformOrigin: '166px 72px', animationDelay: '-2s' }}>
        <path className="thread" pathLength={1} d="M166 72V136" />
        <path className="cloud" d="M128 186C108 186 104 160 124 156C124 134 154 124 168 142C184 130 208 142 204 160C222 164 220 186 202 186Z" />
      </g>
      <g className="hang" style={{ transformOrigin: '434px 72px', animationDelay: '-4s' }}>
        <path className="thread" pathLength={1} d="M434 72V128" />
        <path className="star" transform="translate(434 164)" d={STAR} />
      </g>
      <g className="hang" style={{ transformOrigin: '548px 98px', animationDelay: '-1s' }}>
        <path className="thread" pathLength={1} d="M548 98V240" />
        <g className="elephant" transform="translate(550 276)">
          <path className="trunk" d="M-38 -10C-46 4 -40 18 -44 26C-46 32 -52 32 -55 28" />
          <path d="M-22 -34C-6 -38 4 -36 12 -34C34 -34 46 -18 46 4V34H26V18H-2V34H-22V14C-36 12 -44 2 -44 -10C-44 -24 -36 -32 -22 -34Z" />
          <path className="trunk tail" d="M46 -4C52 0 52 8 50 14" />
          <path className="wing" d="M-14 -26C2 -30 14 -20 10 -4C6 10 -8 10 -14 2C-20 -6 -20 -20 -14 -26Z" />
          <circle className="eye" cx="-28" cy="-14" r="3.2" />
        </g>
      </g>
      <path className="bar" d="M46 98C140 52 460 52 554 98" />
      <circle className="bead" cx="300" cy="64" r="11" />
    </svg>
  );
}

/** Toy blocks stacked into a small castle. The portrait fills the open square. */
export function ToyBlocks({ letters }: { letters: [string, string, string] }) {
  return (
    <svg className="pd-blocks" viewBox="0 0 600 620" aria-hidden focusable="false">
      <g className="block" style={{ animationDelay: '0.1s' }}>
        <rect className="coral" x="48" y="480" width="126" height="126" rx="8" />
        <rect className="inset" x="61" y="493" width="100" height="100" rx="5" />
        <text x="111" y="545" dy="0.35em">{letters[0]}</text>
      </g>
      <g className="block" style={{ animationDelay: '0.2s' }}>
        <path className="blue" d="M185 480H415A8 8 0 0 1 423 488V598A8 8 0 0 1 415 606H364A64 64 0 0 0 236 606H185A8 8 0 0 1 177 598V488A8 8 0 0 1 185 480Z" />
      </g>
      <g className="block" style={{ animationDelay: '0.3s' }}>
        <rect className="yellow" x="426" y="480" width="126" height="126" rx="8" />
        <rect className="inset" x="439" y="493" width="100" height="100" rx="5" />
        <text x="489" y="545" dy="0.35em">{letters[1]}</text>
      </g>
      <g className="block" style={{ animationDelay: '0.7s' }}>
        <rect className="white" x="48" y="388" width="89" height="89" rx="8" />
        <rect className="inset" x="58" y="398" width="69" height="69" rx="4" />
        <text className="small" x="92.5" y="434" dy="0.35em">{letters[2]}</text>
      </g>
      <g className="block" style={{ animationDelay: '0.8s' }}>
        <rect className="blue" x="463" y="318" width="89" height="159" rx="8" />
        <path className="stripe" d="M463 371H552M463 424H552" />
      </g>
      <g className="block" style={{ animationDelay: '1s' }}>
        <path className="coral" d="M463 315C463 256 552 256 552 315Z" />
      </g>
      <g className="block" style={{ animationDelay: '1.1s' }}>
        <path className="blue" d="M150 157L292 61Q300 56 308 61L450 157Z" />
        <circle className="hole" cx="300" cy="117" r="17" />
      </g>
      <g className="ball">
        <circle className="yellow" cx="300" cy="579" r="27" />
        <path className="stripe" d="M276 567C290 578 310 578 324 567M276 591C290 580 310 580 324 591" />
      </g>
    </svg>
  );
}

// Weight for age from birth to five years, after the WHO child growth standards (3rd, 15th, 50th, 85th and 97th percentiles).
const AGES = [0, 0.25, 0.5, 0.75, 1, 2, 3, 4, 5];
const KILOS = [
  [2.5, 5.1, 6.4, 7.2, 7.8, 9.8, 11.4, 12.9, 14.3],
  [2.9, 5.6, 7.1, 7.9, 8.6, 10.8, 12.7, 14.4, 16],
  [3.3, 6.4, 7.9, 8.9, 9.6, 12.2, 14.3, 16.3, 18.3],
  [3.9, 7.2, 8.8, 9.9, 10.8, 13.7, 16.2, 18.6, 21],
  [4.3, 7.9, 9.7, 10.9, 11.8, 15.1, 18, 20.9, 23.8],
];
const ageX = (years: number) => 40 + years * 95;

/** A smooth line through the points of one percentile. */
function curve(kilos: number[]) {
  const p = kilos.map((kg, i) => [ageX(AGES[i]!), 540 - kg * 19] as const);
  const n = (v: number) => v.toFixed(1);
  const slope = p.map((_, i) => {
    const a = p[Math.max(0, i - 1)]!;
    const b = p[Math.min(p.length - 1, i + 1)]!;
    return (b[1] - a[1]) / (b[0] - a[0]);
  });
  return p.slice(1).reduce((d, [x, y], i) => {
    const [x0, y0] = p[i]!;
    const h = (x - x0) / 3;
    return `${d}C${n(x0 + h)} ${n(y0 + slope[i]! * h)} ${n(x - h)} ${n(y - slope[i + 1]! * h)} ${n(x)} ${n(y)}`;
  }, `M${n(p[0]![0])} ${n(p[0]![1])}`);
}
const CURVES = KILOS.map(curve);

/** The growth chart in a child's health record. Its curves end at the portrait. */
export function GrowthChart({ digits, birth, years, label }: { digits: Digits; birth: string; years: string; label: string }) {
  return (
    <svg className="pd-growth" viewBox="0 0 640 600" role="img" aria-label={label}>
      <path className="grid" d={[0, 1, 2, 3, 4, 5].map((a) => `M${ageX(a)} 540V${a < 3 ? 130 : 330}`).join('')} />
      <path className="axis" d="M40 540H620" />
      {CURVES.map((d, i) => (
        <path key={i} className={i === 2 ? 'curve middle' : 'curve'} pathLength={1} d={d} />
      ))}
      <g className="kids">
        <circle cx="135" cy="470" r="19" />
        <path d="M135 490C151 490 156 506 156 522H172C184 522 184 540 172 540H122C112 540 113 530 114 520C115 502 121 490 135 490Z" />
        <circle cx="325" cy="430" r="19" />
        <path d="M325 451C338 451 343 458 346 468L356 488C359 495 350 500 346 494L342 487L344 512H339V534Q339 540 333 540T327 534V514H323V534Q323 540 317 540T311 534V512H306L308 487L304 494C300 500 291 495 294 488L304 468C307 458 312 451 325 451Z" />
        <circle cx="515" cy="392" r="19" />
        <path d="M515 413C530 413 537 420 539 432L545 472C546 480 536 482 534 474L530 450V534Q530 540 523 540T517 534V486H513V534Q513 540 507 540T500 534V450L496 474C494 482 484 480 485 472L491 432C493 420 500 413 515 413Z" />
      </g>
      {[0, 1, 2, 3, 4, 5].map((a) => (
        <text key={a} x={ageX(a)} y="572" textAnchor="middle">
          {a ? digits(a) : birth}
        </text>
      ))}
      <text x="550" y="572">{years}</text>
      <circle className="dot" r="8" style={{ offsetPath: `path('${CURVES[2]}')` }} />
    </svg>
  );
}

/** A hot-air balloon around the portrait, with a teddy bear in the basket. */
export function Balloon() {
  return (
    <svg className="pd-balloon" viewBox="0 0 600 810" aria-hidden focusable="false">
      <path className="skin-a" d="M300 16C146 16 44 128 44 268C44 402 176 494 246 600H354C424 494 556 402 556 268C556 128 454 16 300 16Z" />
      <path className="skin-b" d="M300 16C196 16 112 128 112 268C112 402 214 494 264 600H282C246 494 190 402 190 268C190 128 246 16 300 16ZM300 16C404 16 488 128 488 268C488 402 386 494 336 600H318C354 494 410 402 410 268C410 128 354 16 300 16Z" />
      <path className="collar" d="M240 596H360L352 622H248Z" />
      <path className="ropes" d="M250 622L244 706M350 622L356 706M278 622L276 706M322 622L324 706" />
      <g className="bear">
        <circle cx="272" cy="652" r="13" />
        <circle cx="328" cy="652" r="13" />
        <path d="M300 640C322 640 336 656 336 676V712H264V676C264 656 278 640 300 640Z" />
        <ellipse className="pale" cx="300" cy="688" rx="14" ry="10.5" />
        <circle className="eye" cx="285" cy="673" r="2.8" />
        <circle className="eye" cx="315" cy="673" r="2.8" />
        <path className="nose" d="M295 684H305L300 690Z" />
      </g>
      <path className="basket" d="M232 706H368L356 784Q354 796 342 796H258Q246 796 244 784Z" />
      <path className="weave" d="M238 734H362M242 762H358M278 716L282 794M322 716L318 794" />
      <rect className="rim" x="226" y="698" width="148" height="16" rx="8" />
      <g className="bear">
        <circle cx="264" cy="702" r="10" />
        <circle cx="336" cy="702" r="10" />
      </g>
    </svg>
  );
}

/** One bare baby foot, toes up. */
export function Footprint() {
  return (
    <svg className="pd-foot" viewBox="0 0 64 92" aria-hidden focusable="false">
      <path d="M31 90C20 90 15 81 17 70C19 59 11 53 10 42C9 29 19 23 31 24C46 25 54 33 51 46C49 57 45 60 46 71C47 82 42 90 31 90Z" />
      <circle cx="16" cy="13" r="8.5" />
      <circle cx="31" cy="9" r="6" />
      <circle cx="42.5" cy="12.5" r="5.2" />
      <circle cx="51.5" cy="19" r="4.6" />
      <circle cx="58" cy="28" r="4" />
    </svg>
  );
}
