import { vars } from '../kit/vars';

/* One outer ear, seen from the side, drawn in a 620 x 660 box. */
const EAR = 'M196 270C176 134 262 42 378 44C496 46 566 146 552 280C543 368 500 410 474 474C454 526 440 622 354 634C292 642 250 606 248 556C247 530 236 516 222 494C200 458 188 428 196 392C204 352 202 310 196 270Z';
const HELIX = 'M243 268C234 160 296 92 380 94C468 98 514 170 505 272C498 344 462 386 438 440C430 458 424 476 420 494';
const TRAGUS = 'M206 372C238 372 262 398 260 428C258 452 244 464 246 488C250 520 286 528 318 510';
const TRAGUS_FLAP = 'M196 392C201 380 206 372 206 372C238 372 262 398 260 428C258 452 244 464 246 488L222 494C200 458 188 428 196 392Z';
const ANTIHELIX = 'M296 330C300 250 330 190 384 190C436 192 440 262 410 320C390 360 372 380 366 420';

const SOUND_IN = 'M22 372C66 424 132 438 226 420';

/** An ear that holds the portrait, with sound arriving at it. The tragus sits in front of the portrait's edge. */
export function ListeningEar({ front }: { front?: boolean }) {
  if (front) {
    return (
      <svg className="en-ear en-front" viewBox="0 0 620 660" aria-hidden focusable="false">
        <path className="skin" d={TRAGUS_FLAP} />
        <path className="line" pathLength={1} d={TRAGUS} />
        <circle className="en-dot" r="7" style={{ offsetPath: `path('${SOUND_IN}')` }} />
      </svg>
    );
  }
  return (
    <svg className="en-ear" viewBox="0 0 620 660" aria-hidden focusable="false">
      <path className="skin" d={EAR} />
      <path className="line" pathLength={1} d={HELIX} />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          className="arc"
          pathLength={1}
          style={vars({ '--i': i })}
          d={`M${156 - i * 44} ${350 - i * 30}C${134 - i * 48} ${388 - i * 12} ${134 - i * 48} ${438 + i * 12} ${156 - i * 44} ${476 + i * 30}`}
        />
      ))}
    </svg>
  );
}

// The cochlea: a tube that narrows over 2.6 turns.
const TURNS = 2.6;
const coil = (t: number, side: number) => {
  const a = -Math.PI / 2 + t * TURNS * 2 * Math.PI;
  const r = 132 * (1 - t) ** 0.92 + 12 + (side * (60 * (1 - t) + 11 * t)) / 2;
  return `${(915 + r * Math.cos(a)).toFixed(1)} ${(284 + r * Math.sin(a)).toFixed(1)}`;
};
const STEPS = Array.from({ length: 141 }, (_, i) => i / 140);
const edge = (side: number) => STEPS.map((t) => coil(t, side));
const COCHLEA = `M${edge(1).join('L')}L${edge(-1).reverse().join('L')}Z`;
const SOUND = `M0 246H680C742 240 752 140 822 140L${edge(0).join('L')}`;

/** The way sound travels: outer ear, canal, (the portrait as the eardrum), balance canals and cochlea. */
export function PathOfSound() {
  return (
    <svg className="en-path" viewBox="0 0 1090 460" aria-hidden focusable="false">
      <g transform="translate(362 14) scale(-0.63 0.63)">
        <path className="skin" d={EAR} />
        <path className="line" pathLength={1} d={HELIX} />
        <path className="line" pathLength={1} d={TRAGUS} />
      </g>
      <path className="tube" d="M206 230C262 216 330 208 450 208V284C330 284 262 278 206 262Z" />
      <path className="loop" d="M780 150C712 124 712 40 772 36C832 32 838 108 800 150M798 146C800 86 870 32 906 66C938 100 880 138 826 152" />
      <path className="skin" d="M650 206C724 194 742 109 812 109H917V170H826C778 176 762 276 650 280Z" />
      <path className="skin" d={COCHLEA} />
      <path className="wave" pathLength={1} d={SOUND} />
      <circle className="en-dot" r="6" style={{ offsetPath: `path('${SOUND}')` }} />
    </svg>
  );
}

const LIPS = 'M28 100C44 66 74 46 88 50C94 52 98 55 100 55C102 55 106 52 112 50C126 46 156 66 172 100C160 146 134 164 100 164C66 164 40 146 28 100Z';

