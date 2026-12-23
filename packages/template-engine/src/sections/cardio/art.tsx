import { vars } from '../kit/vars';
import { tracePath, type Beat } from './ecg';


/** An ECG trace that stretches to its box. */
export function Trace({ beats = 6, beat }: { beats?: number; beat?: Beat }) {
  return (
    <span className="cx-trace" aria-hidden>
      <svg viewBox={`0 0 ${beats * 100} 100`} preserveAspectRatio="none" focusable="false">
        <path d={tracePath(beats, 100, 68, 58, beat)} vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

const HEART = 'M300 500C180 420 90 330 90 215C90 130 150 80 215 80C255 80 285 100 300 128C315 100 345 80 385 80C450 80 510 130 510 215C510 330 420 420 300 500Z';

/** Heart outlines spreading from the portrait, like the echo of a sound. */
export function HeartEcho() {
  return (
    <svg className="cx-echo" viewBox="0 0 600 560" aria-hidden focusable="false">
      {[1.13, 1.28, 1.45].map((scale, i) => (
        <path key={scale} pathLength={1} d={HEART} style={vars({ '--i': i, '--s': scale })} />
      ))}
      <path className="wave" d={HEART} />
    </svg>
  );
}

const RIGHT_CORONARY = 'M330 168C424 178 492 252 487 346C481 446 420 534 352 588';

/** A flat heart that holds the portrait, with the coronary arteries drawn around it. */
export function CoronaryHeart() {
  return (
    <svg className="cx-crown" viewBox="0 0 600 640" aria-hidden focusable="false">
      <g className="great">
        <path d="M168 230V34" strokeWidth="46" />
        <path d="M262 220V128C262 26 398 26 398 128V190" strokeWidth="58" />
        <path d="M290 70L280 14M330 60V6M370 70L384 16" strokeWidth="17" />
      </g>
      <path className="muscle" d="M300 146C206 104 92 152 76 282C62 424 208 566 352 618C462 566 540 442 530 300C520 186 408 108 300 146Z" />
      <g className="arteries">
        <path pathLength={1} d="M272 170C176 184 114 268 122 364C132 448 210 526 300 568" />
        <path pathLength={1} d={RIGHT_CORONARY} />
        <path className="twig" pathLength={1} d="M123 330C100 350 92 372 98 404" />
        <path className="twig" pathLength={1} d="M158 460C160 494 180 520 212 540" />
        <path className="twig" pathLength={1} d="M486 330C508 350 514 376 506 408" />
        <path className="twig" pathLength={1} d="M448 480C452 506 440 534 416 560" />
      </g>
      <circle className="contrast" r="7" style={{ offsetPath: `path('${RIGHT_CORONARY}')` }} />
    </svg>
  );
}

// 0 to 300 mmHg over 270 degrees, as on an aneroid gauge.
const onDial = (mmHg: number, r: number) => {
  const a = ((mmHg * 0.9 - 225) * Math.PI) / 180;
  return `${(300 + r * Math.cos(a)).toFixed(1)} ${(300 + r * Math.sin(a)).toFixed(1)}`;
};
const TICKS = Array.from({ length: 31 }, (_, i) => i * 10);

/** A blood pressure gauge around the portrait. The marker rises once and settles at 120. */
export function PressureGauge({ digits, label }: { digits: (n: number) => string; label: string }) {
  return (
    <svg className="cx-gauge" viewBox="0 0 600 680" role="img" aria-label={label}>
      <path className="hose" pathLength={1} d="M300 562C300 640 214 652 158 630C128 618 108 612 84 616" />
      <path className="bulb" d="M88 596C52 584 14 594 8 618C2 644 42 660 82 640C94 632 96 606 88 596Z" />
      <circle className="rim" cx="300" cy="300" r="264" />
      <path className="ticks" d={TICKS.filter((n) => n % 20).map((n) => `M${onDial(n, 238)}L${onDial(n, 246)}`).join('')} />
      <path className="ticks major" d={TICKS.filter((n) => n % 20 === 0).map((n) => `M${onDial(n, 232)}L${onDial(n, 246)}`).join('')} />
      <path className="healthy" pathLength={1} d={`M${onDial(80, 239)}A239 239 0 0 1 ${onDial(120, 239)}`} />
      {TICKS.filter((n) => n % 40 === 0).map((n) => {
        const [x, y] = onDial(n, 210).split(' ');
        return (
          <text key={n} x={x} y={y} dy="0.35em" textAnchor="middle" data-key={n === 80 || n === 120 || undefined}>
            {digits(n)}
          </text>
        );
      })}
      <g className="marker">
        <path d="M300 34V74" />
        <circle className="ping" cx="300" cy="54" r="8" />
        <circle cx="300" cy="54" r="8" />
      </g>
    </svg>
  );
}

const TUBE =
  'M152 356C196 560 390 640 500 560C716 424 790 268 706 126C652 40 540 48 500 130C460 48 348 40 294 126C210 268 284 424 500 560C620 646 800 640 846 520';

export function Stethoscope() {
  return (
    <svg className="cx-steth" viewBox="20 40 960 620" aria-hidden focusable="false">
      <g className="metal">
        <path d="M152 362C146 320 96 300 84 236C76 190 84 150 100 118" />
        <path d="M152 362C160 320 208 300 220 236C226 190 218 150 204 118" />
        <path className="shine" d="M152 362C146 320 96 300 84 236C76 190 84 150 100 118M152 362C160 320 208 300 220 236C226 190 218 150 204 118" />
      </g>
      <path className="tip" d="M100 118L108 98M204 118L196 98" />
      <path className="tube-shadow" pathLength={1} d={TUBE} />
      <path className="tube" pathLength={1} d={TUBE} />
      <path className="tube-shine" pathLength={1} d={TUBE} />
      <path className="yoke" d="M152 344V384" />
      <g className="sound">
        {[0, 1].map((i) => (
          <circle key={i} cx="860" cy="446" r="58" style={vars({ '--i': i })} />
        ))}
      </g>
      <g className="chest">
        <path className="stem" d="M846 526L852 496" />
        <circle className="rim" cx="860" cy="446" r="58" />
        <circle className="plate" cx="860" cy="446" r="46" />
        <circle className="ring" cx="860" cy="446" r="30" />
        <path className="glint" d="M826 424A40 40 0 0 1 858 406" />
      </g>
    </svg>
  );
}
