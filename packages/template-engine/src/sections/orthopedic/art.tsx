import { vars } from '../kit/vars';
import { bone, limb, type Point } from './shapes';
import { CORD, VERTEBRAE } from './spine';

/** The whole spine from the side. The vertebrae settle once from the bottom up; a signal glides down the cord. */
export function Spine() {
  return (
    <svg className="or-spine" viewBox="0 0 640 760" aria-hidden focusable="false">
      {VERTEBRAE.map((v, i) => (
        <g key={v.place} transform={v.place}>
          <g className="v" style={vars({ '--i': 23 - i })}>
            <path className="or-t2" d={v.arch} />
            <path className="body or-t3" d={v.body} />
            <path className="disc or-line" d={v.disc} />
          </g>
        </g>
      ))}
      <g className="v" style={vars({ '--i': 0 })}>
        <path className="or-t2" d="M146 640C128 642 114 652 110 668C104 688 92 700 88 716C98 712 116 696 126 676Z" />
        <path className="body or-t3" d="M142 632Q164 634 182 624C180 648 160 672 138 692C122 706 112 718 108 728C100 722 100 712 108 698C124 674 134 654 142 632Z" />
        <path className="body or-t3" d="M106 734C98 740 98 748 108 756C114 758 116 752 113 748C110 744 111 740 114 736Z" />
        <path className="or-line" stroke="var(--ds-bg)" strokeWidth={2} d="M136 653L163 657M125 675L143 683M113 695L125 702" />
      </g>
      <path className="or-line" stroke="var(--or-4)" strokeWidth={1.6} pathLength={1} d={CORD} />
      <circle className="signal or-dot" r="5" style={{ offsetPath: `path('${CORD}')` }} />
    </svg>
  );
}

/** A bent knee from the side. The shin, kneecap and tendon turn together around the end of the thigh bone. */
export function Knee() {
  return (
    <svg className="or-knee" viewBox="0 0 700 670" aria-hidden focusable="false">
      <path className="or-line" stroke="var(--or-3)" strokeWidth={2} pathLength={1} d="M528 644A504 504 0 0 0 700 614" />
      <path className="or-line" stroke="var(--or-4)" strokeWidth={1.6} d="M528 636V652M572 634L573 650M616 628L619 643M659 619L663 634M698 607L703 621" />
      <path className="or-line" stroke="var(--or-1)" strokeWidth={12} d="M170 62C300 58 420 52 500 42C566 36 600 60 610 100" />
      <g className="shin">
        <path className="or-t1" d={bone([468, 290], [486, 632], 14, 7, 12)} />
        <path className="or-line" stroke="var(--or-1)" strokeWidth={12} d="M617 152C614 200 604 250 590 298" />
        <path
          className="or-t2"
          d="M462 226C482 220 502 230 524 229C548 228 570 217 588 225C604 233 602 250 595 264C590 278 594 290 586 306C573 332 563 354 559 392L549 560C548 588 556 604 562 622C566 642 550 648 538 640C522 632 508 637 496 632C485 622 502 596 504 560L502 392C500 332 490 298 470 270C454 252 448 234 462 226Z"
        />
        <path className="or-t4" d="M481 200A76 76 0 0 0 572 202Q584 207 586 218C560 226 500 226 470 218Q472 206 481 200Z" />
        <path className="or-t3" d="M606 100C616 92 630 100 632 122C634 142 628 158 618 158C608 156 602 142 601 126C600 114 600 106 606 100Z" />
        <circle className="or-dot" cx="528" cy="644" r="8" />
      </g>
      <path
        className="or-t2"
        d="M90 48C80 20 40 16 24 46C12 76 32 106 62 103C78 101 90 102 96 110C102 120 96 130 100 142C106 158 130 158 148 148C166 138 180 122 208 119L360 117C408 117 440 126 460 146C472 160 468 178 480 190C498 212 542 211 568 185C594 158 600 112 580 82C564 58 530 54 502 56C452 60 410 71 360 71L206 73C164 73 134 72 112 64C100 60 94 56 90 48Z"
      />
      <path className="or-line" stroke="var(--or-4)" strokeWidth={3} pathLength={1} d="M486 194C504 210 542 208 565 183C590 157 596 114 577 85" />
    </svg>
  );
}