/** An open mouth showing the soft palate and uvula, in a 200 x 200 box. */
function Mouth() {
  return (
    <>
      <path className="skin" d={LIPS} />
      <path className="deep" d="M46 100C58 78 78 68 100 68C122 68 142 78 154 100C144 134 126 148 100 148C74 148 56 134 46 100Z" />
      <path className="teeth" d="M60 84C82 70 118 70 140 84L136 92C116 84 84 84 64 92Z" />
      <path className="skin" d="M60 128C72 112 86 110 100 114C114 110 128 112 140 128C130 143 116 148 100 148C84 148 70 143 60 128Z" />
      <path className="arch" d="M70 112C72 96 84 90 96 92C97 100 97 106 100 106C103 106 103 100 104 92C116 90 128 96 130 112" />
    </>
  );
}

export function EarTile() {
  return (
    <svg className="en-organ" viewBox="0 0 200 200" aria-hidden focusable="false">
      <g transform="translate(6 18) scale(0.245)">
        <path className="skin" d={EAR} />
        <path className="line" d={`${HELIX}${TRAGUS}${ANTIHELIX}`} />
      </g>
    </svg>
  );
}

export function NoseTile() {
  return (
    <svg className="en-organ" viewBox="0 0 200 200" aria-hidden focusable="false">
      <path className="skin" d="M83 44C83 30 117 30 117 44C114 78 114 92 128 114C142 122 152 138 146 152C140 166 124 164 116 160C108 170 92 170 84 160C76 164 60 166 54 152C48 138 58 122 72 114C86 92 86 78 83 44Z" />
      <path className="line" d="M72 114C58 122 48 138 54 152C60 166 76 164 84 160C92 170 108 170 116 160C124 164 140 166 146 152C152 138 142 122 128 114M70 151C74 145 82 146 84 152M130 151C126 145 118 146 116 152" />
    </svg>
  );
}

export function ThroatTile() {
  return (
    <svg className="en-organ" viewBox="0 0 200 200" aria-hidden focusable="false">
      <Mouth />
    </svg>
  );
}

const BREATH = 'M18 378C54 370 82 350 97 322C112 292 156 280 204 280H258C314 284 327 340 327 400C327 460 297 486 295 542V640';

/** A head in profile, cut through the middle: nose, throat and voice box as one open channel. */
export function Airway({ breath }: { breath?: boolean }) {
  return (
    <svg className="en-head" viewBox="0 0 480 640" preserveAspectRatio="xMidYMid slice" aria-hidden focusable="false">
      <path className="skin" d="M330 -10C222 -6 152 48 142 132C138 166 148 182 140 204C128 236 92 264 78 290C70 306 84 318 108 320C114 328 110 340 102 350C94 358 98 370 116 374C100 378 96 392 106 401C114 409 110 418 106 430C100 456 114 484 148 492C190 500 214 512 222 546C228 580 222 610 216 660H500V-10Z" />
      <path className="tongue" d="M130 398C152 344 236 328 274 364C298 388 298 430 284 466C250 482 178 478 154 446C142 428 126 418 130 398Z" />
      <path className="air" d="M100 320C104 288 142 240 190 222C240 204 296 222 320 264C342 302 348 352 346 410C344 452 332 482 324 512C318 540 320 600 320 660H270C270 600 270 560 274 530C280 492 306 460 306 410C306 372 302 342 284 324C272 312 252 310 222 310H150C134 310 124 314 116 322C110 321 104 321 100 320Z" />
      <path className="shelf" d="M176 242C204 231 238 232 262 245M164 262C196 252 232 254 262 264M158 298C186 291 224 291 250 299" />
      <path className="flap" d="M284 474C286 458 296 446 312 440" />
      {breath ? (
        <>
          <path className="breath" pathLength={1} d={BREATH} />
          <circle className="en-dot" r="6.5" style={{ offsetPath: `path('${BREATH}')` }} />
        </>
      ) : (
        <>
          <g transform="translate(357 204) scale(0.14)">
            <path className="ear" d={EAR} />
            <path className="line" d={`${HELIX}${TRAGUS}${ANTIHELIX}`} />
          </g>
          <g className="spot spot-ear"><circle cx="409" cy="252" r="50" /></g>
          <g className="spot spot-sinus">
            <path className="fill" d="M158 156C160 130 176 112 186 118C194 126 178 164 166 176C160 178 157 168 158 156ZM268 204C270 190 298 186 312 196C322 206 316 218 304 220C290 216 270 214 268 204Z" />
            <path className="wash" d="M100 320C104 288 142 240 190 222C240 204 296 222 320 264L284 324C272 312 252 310 222 310H150C134 310 124 314 116 322C110 321 104 321 100 320Z" />
          </g>
          <g className="spot spot-throat"><ellipse className="fill" cx="299" cy="382" rx="12" ry="24" transform="rotate(-8 299 382)" /><circle cx="299" cy="382" r="46" /></g>
          <g className="spot spot-voice"><path d="M280 520L298 508L317 520M282 532L298 522L315 532" /><circle cx="298" cy="520" r="44" /></g>
          <g className="spot spot-sleep"><path d="M256 317C284 322 301 346 304 392M346 330C349 372 348 420 334 470" /></g>
        </>
      )}
    </svg>
  );
}

