import { vars } from '../kit/vars';
import { CHART_PATH, CHART_TEETH, FACE, UPPER_FACES } from './teeth';

/* ---------- 01 Molar ---------- */
const MOLAR =
  'M102 372C88 322 44 266 45 188C46 134 62 90 102 70C138 54 176 60 212 82C246 54 296 50 332 80C366 60 420 56 458 88C516 78 554 134 552 200C549 270 508 322 496 372C500 446 506 540 494 604C486 646 452 652 430 618C396 566 368 502 338 462C318 436 282 436 264 464C238 504 226 566 212 616C202 654 166 652 146 614C114 548 108 446 102 372Z';
const CROWN =
  'M102 372C88 322 44 266 45 188C46 134 62 90 102 70C138 54 176 60 212 82C246 54 296 50 332 80C366 60 420 56 458 88C516 78 554 134 552 200C549 270 508 322 496 372C436 412 362 418 299 402C236 418 162 412 102 372Z';
const CROWN_LINE = 'M102 372C88 322 44 266 45 188C46 134 62 90 102 70C138 54 176 60 212 82C246 54 296 50 332 80C366 60 420 56 458 88C516 78 554 134 552 200C549 270 508 322 496 372';

/** A lower molar seen from the cheek side: three cusps, two roots leaning back. */
export function Molar() {
  return (
    <svg className="dn-molar" viewBox="0 0 600 670" aria-hidden focusable="false">
      <path className="root" d={MOLAR} />
      <path className="canal" pathLength={1} d="M172 430C168 486 170 548 180 606" />
      <path className="canal" pathLength={1} d="M428 430C440 486 456 548 462 604" />
      <path className="enamel" d={CROWN} />
      <path className="line" pathLength={1} d={CROWN_LINE} />
      <circle className="dot" r="7" style={{ offsetPath: `path('${CROWN_LINE}')` }} />
    </svg>
  );
}

/* ---------- 02 Smile ---------- */
const LIP = { y: 240, bend: 200 };
const SMILE = 'M20 240Q320 440 620 240C596 372 452 452 320 452C188 452 44 372 20 240Z';
const SMILE_TOP = 'M20 240Q320 440 620 240';
const LOWER_LIP = 'M88 392C150 448 240 478 320 478C400 478 490 448 552 392';
const SMILE_SIZE = [[60, 84], [47, 74], [48, 79], [42, 66], [38, 56], [36, 44], [30, 32]] as const;

/** A point on the upper lip, `s` along the curve from its middle. */
const onLip = (s: number) => {
  let x = 0;
  for (let walked = 0; walked < s; walked++) x += 1 / Math.hypot(1, (LIP.bend * 4 * x) / 360000);
  return x;
};

const smileTeeth = SMILE_SIZE.flatMap(([w, h], i) => {
  const before = SMILE_SIZE.slice(0, i).reduce((sum, [x]) => sum + x, 0);
  return [1, -1].map((side) => {
    const dx = side * onLip(before + w / 2);
    const u = 0.5 + dx / 600;
    return {
      i, side, w, h,
      x: 320 + dx,
      y: LIP.y + 2 * LIP.bend * u * (1 - u) + 5,
      turn: (Math.atan((LIP.bend * 2 * (1 - 2 * u)) / 600) * 180) / Math.PI,
    };
  });
});

/** An open smile below the portrait, upper teeth only. */
export function Smile() {
  return (
    <svg className="dn-smile" viewBox="0 0 640 488" aria-hidden focusable="false">
      <clipPath id="dn-smile-clip">
        <path d={SMILE} />
      </clipPath>
      <path className="mouth" d={SMILE} />
      <g clipPath="url(#dn-smile-clip)">
        <path className="gum" d={SMILE_TOP} />
        {[...smileTeeth].reverse().map((t) => (
          <g key={`${t.i}${t.side}`} transform={`translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) rotate(${t.turn.toFixed(1)}) scale(${(t.w / 98).toFixed(3)} ${(t.h / 120).toFixed(3)})`}>
            <path className="tooth" d={FACE[UPPER_FACES[t.i]!]} transform="translate(-50 0)" style={vars({ '--i': t.i })} />
          </g>
        ))}
      </g>
      <path className="lip" pathLength={1} d={LOWER_LIP} />
      <circle className="dot" r="5" style={{ offsetPath: `path('${LOWER_LIP}')` }} />
    </svg>
  );
}

