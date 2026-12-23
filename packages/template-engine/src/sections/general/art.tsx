import type { ReactNode } from 'react';
import { vars } from '../kit/vars';
import { Person, type Member } from './people';

/** The doctor's house at dusk: the portrait stands in its door, one lamp is lit. */
export function House() {
  return (
    <svg className="gp-house" fill="none" viewBox="0 -60 640 660" aria-hidden focusable="false">
      <defs>
        <radialGradient id="gp-lamp">
          <stop offset="0" stopColor="#ffd48a" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffd48a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path fill="#22334c" d="M8 562C-6 520 18 488 48 490C54 452 108 448 118 486C146 490 158 530 146 562ZM500 562C492 524 512 496 540 498C552 470 598 474 602 504C630 508 642 538 632 562Z" />
      <path fill="#243550" d="M462 26H502V150H462Z" />
      <path fill="#2b3e5c" d="M84 186L320 2L556 186V562H84Z" />
      <path className="roof" stroke="#5b7197" strokeWidth={16} pathLength={1} d="M50 212L320 0L590 212" />
      <path fill="#f3c37a" d="M308 46H332V66H352V90H332V110H308V90H288V66H308Z" />
      <path fill="#f0c88c" d="M104 364H156V466H104ZM484 364H536V466H484Z" />
      <path stroke="#2b3e5c" strokeWidth={4} d="M130 364V466M104 415H156M510 364V466M484 415H536" />
      <path stroke="#5b7197" strokeWidth={7} d="M100 470H160M480 470H540" />
      <path fill="#5b7197" d="M176 562V284A144 144 0 0 1 464 284V562Z" />
      <circle className="glow" fill="url(#gp-lamp)" cx="510" cy="286" r="84" />
      <path stroke="#8fa2c2" strokeWidth={4} d="M510 238V254M496 256H524" />
      <path fill="#ffdf9f" d="M498 260H522L518 298H502Z" />
      <path fill="#40557a" d="M168 562H472V576H168ZM144 576H496V592H144Z" />
      <path stroke="#40557a" strokeWidth={2} d="M0 592H640" />
    </svg>
  );
}

const ROW: Array<[Member, number]> = [
  ['grandmother', 176], ['mother', 432], ['grandfather', 78], ['father', 536], ['girl', 268], ['boy', 346],
];

/** Three generations standing in front of their doctor, as in a family photograph. */
export function Family() {
  return (
    <svg className="gp-family" viewBox="0 0 620 620" aria-hidden focusable="false">
      <path className="ground" d="M0 596H620" />
      {ROW.map(([who, x], i) => (
        <g key={who} className="arrive" style={vars({ '--i': i })}>
          <Person who={who} x={x} y={596} />
        </g>
      ))}
    </svg>
  );
}

/** Tools standing in the bag, and the far side of its mouth. Drawn behind the portrait. */
export function BagTools() {
  return (
    <svg className="gp-bag" fill="none" viewBox="0 0 600 640" aria-hidden focusable="false">
      <g className="tools">
        {/* otoscope */}
        <g transform="translate(92 400) rotate(-12)">
          <path className="tint-3" d="M-15 -150H15V20H-15Z" />
          <path className="tint-2" d="M-15 -150H15V-132H-15Z" />
          <path className="tint-3" d="M-20 -204C-20 -222 20 -222 20 -204L15 -150H-15Z" />
          <path className="tint-2" d="M-18 -210L-58 -198V-190L-18 -176Z" />
          <path className="fine" d="M-7 -118V-60M7 -118V-60M0 -118V-60" />
        </g>
        {/* tongue depressors */}
        <path fill="#e6d3ae" stroke="#d3bb8d" strokeWidth={1.5} d="M146 430V268A12 12 0 0 1 170 268V430Z" transform="translate(-16 14) rotate(-9 158 430)" />
        <path fill="#e6d3ae" stroke="#d3bb8d" strokeWidth={1.5} d="M146 430V268A12 12 0 0 1 170 268V430Z" transform="translate(12 34) rotate(-3 158 430)" />
        {/* thermometer */}
        <g transform="translate(450 430) rotate(13)">
          <path className="glass" d="M-10 -170A10 10 0 0 1 10 -170V0H-10Z" />
          <path className="mercury" pathLength={1} d="M0 0V-128" />
          <path className="fine" d="M10 -150H3M10 -130H3M10 -110H3M10 -90H3" />
        </g>
        {/* reflex hammer */}
        <g transform="translate(508 420) rotate(16)">
          <g className="hammer">
            <path className="tint-3" d="M-5 -196H5V0H-5Z" />
            <path className="tint-2" d="M-40 -230L34 -224C40 -222 40 -192 34 -190L-40 -196C-46 -202 -46 -224 -40 -230Z" />
          </g>
        </g>
      </g>
      <path className="lining" d="M70 400L118 356H482L530 400L500 440H100Z" />
    </svg>
  );
}