const HIP: Point = [330, 484];
const onArc = (degrees: number, r: number) => {
  const a = (degrees * Math.PI) / 180;
  return [HIP[0] + r * Math.cos(a), HIP[1] - r * Math.sin(a)].map((n) => n.toFixed(1)).join(' ');
};
const LEG =
  'M0 -35C40 -40 84 -36 128 -26C148 -30 160 -24 172 -21C212 -17 238 -13 258 -14C264 -32 266 -46 270 -60C275 -74 292 -72 292 -56L294 6C294 18 282 22 270 17C254 11 244 11 230 13C204 23 184 25 162 15C144 11 130 17 110 23C70 33 34 36 0 35A35 35 0 0 1 0 -35Z';

function Leg() {
  return (
    <>
      <path className="skin or-t2" d={LEG} />
      <path className="inner" d={bone([4, -2], [138, -5], 9, 5, 11)} />
      <path className="inner" d={bone([150, -4], [262, 1], 10, 4, 7)} />
      <path className="inner" d="M139 -21C146 -25 155 -23 156 -19C153 -15 142 -15 139 -21Z" />
      <path className="inner" d="M276 -56L284 -57L286 2C282 9 268 8 268 2C276 -6 275 -30 276 -56Z" />
    </>
  );
}

/** The straight leg raise: how far a leg lifts, read off a scale of degrees. */
export function LegRaise({ digits, label }: { digits: (n: number) => string; label: string }) {
  return (
    <svg className="or-raise" viewBox="0 0 720 560" role="img" aria-label={label}>
      <path className="or-line" stroke="var(--or-3)" strokeWidth={5} d="M14 524H706" />
      <path className="or-line" stroke="var(--or-3)" strokeWidth={2} pathLength={1} d={`M${onArc(0, 316)}A316 316 0 0 0 ${onArc(90, 316)}`} />
      <path className="or-line" stroke="var(--or-4)" strokeWidth={1.6} d={Array.from({ length: 19 }, (_, i) => `M${onArc(i * 5, i % 3 ? 322 : 316)}L${onArc(i * 5, 330)}`).join('')} />
      {[0, 30, 60, 90].map((n) => {
        const [x, y] = onArc(n, 354).split(' ');
        return (
          <text key={n} x={x} y={y} dx={n === 90 ? 14 : 0} dy="0.35em" textAnchor="middle">
            {digits(n)}°
          </text>
        );
      })}
      <g className="rest" transform={`translate(${HIP.join(' ')})`}>
        <Leg />
      </g>
      <path
        className="or-t2"
        d="M34 486C30 462 46 444 68 444C78 444 84 449 88 454C94 456 97 460 93 465C96 476 104 480 116 476C132 452 160 442 190 444C226 446 256 456 292 450C318 446 344 448 356 462C366 478 362 512 344 518C300 520 260 514 220 518C180 521 140 520 118 512C104 508 92 508 82 514C58 518 38 508 34 486Z"
      />
      <path className="or-t3" d={limb([150, 483, 13], [222, 496, 10], [296, 505, 7.5], [318, 506, 7])} />
      <g transform={`translate(${HIP.join(' ')})`}>
        <g className="lift">
          <Leg />
        </g>
      </g>
      <circle className="or-dot" cx={HIP[0]} cy={HIP[1] - 2} r="7" />
    </svg>
  );
}

