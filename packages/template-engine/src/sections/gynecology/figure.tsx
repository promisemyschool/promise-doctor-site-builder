import { Baby, WombShape } from './art';

const POLY = [[80, 274], [90, 258], [106, 248], [124, 245], [142, 251], [136, 268], [120, 278], [100, 283]];

/** The uterus beside the services. Each kind of care lights the part it looks after. */
export function CareFigure() {
  return (
    <svg className="gy-art gy-womb gy-care" viewBox="0 36 640 580" aria-hidden focusable="false">
      <WombShape />
      <path className="cavity" d="M212 122C262 142 378 142 428 122C410 196 352 266 336 356V486C336 498 304 498 304 486V356C288 266 230 196 212 122Z" />
      <g className="on on-fibroid">
        <circle className="mark" cx="452" cy="196" r="26" />
        <circle className="mark" cx="212" cy="258" r="18" />
      </g>
      <g className="on on-scan">
        <path className="beam" d="M294 44L120 318A300 300 0 0 0 520 318L346 44Z" />
        <path className="mark" d="M288 42H352" />
      </g>
      <g className="on on-baby">
        <circle className="sac" cx="320" cy="214" r="116" />
        <Baby transform="translate(222 116) scale(1.96)" />
      </g>
      <g className="on on-period">
        <path className="solid" d="M320 548C328 560 333 567 333 575A13 13 0 0 1 307 575C307 567 312 560 320 548Z" />
        <path className="solid" d="M320 600C325 607 328 611 328 616A8 8 0 0 1 312 616C312 611 315 607 320 600Z" />
      </g>
      <g className="on on-pcos">
        {POLY.map(([x, y]) => (
          <g key={x} className="follicle">
            <circle cx={x} cy={y} r="6.5" />
            <circle cx={640 - x!} cy={y} r="6.5" />
          </g>
        ))}
        <ellipse className="mark" cx="114" cy="262" rx="58" ry="43" transform="rotate(-16 114 262)" />
        <ellipse className="mark" cx="526" cy="262" rx="58" ry="43" transform="rotate(16 526 262)" />
      </g>
      <g className="on on-screen">
        <circle className="mark" cx="320" cy="500" r="56" />
        <path className="mark" strokeWidth="8" d="M361 541L402 582" />
      </g>
      <g className="on on-egg">
        <path className="mark" strokeDasharray="1 11" d="M100 238C82 236 48 216 42 190C32 172 28 152 36 126C56 66 126 62 172 122C200 150 240 158 276 172" />
        <circle className="solid" cx="290" cy="178" r="11" />
      </g>
    </svg>
  );
}