/** The near side of the bag, in front of the portrait. */
export function BagFront() {
  return (
    <svg className="gp-bag front" fill="none" viewBox="0 0 600 640" aria-hidden focusable="false">
      <path className="leather" d="M70 400H530C548 400 556 412 558 428L574 586C577 610 564 624 542 624H58C36 624 23 610 26 586L42 428C44 412 52 400 70 400Z" />
      <path className="panel" d="M31 540C120 566 480 566 569 540L574 586C577 610 564 624 542 624H58C36 624 23 610 26 586Z" />
      <path className="jaw" d="M64 404H536" />
      <path className="handle" pathLength={1} d="M212 416V438C212 486 388 486 388 438V416" />
      <path fill="#e9d9a8" d="M200 402H224V424H200ZM376 402H400V424H376Z" />
      <circle fill="#fff" cx="300" cy="540" r="42" />
      <path className="plus" d="M291 515H309V531H325V549H309V565H291V549H275V531H291Z" />
    </svg>
  );
}

const LEAF = 'M0 0C4 -14 18 -20 32 -16C28 -2 14 6 0 0Z';
const KIN: Array<[Member, number, number, number]> = [
  // who, disc x, disc y, how far the middle of the face is above the feet
  ['grandfather', 168, 104, 238], ['grandmother', 592, 104, 202],
  ['father', 92, 268, 254], ['mother', 668, 268, 226],
  ['boy', 190, 418, 158], ['girl', 570, 418, 130],
];

/** A family tree with the doctor at its heart and three generations on its branches. */
export function FamilyTree() {
  return (
    <svg className="gp-tree" fill="none" viewBox="0 0 760 600" aria-hidden focusable="false">
      <defs>
        <clipPath id="gp-disc"><circle r="54" /></clipPath>
      </defs>
      <g className="crown">
        <circle cx="380" cy="200" r="206" />
        <circle cx="196" cy="140" r="138" />
        <circle cx="564" cy="140" r="138" />
        <circle cx="116" cy="284" r="116" />
        <circle cx="644" cy="284" r="116" />
        <circle cx="226" cy="392" r="112" />
        <circle cx="534" cy="392" r="112" />
        <circle cx="380" cy="392" r="96" />
      </g>
      <path className="ground" d="M210 592H550" />
      <path className="trunk" d="M362 300C364 430 366 520 330 592H430C394 520 396 430 398 300Z" />
      <g className="limbs">
        <path pathLength={1} d="M376 508C330 506 270 480 190 418" />
        <path pathLength={1} d="M384 508C430 506 490 480 570 418" />
        <path pathLength={1} d="M376 440C300 420 250 316 92 268" />
        <path pathLength={1} d="M384 440C460 420 510 316 668 268" />
        <path pathLength={1} d="M380 300C300 220 260 120 168 104" />
        <path pathLength={1} d="M380 300C460 220 500 120 592 104" />
      </g>
      <g className="leaves">
        <path d={LEAF} transform="translate(292 490) rotate(60)" />
        <path d={LEAF} transform="translate(468 490) rotate(90)" />
        <path d={LEAF} transform="translate(196 302) rotate(200)" />
        <path d={LEAF} transform="translate(564 302) rotate(-20)" />
        <path d={LEAF} transform="translate(238 132) rotate(-60)" />
        <path d={LEAF} transform="translate(522 132) rotate(-90)" />
      </g>
      {KIN.map(([who, x, y, head], i) => (
        <g key={who} transform={`translate(${x} ${y})`}>
          <g className="kin" style={vars({ '--i': i })}>
            <circle className="disc" r="54" />
            <g clipPath="url(#gp-disc)">
              <Person who={who} x={0} y={head} />
            </g>
          </g>
        </g>
      ))}
      <g transform="translate(396 474)">
        <path className="sway" d={LEAF} />
      </g>
    </svg>
  );
}