/** The classic forehead mirror: it gathers light and turns it into the throat. */
export function HeadMirror() {
  return (
    <svg className="en-mirror" viewBox="0 0 720 700" aria-hidden focusable="false">
      <path className="strap far" d="M196 124C196 34 704 34 704 124" />
      <path className="strap" d="M196 124C216 214 684 214 704 124" />
      <path className="beam" d="M284 226L128 566L166 612L560 520Z" />
      <circle className="rim" cx="450" cy="350" r="212" />
      <circle className="glass" cx="450" cy="350" r="196" />
      <path className="glint" pathLength={1} d="M274 326A178 178 0 0 1 372 190" />
      <path className="joint" d="M450 178V142" />
      <g transform="translate(4 446) scale(1.24)">
        <Mouth />
      </g>
    </svg>
  );
}

const PITCHES = [250, 500, 1000, 2000, 4000, 8000];
const LEVELS = [0, 20, 40, 60, 80, 100];
const RIGHT = [5, 5, 10, 5, 10, 10];
const LEFT = [15, 15, 20, 15, 20, 15];
const px = (i: number) => 100 + i * 100;
const py = (db: number) => 104 + db * 4.7;
const line = (levels: number[]) => `M${levels.map((db, i) => `${px(i)} ${py(db)}`).join('L')}`;

/** A hearing chart: pitch across, loudness down, both ears inside the normal band. */
export function HearingChart({ digits, words }: { digits: (n: number) => string; words: Record<'label' | 'normal' | 'right' | 'left' | 'whisper' | 'talk' | 'traffic', string> }) {
  return (
    <svg className="en-chart" viewBox="0 0 640 660" role="img" aria-label={words.label}>
      <rect className="band" x="70" y={py(-10)} width="560" height={py(25) - py(-10)} />
      <path className="grid" d={`${PITCHES.map((_, i) => `M${px(i)} ${py(-10)}V${py(105)}`).join('')}${LEVELS.map((db) => `M70 ${py(db)}H630`).join('')}`} />
      {PITCHES.map((hz, i) => <text key={hz} x={px(i)} y="38" textAnchor="middle">{digits(hz)}</text>)}
      {LEVELS.map((db) => <text key={db} x="56" y={py(db)} dy="0.35em" textAnchor="end">{digits(db)}</text>)}
      <text className="word" x="86" y={py(30)} dy="0.35em">{words.whisper}</text>
      <text className="word" x="86" y={py(60)} dy="-0.5em">{words.talk}</text>
      <text className="word" x="86" y={py(80)} dy="1.3em">{words.traffic}</text>
      <path className="left" pathLength={1} d={line(LEFT)} />
      <path className="right" pathLength={1} d={line(RIGHT)} />
      <path className="left marks" d={LEFT.map((db, i) => `M${px(i) - 8} ${py(db) - 8}l16 16m0 -16l-16 16`).join('')} />
      {RIGHT.map((db, i) => <circle key={i} className="right marks" cx={px(i)} cy={py(db)} r="9" />)}
      <circle className="en-dot" r="5" style={{ offsetPath: `path('${line(RIGHT)}')` }} />
      <circle className="right marks" cx="84" cy="636" r="9" />
      <text className="key" x="104" y="636" dy="0.35em">{words.right}</text>
      <path className="left marks" d="M330 628l16 16m0 -16l-16 16" />
      <text className="key" x="358" y="636" dy="0.35em">{words.left}</text>
      <text className="normal" x="350" y={py(-10)} dy="1.15em" textAnchor="middle">{words.normal}</text>
    </svg>
  );
}