/* ---------- 03 Dental chart ---------- */
const at = (key: string) => `${CHART_TEETH.find((t) => t.key === key)!.at}%`;

/** All 32 teeth from above, numbered 1 to 8 from the midline as on a dentist's chart. */
export function ToothChart({ digits, label }: { digits: (n: number) => string; label: string }) {
  return (
    <svg className="dn-chart" viewBox="0 0 700 804" role="img" aria-label={label}>
      <path className="axis" pathLength={1} d="M350 4V24M350 780V800M2 402H44M656 402H698" />
      {CHART_TEETH.map((t) => (
        <g key={t.key} className="t" style={vars({ '--i': t.n })}>
          <g transform={t.place}>
            <path className="tooth" d={t.shape} />
            <path className="groove" d={t.groove} />
          </g>
          <text x={t.label[0]} y={t.label[1]} dy="0.35em" textAnchor="middle">
            {digits(t.n)}
          </text>
        </g>
      ))}
      <circle
        className="ring"
        r="39"
        style={{ offsetPath: `path('${CHART_PATH}')`, ...vars({ '--a': at('upper15'), '--b': at('lower15'), '--c': at('lower-15'), '--d': at('upper-15') }) }}
      />
    </svg>
  );
}

/* ---------- 04 Braces ---------- */
const ROW: Array<[number, number, number]> = [[91, 122, 0], [72, 109, 5], [81, 121, 0], [76, 104, 6], [71, 99, 8], [108, 94, 10], [100, 88, 12]];
/** How far each tooth stands out of line before the wire pulls it straight: [x, y, degrees]. */
const CROOKED = [[4, 5, 5], [-6, -9, -8], [3, -14, 7], [-3, 4, -5], [3, 6, 4], [0, -4, -3], [0, 3, 2], [-3, 2, -4], [7, -10, 9], [-4, -9, -6], [2, 6, 5], [-2, 3, -4], [0, -3, 2], [0, 2, -2]];
const EDGE = 186;
const WIRE = 128;

const rowTeeth = ROW.flatMap(([w, h, lift], i) => {
  const before = ROW.slice(0, i).reduce((sum, [x]) => sum + x, 0);
  return [1, -1].map((side, s) => ({ key: `${i}${side}`, face: FACE[UPPER_FACES[i]!], x: 600 + side * (before + w / 2), w, h, bottom: EDGE - lift, off: CROOKED[i + s * 7]! }));
});

/** Upper teeth with brackets. The wire is threaded once and the teeth come into line. */
export function Braces() {
  return (
    <svg className="dn-braces" viewBox="0 0 1200 200" aria-hidden focusable="false">
      <path className="gum" d="M-600 66Q600 -26 1800 66V116H-600Z" />
      {rowTeeth.map((t) => (
        <g key={t.key} className="t" style={vars({ '--x': `${t.off[0]}px`, '--y': `${t.off[1]}px`, '--r': `${t.off[2]}deg`, transformOrigin: `${t.x}px ${t.bottom - t.h}px` })}>
          <path className="tooth" d={t.face} transform={`translate(${t.x - t.w / 2} ${t.bottom - t.h}) scale(${(t.w / 100).toFixed(3)} ${(t.h / 119).toFixed(3)})`} />
          <rect className="bracket" x={t.x - 13} y={WIRE - 14} width="26" height="28" rx="5" />
          <path className="slot" d={`M${t.x - 13} ${WIRE}H${t.x + 13}M${t.x} ${WIRE - 14}V${WIRE + 14}`} />
        </g>
      ))}
      <path className="wire" pathLength={1} d={`M-600 ${WIRE}H1800`} />
      <circle className="dot" r="5" style={{ offsetPath: `path('M60 ${WIRE}H1140')` }} />
    </svg>
  );
}