const CHECKS: Array<{ en: string; bn: string; art: ReactNode }> = [
  { en: 'Blood pressure', bn: 'রক্তচাপ', art: <><path d="M5 9h11v9H5zM16 14c4 0 3 5 0 6H9a3 3 0 0 0-3 3" /><path d="M8 12h5" /><circle cx="22" cy="7" r="4" /><path className="needle" d="M22 7l1.7-1.7" /></> },
  { en: 'Blood sugar', bn: 'ব্লাড সুগার', art: <><path d="M14 4c5 6 8 9.5 8 14a8 8 0 0 1-16 0c0-4.5 3-8 8-14Z" /><path d="M10 18a4 4 0 0 0 4 4" /></> },
  { en: 'Weight', bn: 'ওজন', art: <><path d="M7 5h14a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z" /><path d="M9 12a5.5 5.5 0 0 1 10 0ZM14 12l2-3" /></> },
  { en: 'Vaccines', bn: 'টিকা', art: <path d="M19 4l5 5M21.5 6.5L18 10M12 8l8 8M14 10l-8 8v4h4l8-8M6 22l-3 3M11 13l2 2" /> },
];

/** A check-up card with the portrait as its photograph. The ticks are written in once. */
export function CheckupCard({ bn, photo, next }: { bn: boolean; photo: ReactNode; next: ReactNode }) {
  return (
    <div className="gp-card">
      <span className="gp-clip" aria-hidden />
      <p className="gp-card-title">{bn ? 'পারিবারিক স্বাস্থ্য কার্ড' : 'Family health card'}</p>
      {photo}
      <ul>
        {CHECKS.map(({ en, bn: label, art }, i) => (
          <li key={en} style={vars({ '--i': i })}>
            <svg className="what" viewBox="0 0 28 28" aria-hidden focusable="false">{art}</svg>
            <span>{bn ? label : en}</span>
            <svg className="tick" viewBox="0 0 28 28" aria-hidden focusable="false">
              <rect x="3" y="5" width="20" height="20" rx="5" />
              <path pathLength={1} d="M7.5 15.5L12 20L24 5.5" />
            </svg>
          </li>
        ))}
      </ul>
      <div className="gp-card-foot">{next}</div>
    </div>
  );
}

const WALK = 'M58 300C61 380 62 460 68 535Q71 577 112 579C210 584 300 574 400 556';
const HOMES: Array<[number, number, number]> = [
  // x, ground y, size
  [126, 338, 1.1], [150, 70, 0.8], [168, 520, 0.9], [610, 60, 0.8], [746, 250, 1], [610, 486, 0.9],
  [240, 690, 0.9], [520, 680, 1], [760, 650, 0.85], [-40, 700, 0.9], [830, 60, 0.9], [-60, 60, 0.8],
];