/** The hip joint from the front. The portrait is the ball; the thigh bone turns around it in the socket. */
export function Hip() {
  return (
    <svg className="or-hip" viewBox="0 0 700 720" aria-hidden focusable="false">
      <linearGradient id="or-shaft" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="560" y2="715">
        <stop />
        <stop offset="1" stopOpacity={0} />
      </linearGradient>
      <g transform="translate(700 0) scale(-1 1)">
        <path
          className="or-t1"
          fillRule="evenodd"
          d="M297 143C280 126 276 100 268 66C258 16 226 -34 184 -76C250 -140 420 -160 520 -116C574 -92 596 -40 604 20C608 70 596 108 616 146C646 186 700 206 780 216H1400V326H780C730 334 708 372 718 428C728 500 694 578 622 588C560 594 520 550 508 500C500 470 506 446 516 428A180 180 0 0 0 297 143ZM622 334C594 352 584 398 592 446C600 500 640 520 664 486C686 452 690 390 672 354C660 332 640 324 622 334Z"
        />
        <g className="thigh">
          <path
            className="femur"
            d="M330 146C296 204 262 254 224 262C200 266 190 252 168 250C130 246 88 256 70 292C50 332 50 390 62 440C72 500 74 560 74 640V740H212V640C212 596 218 578 232 562C258 552 264 526 250 504C262 468 300 444 352 444L400 290Z"
          />
          <circle className="femur" cx="400" cy="290" r="162" />
        </g>
        <path className="or-line" stroke="var(--or-4)" strokeWidth={5} pathLength={1} d="M302 151A171 171 0 0 1 510 421" />
      </g>
    </svg>
  );
}

// A right hand laid flat, back of the hand up. Each finger: knuckle joints from the palm to the tip.
const FINGERS: Point[][] = [
  [[124, 356], [88, 314], [66, 266], [54, 232]],
  [[150, 336], [130, 222], [118, 142], [111, 94], [107, 62]],
  [[178, 332], [172, 210], [169, 122], [168, 70], [168, 35]],
  [[204, 336], [212, 226], [222, 146], [229, 96], [234, 62]],
  [[227, 346], [249, 248], [268, 188], [279, 154], [287, 124]],
];
// Half-widths of the bones along a finger: base, shaft, head.
const WIDTHS = [[11, 6, 10.5], [10, 5.4, 8], [8.6, 4.8, 7], [7.4, 3.4, 5]] as const;
const CARPALS = [
  'M122 366C130 360 142 364 143 372C142 382 132 386 124 382C118 376 117 370 122 366Z',
  'M148 348C156 344 164 348 164 356C164 366 158 370 151 368C145 362 144 353 148 348Z',
  'M171 344C180 340 189 344 189 354C191 368 188 382 179 384C170 382 168 370 169 360C168 353 168 348 171 344Z',
  'M196 348C208 344 224 350 224 358C220 368 206 384 198 384C192 378 193 356 196 348Z',
  'M136 388C146 378 160 374 164 380C166 390 156 404 144 408C134 410 130 398 136 388Z',
  'M168 392C176 386 190 388 193 396C194 406 186 412 176 411C167 409 163 400 168 392Z',
  'M202 390C210 382 222 378 226 386C228 396 218 406 208 406C200 404 198 396 202 390Z',
];

/** An X-ray of a hand and wrist, in soft flat tones on the film. */
export function HandFilm() {
  return (
    <svg className="or-hand" viewBox="0 0 360 480" aria-hidden focusable="false">
      <g className="flesh">
        {FINGERS.map((joints, i) => (
          <path key={i} d={`M${joints.map((p) => p.join(' ')).join('L')}`} />
        ))}
        <path d="M150 336L124 356L142 400L144 540H214L222 400L227 346L204 330L178 326Z" />
      </g>
      <path className="bone" d={bone([168, 560], [168, 424], 20, 19, 31)} />
      <path className="bone" d={bone([219, 560], [217, 420], 11, 10, 14)} />
      {CARPALS.map((d) => (
        <path key={d} className="bone" d={d} />
      ))}
      {FINGERS.flatMap((joints, i) =>
        joints.slice(1).map((to, k) => {
          const from = joints[k];
          const [base, shaft, head] = WIDTHS[i === 0 && k > 1 ? 3 : k];
          const gap = 4 / Math.hypot(to[0] - from[0], to[1] - from[1]);
          const start: Point = [from[0] + (to[0] - from[0]) * gap, from[1] + (to[1] - from[1]) * gap];
          return <path key={`${i}${k}`} className="bone" d={bone(start, to, base, shaft, head)} />;
        }),
      )}
      <path className="scan" d="M0 0H360" />
    </svg>
  );
}