/* ---------- a molar cut open: shared by the implant film and the services figure ---------- */
export const CUT = {
  tooth: 'M200 62C172 40 132 34 104 48C66 66 58 112 66 156C72 190 84 214 90 240C100 300 100 380 122 436C132 460 154 460 160 436C170 392 172 330 200 304C228 330 230 392 240 436C246 460 268 460 278 436C300 380 300 300 310 240C316 214 328 190 334 156C342 112 334 66 296 48C268 34 228 40 200 62Z',
  enamel: 'M89 236C84 214 72 190 66 156C58 112 66 66 104 48C132 34 172 40 200 62C228 40 268 34 296 48C334 66 342 112 334 156C328 190 316 214 311 236C304 196 308 154 292 124C272 98 230 102 200 116C170 102 128 98 108 124C92 154 96 196 89 236Z',
  pulp: 'M148 166C156 156 164 170 174 180C190 189 210 189 226 180C236 170 244 156 252 166C259 188 250 216 247 244C250 290 257 360 259 428C250 380 238 322 227 280C218 264 182 264 173 280C162 322 150 380 141 428C143 360 150 290 153 244C150 216 141 188 148 166Z',
};

const THREADS = Array.from({ length: 9 }, (_, i) => {
  const y = 424 + i * 21;
  const half = 47 - i * 2.3;
  return `M${280 - half} ${y + 5}L${280 + half} ${y - 5}`;
}).join('');

/** An X-ray film: an implant screw in the bone between two natural teeth. The portrait is the crown. */
export function ImplantFilm() {
  return (
    <svg className="dn-film" viewBox="0 0 560 690" aria-hidden focusable="false">
      <clipPath id="dn-film-clip">
        <rect width="560" height="690" rx="34" />
      </clipPath>
      <rect className="film" width="560" height="690" rx="34" />
      <g clipPath="url(#dn-film-clip)">
        <path className="gum" d="M0 306C60 306 90 330 126 336C176 344 206 372 280 372C354 372 384 344 434 336C470 330 500 306 560 306V690H0Z" />
        <path className="bone" d="M0 378C50 378 92 384 130 398C180 414 220 412 280 412C340 412 380 414 430 398C468 384 510 378 560 378V690H0Z" />
        {[-302, 362].map((x) => (
          <g key={x} transform={`translate(${x} 26) scale(1.25)`}>
            <path className="dentine" d={CUT.tooth} />
            <path className="enamel" d={CUT.enamel} />
            <path className="pulp" d={CUT.pulp} />
          </g>
        ))}
        <g className="screw">
          <path className="body" d="M238 408H322L303 608C301 628 292 636 280 636C268 636 259 628 257 608Z" />
          <path className="thread" d={THREADS} />
          <circle className="dot" r="5" style={{ offsetPath: "path('M280 420V618')" }} />
        </g>
        <path className="abutment" d="M250 342H310L322 398C322 406 318 408 312 408H248C242 408 238 406 238 398Z" />
      </g>
    </svg>
  );
}

/* ---------- 06 Mouth mirror ---------- */
const GLINT = 'M182 154A190 190 0 0 1 350 60';

/** A dentist's mirror holding the portrait, and the probe resting on a molar beside it. */
export function MouthMirror() {
  return (
    <svg className="dn-mirror" viewBox="0 0 640 735" aria-hidden focusable="false">
      <g className="tooth" transform="translate(409 516) scale(0.46)">
        <path className="root" d={CUT.tooth} />
        <path className="crown" d="M91 226C84 206 72 190 66 156C58 112 66 66 104 48C132 34 172 40 200 62C228 40 268 34 296 48C334 66 342 112 334 156C328 190 316 206 309 226C270 250 232 238 200 228C168 238 130 250 91 226Z" />
      </g>
      <g className="probe">
        <path className="shank" pathLength={1} d="M316 612C338 566 362 524 412 506C458 490 500 496 501 540" />
        <path className="grip" d="M316 612L272 704" />
        <path className="knurl" d="M300 632L314 639M295 643L309 650M290 654L304 661M285 665L299 672" />
      </g>
      <path className="shank" pathLength={1} d="M246 416C228 446 216 458 200 490" />
      <path className="grip" d="M200 490L104 684" />
      <path className="knurl" d="M178 512L200 523M171 526L193 537M164 540L186 551M157 554L179 565M150 568L172 579" />
      <circle className="rim" cx="350" cy="236" r="209" />
      <circle className="glass" cx="350" cy="236" r="198" />
      <path className="glint" pathLength={1} d={GLINT} />
    </svg>
  );
}