/** The neighbourhood from above, a pin for the portrait, and the short walk from home. */
export function Neighbourhood() {
  return (
    <svg className="gp-town" fill="none" viewBox="0 0 700 700" aria-hidden focusable="false">
      <defs>
        <linearGradient id="gp-edge" x1="0" x2="1">
          <stop offset="0.11" stopColor="#000" />
          <stop offset="0.17" stopColor="#fff" />
        </linearGradient>
        <mask id="gp-fade" maskUnits="userSpaceOnUse" x="-320" y="-300" width="1700" height="1500">
          <rect x="-320" y="-300" width="1700" height="1500" fill="url(#gp-edge)" />
        </mask>
      </defs>
      <g className="land">
        <rect className="earth" x="-320" y="-300" width="1700" height="1500" />
        <path fill="#cfe3c8" d="M700 300C780 290 860 300 900 340V470C840 480 760 480 700 474ZM110 616C190 622 200 720 130 740C100 730 100 640 110 616Z" />
        <path fill="#cbe2ee" d="M-320 860C-100 800 100 880 330 850S800 790 1380 860V1200H-320Z" />
        <g className="roads">
          <path d="M70 -300C90 0 50 200 58 300C61 380 62 460 68 535C76 640 60 720 70 900" />
          <path d="M-320 600C-150 560 -40 570 112 579C210 584 300 574 400 556C600 520 800 510 1380 560" />
          <path d="M-320 130C-50 160 200 90 400 110S800 90 1380 150" />
          <path d="M672 -300C650 0 690 300 668 520C660 640 680 740 670 860" />
          <path className="lane" d="M400 556C410 640 396 740 404 860M950 -300C930 0 970 300 950 900M668 300H1380M-320 760C0 740 300 770 670 750S1100 730 1380 750M400 110V-300" />
        </g>
        {HOMES.map(([x, y, s], i) => (
          <g key={i} className={i ? 'home' : 'home mine'} transform={`translate(${x} ${y}) scale(${s})`}>
            <path className="body" d="M-26 0V-34H26V0Z" />
            <path className="top" d="M-34 -32L0 -60L34 -32Z" />
            <path className="door" d="M-7 0V-18H7V0Z" />
          </g>
        ))}
      </g>
      <path className="walk-bed" d={WALK} />
      <path className="walk" pathLength={1} d={WALK} />
      <circle className="walker" r="10" style={{ offsetPath: `path('${WALK}')` }} />
      <ellipse className="shade" cx="400" cy="556" rx="34" ry="9" />
      <path className="pin" d="M400 554C376 490 212 412 212 252A188 188 0 0 1 588 252C588 412 424 490 400 554Z" />
      <path fill="#fff" d="M393 432H407V446H421V460H407V474H393V460H379V446H393Z" />
    </svg>
  );
}

/** One household beside the services. Whoever the service is for stays lit; the rest step back. */
export function Household() {
  return (
    <svg className="gp-household" fill="none" viewBox="0 0 440 460" aria-hidden focusable="false">
      <path className="walls" d="M34 176V430H406V176L220 36Z" />
      <path className="roof" d="M18 190L220 34L422 190" />
      <path className="ground" d="M4 430H436" />
      <path className="cross" d="M213 84H227V97H240V111H227V124H213V111H200V97H213Z" />
      <Person who="grandfather" x={92} y={430} scale={0.82} />
      <Person who="girl" x={182} y={430} scale={0.82} />
      <Person who="mother" x={262} y={430} scale={0.82} />
      <Person who="father" x={350} y={430} scale={0.82} />
      <g className="mark chronic">
        <path className="solid" d="M41 282L63 285L61 308L40 305Z" />
        <path d="M46 307C38 338 56 350 63 365" />
        <circle className="dial" cx="66" cy="376" r="12" />
        <path d="M66 376L72 370" />
      </g>
      <g className="mark fever">
        <path className="cloth-cool" d="M166 311C174 305 190 305 198 311V319C190 314 174 314 166 319Z" />
        <path className="glass" d="M205 280A6 6 0 0 1 217 280V316A10 10 0 1 1 205 316Z" />
        <path d="M211 322V292" />
      </g>
      <g className="mark child">
        <path d="M146 286V430M146 290H158M146 314H154M146 338H158M146 362H154M146 386H158M146 410H154" />
      </g>
      <g className="mark vaccine">
        <path className="plaster" d="M282 296L294 290L299 300L287 306Z" />
        <path d="M322 262L306 278M312 264L320 272M318 254L330 266M306 278L298 286" />
      </g>
      <g className="mark injury">
        <path className="plaster" d="M383 312L402 314L400 326L382 324Z" />
      </g>
    </svg>
  );
}