type Joint = readonly [x: number, y: number, r: number];
interface Walker { head: Point; trunk: Joint[]; far: Joint[][]; near: Joint[][]; aid?: string; cast?: Joint[] }

// Hip at x = 0, soles at y = 200, all facing right.
const WALKERS: Walker[] = [
  {
    head: [13, 25],
    trunk: [[9, 42, 6], [6, 60, 14], [0, 86, 11.5], [-1, 108, 12.5]],
    far: [[[8, 60, 7], [10, 86, 5.5], [28, 108, 4.5]], [[0, 112, 11], [10, 150, 8]], [[30, 118, 1.3], [54, 198, 1.3]]],
    cast: [[9, 150, 10], [-23, 172, 8.5], [-19, 184, 6.5]],
    near: [[[0, 112, 11.5], [2, 152, 8], [-4, 192, 5]], [[-4, 194, 5.5], [13, 196, 3.6]], [[4, 60, 7.5], [-10, 85, 6], [13, 110, 5]]],
    aid: 'M-7 71L9 66M1 69L40 199M9 114L21 110',
  },
  {
    head: [8, 24],
    trunk: [[5, 41, 6], [3, 59, 14], [0, 86, 11.5], [0, 108, 12.5]],
    far: [[[4, 59, 7], [16, 84, 5.5], [32, 104, 4.5]], [[0, 112, 11], [13, 151, 8], [17, 191, 5]], [[17, 194, 5.5], [33, 196, 3.6]]],
    near: [[[0, 112, 11.5], [-1, 152, 8], [-19, 187, 5]], [[-20, 190, 5.5], [-6, 197, 3.6]], [[1, 59, 7.5], [-10, 85, 6], [-6, 111, 5]]],
    aid: 'M26 101C32 97 40 99 39 106L43 199',
  },
  {
    head: [10, 23],
    trunk: [[7, 40, 6], [5, 58, 14], [1, 85, 11.5], [0, 107, 12.5]],
    far: [[[6, 58, 7], [21, 81, 5.5], [38, 100, 4.5]], [[0, 111, 11], [-2, 151, 8], [-34, 180, 5]], [[-37, 182, 5.5], [-27, 196, 3.6]]],
    near: [[[0, 111, 11.5], [20, 148, 8], [36, 187, 5]], [[36, 191, 5.5], [52, 190, 3.6]], [[2, 58, 7.5], [-14, 82, 6], [-19, 109, 5]]],
  },
  {
    head: [30, 22],
    trunk: [[24, 38, 6], [19, 55, 14], [8, 82, 11.5], [2, 102, 12.5]],
    far: [[[20, 56, 7], [38, 79, 5.5], [58, 62, 4.5]], [[2, 106, 11], [-12, 145, 8], [-47, 166, 5]], [[-50, 168, 5.5], [-49, 184, 3.6]]],
    near: [[[2, 106, 11.5], [38, 122, 8], [36, 163, 5]], [[36, 167, 5.5], [52, 167, 3.6]], [[16, 55, 7.5], [-10, 70, 6], [1, 95, 5]]],
  },
];

/** From crutches to a run: four steps of recovery along the ground the portrait stands on. */
export function Recovery() {
  return (
    <svg className="or-walk" viewBox="0 0 740 214" aria-hidden focusable="false">
      {WALKERS.map(({ head, trunk, far, near, aid, cast }, i) => (
        <g key={i} transform={`translate(${60 + i * 196} 0)`}>
          <g className="step" style={vars({ '--i': i })}>
            {far.map((joints, k) => <path key={k} className="far" d={limb(...joints)} />)}
            {cast ? <path className="cast" d={limb(...cast)} /> : null}
            <path className="near" d={limb(...trunk)} />
            <ellipse className="near" cx={head[0]} cy={head[1]} rx="11.5" ry="13.5" transform={`rotate(12 ${head.join(' ')})`} />
            {near.map((joints, k) => <path key={k} className={k === 2 ? 'arm' : 'near'} d={limb(...joints)} />)}
            {aid ? <path className="aid" d={aid} /> : null}
          </g>
        </g>
      ))}
    </svg>
  );
}
