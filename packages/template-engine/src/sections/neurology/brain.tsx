import type { ReactNode } from 'react';
import { folds, type Point } from './draw';

/*
 * The brain seen from its left side, forehead to the left. Neighbouring lobes share their borders:
 * the central sulcus (top to M), the Sylvian fissure (S to M to E) and the line in front of the occipital lobe.
 */
const FRONTAL: Point[] = [[204, 336], [142, 334], [82, 300], [46, 240], [54, 168], [98, 106], [164, 62], [242, 36], [322, 30]];
const PARIETAL: Point[] = [[322, 30], [398, 38], [468, 66], [524, 112]];
const OCCIPITAL: Point[] = [[524, 112], [564, 172], [580, 238], [560, 298], [510, 336]];
const TEMPORAL: Point[] = [[510, 336], [448, 362], [378, 388], [304, 402], [234, 392], [204, 336]];

const CENTRAL_DOWN = 'C300 74 338 108 312 150C290 186 306 224 288 276';
const CENTRAL_UP = 'C306 224 290 186 312 150C338 108 300 74 322 30';

const LOBES = {
  frontal: `M204 336${folds(FRONTAL)}${CENTRAL_DOWN}C256 288 226 306 204 336Z`,
  parietal: `M322 30${folds(PARIETAL)}C500 152 508 206 486 254C466 240 448 236 428 236C378 238 336 262 288 276${CENTRAL_UP}Z`,
  occipital: `M524 112${folds(OCCIPITAL)}C504 306 500 280 486 254C508 206 500 152 524 112Z`,
  temporal: `M510 336${folds(TEMPORAL)}C226 306 256 288 288 276C336 262 378 238 428 236C448 236 466 240 486 254C500 280 504 306 510 336Z`,
};

const SULCI = [
  // frontal
  'M250 72C236 104 266 130 250 164C238 190 250 214 240 240',
  'M196 84C182 116 206 142 190 172',
  'M96 138C122 150 118 176 142 188C162 198 176 206 178 228',
  'M80 226C108 222 124 242 120 266',
  'M160 304C158 284 172 270 192 266',
  // parietal
  'M366 62C352 96 382 122 364 158C352 184 362 204 354 222',
  'M400 126C424 116 436 134 460 126',
  'M404 198C420 176 440 186 452 168',
  // occipital
  'M534 178C520 192 540 214 522 234',
  'M546 270C530 268 524 284 526 298',
  // temporal
  'M250 340C290 344 312 306 356 306C392 306 410 284 448 288',
  'M316 372C346 372 362 342 398 344C420 344 436 326 462 324',
];

const CEREBELLUM = 'M404 384C420 352 478 338 520 348C560 360 566 398 536 426C500 456 436 452 414 424C404 412 400 398 404 384Z';
const LEAVES = ['M424 398C462 378 506 372 550 384', 'M420 416C462 400 506 396 546 408', 'M438 436C466 424 494 420 522 428'];
const STEM = 'M318 372C316 412 330 428 348 446C364 464 366 492 366 524H410C408 484 414 458 418 430C422 404 412 380 400 366Z';

/** Flat, softly tinted lobes with their folds left open in the page's own colour. `children` lie on top. */
export function Brain({ className = '', children }: { className?: string; children?: ReactNode }) {
  return (
    <svg className={`nr-brain ${className}`} viewBox="0 0 620 530" aria-hidden focusable="false">
      <path className="stem" d={STEM} />
      <path className="cerebellum" d={CEREBELLUM} />
      <path className="leaves" d={LEAVES.join('')} />
      {Object.entries(LOBES).map(([lobe, d]) => (
        <g key={lobe} className={`lobe ${lobe}`}>
          <path d={d} />
          <path className="lit" d={d} />
        </g>
      ))}
      <path className="sulci" d={SULCI.join('')} />
      {children}
    </svg>
  );
}
