import { vars } from '../kit/vars';

/** A calm head in profile, facing right. Crown at y 58, mouth at 463,412. */
export const HEAD =
  'M190 640C198 598 196 560 180 524C164 488 134 464 116 414C102 376 96 338 98 292C102 148 194 58 310 58C402 58 456 116 460 200C461 224 454 238 454 256C458 280 480 312 492 337C498 350 491 359 476 361C467 363 464 370 466 379C473 386 480 393 476 402C473 408 466 410 463 412C471 416 475 423 471 432C467 440 460 443 460 451C462 463 469 474 465 490C458 513 430 520 402 518C370 517 352 530 350 558C349 590 358 616 374 640Z';

/** A knot of thought that leaves by the mouth. */
export const TANGLE =
  'M203 249C204 238 200 199 211 180C222 161 246 142 267 135C288 129 319 131 338 140C357 148 376 168 383 185C390 ' +
  '202 388 227 380 242C372 257 353 270 337 275C321 279 298 275 282 267C267 259 253 242 247 228C240 213 240 193 ' +
  '244 180C248 167 260 154 270 149C280 144 295 145 305 150C314 155 324 167 328 179C331 192 330 210 324 224C318 ' +
  '238 306 254 294 264C281 273 262 280 248 281C234 283 218 278 210 271C202 264 197 250 199 239C201 229 211 215 ' +
  '223 207C236 199 256 193 272 193C288 194 308 200 318 208C328 216 336 231 334 241C332 252 322 265 308 271C294 ' +
  '277 270 279 251 276C232 272 208 261 194 249C180 238 168 219 166 206C164 193 171 178 182 171C192 164 213 161 ' +
  '230 164C248 168 271 178 286 189C301 200 315 218 322 230C329 242 329 256 327 262C324 268 314 270 307 267C299 ' +
  '263 288 253 281 242C275 231 269 214 268 201C268 189 271 174 276 166C281 158 290 153 298 154C306 154 316 160 ' +
  '322 167C328 175 333 189 334 200C336 212 334 227 330 238C325 249 317 260 309 266C301 272 290 275 282 273C274 ' +
  '271 265 265 262 257C258 249 257 236 261 226C265 217 274 204 284 199C294 194 310 191 320 194C331 197 344 207 ' +
  '349 219C353 230 354 249 346 262C339 276 323 292 306 298C289 304 263 306 244 300C225 293 203 276 193 259C182 ' +
  '242 177 215 181 196C184 177 199 155 214 145C229 135 254 132 271 136C287 140 306 156 315 171C323 185 326 209 ' +
  '321 224C317 240 303 256 290 262C277 269 257 269 243 264C230 259 217 244 211 232C205 219 204 201 207 190C211 ' +
  '178 221 167 230 162C239 158 252 159 261 163C270 168 279 178 284 188C289 198 289 217 290 222C307 311 330 412 ' +
  '463 412';

const CALM = 'M463 412C540 412 580 522 715 522A187 187 0 0 0 715 148A187 187 0 0 0 715 522';

/** 01: the tangle in the head runs out as one line and settles into a ring around the portrait. */
export function Untangle() {
  return (
    <svg className="py-untangle" viewBox="84 44 824 600" aria-hidden focusable="false">
      <path className="py-tint" d={HEAD} />
      <path className="py-thread" pathLength={1} d={`${TANGLE}${CALM.replace('M463 412', '')}`} />
      <circle className="py-bead" r="8" style={{ offsetPath: `path('${CALM}')` }} />
    </svg>
  );
}

/** 02: a paced breath, four seconds in and six out, around the portrait, with someone sitting quietly below. */
export function Breath({ words }: { words: { in: string; inFor: string; out: string; outFor: string } }) {
  return (
    <svg className="py-breath" viewBox="0 0 600 720" role="img" aria-label={`${words.in} ${words.inFor}, ${words.out} ${words.outFor}`}>
      <circle className="lungs" cx="300" cy="280" r="268" />
      <circle className="rest" cx="300" cy="280" r="209" />
      <ellipse className="ground" cx="300" cy="700" rx="150" ry="9" />
      <g className="sitter">
        <path className="limb" d="M264 612C240 632 226 654 218 676M336 612C360 632 374 654 382 676" />
        <path className="torso" d="M300 588C326 588 342 598 344 616C346 640 334 656 336 684H264C266 656 254 640 256 616C258 598 274 588 300 588Z" />
        <path className="leg" d="M216 684C254 664 312 684 346 694" />
        <path className="leg front" d="M384 684C346 664 288 684 254 694" />
        <path className="neck" d="M300 574V592" />
        <circle cx="300" cy="556" r="22" />
        <circle cx="300" cy="530" r="9" />
      </g>
      <g className="word in">
        <text x="98" y="620" textAnchor="middle">{words.in}</text>
        <text className="for" x="98" y="650" textAnchor="middle">{words.inFor}</text>
      </g>
      <g className="word out">
        <text x="502" y="620" textAnchor="middle">{words.out}</text>
        <text className="for" x="502" y="650" textAnchor="middle">{words.outFor}</text>
      </g>
    </svg>
  );
}

function Armchair() {
  return (
    <>
      <path className="legs" d="M52 196L42 236M168 196L178 236" />
      <path className="back" d="M14 44C10 14 52 4 62 34L98 160H40Z" />
      <rect className="seat" x="62" y="112" width="132" height="42" rx="18" />
      <path className="arm" d="M50 100H150C168 100 178 110 178 126V180C178 194 170 200 158 200H58C44 200 36 192 34 180L28 122C27 108 36 100 50 100Z" />
    </>
  );
}

const LEAF = 'M0 0C-15 -14 -15 -36 0 -54C15 -36 15 -14 0 0Z';

/** 03: the consulting room. Two armchairs, a cup of tea, and the portrait in the window. */
export function Room() {
  return (
    <svg className="py-room" viewBox="0 0 680 640" aria-hidden focusable="false">
      <path className="light" d="M236 640L262 566H418L470 640Z" />
      <path className="frame" d="M196 404V174C196 -8 484 -8 484 174V404Z" />
      <path className="sill" d="M176 412H504" />
      <g className="lamp">
        <path d="M58 584V196C58 132 128 124 136 168M34 586H84" />
        <path className="shade" d="M108 206C110 176 126 164 138 164C150 164 166 176 168 206Z" />
      </g>
      <g className="plant">
        <path className="stem" d="M622 520C622 470 618 420 620 360M622 500C612 460 596 440 584 424M622 490C634 450 646 432 658 418" />
        {[[620, 368, 0, 1.2], [619, 420, -48, 1], [620, 412, 46, 1], [588, 430, -38, 1], [606, 456, -78, 0.9], [655, 422, 34, 1], [640, 448, 74, 0.9]].map(([x, y, r, s], i) => (
          <path key={i} d={LEAF} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} />
        ))}
        <path className="pot" d="M592 516H652L644 586H600Z" />
      </g>
      <g transform="translate(66 352)"><Armchair /></g>
      <g className="other" transform="translate(588 352) scale(-1 1)"><Armchair /></g>
      <g className="table">
        <path d="M327 498V584M304 586H350" />
        <path className="top" d="M284 496H370" />
        <path className="cup" d="M312 468H342V476C342 486 336 490 327 490S312 486 312 476Z" />
        <path className="ear" d="M342 472C352 470 352 484 341 483" />
        <path className="steam" pathLength={1} d="M327 458C319 448 335 440 327 428" />
      </g>
    </svg>
  );
}

const PETALS = [0, 60, 120, 180, 240, 300];

function Flower({ x, y, size = 1, i }: { x: number; y: number; size?: number; i: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <g className="bloom" style={vars({ '--i': i })}>
        {PETALS.map((r) => (
          <ellipse key={r} cx="0" cy="-17" rx="9.5" ry="15" transform={`rotate(${r})`} />
        ))}
        <circle r="8" />
      </g>
    </g>
  );
}

type Sprig = { stem: string; leaves: Array<[number, number, number, number]>; flower: [number, number, number] };

/** Left to right along the crown. Leaves are x, y, turn, size; flowers are x, y, size. */
const SPRIGS: Sprig[] = [
  { stem: 'M174 122C156 84 128 62 96 54', leaves: [[158, 94, -96, 0.9], [144, 78, 8, 0.85]], flower: [96, 54, 0.95] },
  { stem: 'M226 82C214 36 196 -4 166 -34', leaves: [[218, 52, -84, 1], [208, 22, 24, 1], [190, -6, -86, 0.8]], flower: [166, -36, 1.05] },
  { stem: 'M296 64C298 6 290 -44 300 -92', leaves: [[297, 26, -58, 1.05], [297, 0, 56, 1.05], [294, -32, -50, 0.85]], flower: [300, -92, 1.3] },
  { stem: 'M362 68C376 24 396 -10 428 -34', leaves: [[368, 46, 78, 1], [384, 10, -20, 1], [406, -14, 88, 0.8]], flower: [428, -36, 1.05] },
  { stem: 'M416 104C434 74 462 56 494 50', leaves: [[432, 80, 98, 0.85], [452, 64, -4, 0.85]], flower: [494, 50, 0.95] },
];

/** 04: a garden growing from the crown of a head. The portrait sits inside. The tallest flower sways. */
export function MindGarden() {
  return (
    <svg className="py-garden" viewBox="60 -132 480 732" aria-hidden focusable="false">
      {SPRIGS.map(({ stem, leaves, flower: [fx, fy, size] }, i) => (
        <g key={stem} className={i === 2 ? 'sway' : undefined}>
          <path className="stem" pathLength={1} d={stem} style={vars({ '--i': i })} />
          {leaves.map(([x, y, r, s], n) => (
            <g key={n} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
              <path className="leaf" d={LEAF} style={vars({ '--i': i + n * 2 })} />
            </g>
          ))}
          <Flower x={fx} y={fy} size={size} i={i} />
        </g>
      ))}
      <path className="py-tint" d={HEAD} />
    </svg>
  );
}

const CLOUD = 'M-92 0C-122 0 -124 -40 -92 -42C-90 -76 -44 -84 -28 -58C-8 -88 46 -78 48 -44C84 -48 92 0 58 0Z';

/** 05: behind the portrait, the glow of the clearing sky. */
export function Dawn() {
  return (
    <svg className="py-dawn" viewBox="0 0 1000 400" aria-hidden focusable="false">
      <circle className="glow" cx="500" cy="212" r="222" />
      <path className="far" d="M-1500 420C-700 330 -300 300 60 296C420 292 700 372 1100 330C1500 300 2000 330 2500 420Z" />
    </svg>
  );
}

/** 05: in front of it, the hill, two people on a bench, and a cloud that has moved aside. */
export function Hill() {
  return (
    <svg className="py-hill" viewBox="0 0 1000 400" aria-hidden focusable="false">
      <path className="near" d="M-1500 402C-700 368 100 342 500 342C900 342 1700 368 2500 402Z" />
      <g className="pair">
        <path className="one" d="M694 332V306C694 286 704 278 716 278S738 286 738 306V332Z" />
        <path className="two" d="M744 332V310C744 292 753 285 764 285S784 292 784 310V332Z" />
        <path className="hug" d="M732 292C744 288 758 292 770 300" />
        <circle className="one" cx="716" cy="260" r="13" />
        <circle className="two" cx="763" cy="268" r="12" />
        <path className="bench" d="M676 311H802M676 322H802M676 334H802M688 306V352M790 306V352" />
      </g>
      <g transform="translate(306 320)"><path className="cloud" d={CLOUD} /></g>
      <g transform="translate(716 128) scale(0.55)"><path className="cloud still" d={CLOUD} /></g>
    </svg>
  );
}

/** The drawing beside the services: what fills the head follows the service being read. */
export function MindFigure() {
  return (
    <svg className="py-mind" viewBox="80 44 430 600" aria-hidden focusable="false">
      <path className="py-tint" d={HEAD} />
      <g className="on anxiety"><path d={TANGLE.slice(0, TANGLE.lastIndexOf('C'))} /></g>
      <g className="on mood">
        <circle className="soft" cx="318" cy="190" r="56" />
        <path className="paper" d={CLOUD} transform="translate(276 294) scale(1.12)" />
      </g>
      <g className="on sleep">
        <path className="paper" d="M302 128A92 92 0 1 0 372 256A78 78 0 0 1 302 128Z" />
        <path d="M358 148V172M346 160H370M398 200V216M390 208H406M400 262C410 270 424 270 434 262" />
      </g>
      <g className="on child">
        <path className="paper" d={HEAD} transform="translate(152 116) scale(0.42)" />
        <path d="M268 244V204" />
        <path className="soft" d={LEAF} transform="translate(268 218) rotate(-40) scale(0.72)" />
        <path className="soft" d={LEAF} transform="translate(268 226) rotate(44) scale(0.72)" />
      </g>
      <g className="on recovery">
        <rect className="link" x="150" y="206" width="112" height="58" rx="29" transform="rotate(-24 206 235)" />
        <path className="link" d="M318 172L352 157A29 29 0 0 1 376 210L324 233A29 29 0 0 1 286 219" />
        <path d="M270 160L262 138M292 154L294 130M252 176L234 162" />
      </g>
      <g className="on talk">
        <path className="paper" d="M178 138H300A24 24 0 0 1 324 162V212A24 24 0 0 1 300 236H214L186 262V236H178A24 24 0 0 1 154 212V162A24 24 0 0 1 178 138Z" />
        <path className="soft" d="M284 214H384A22 22 0 0 1 406 236V278A22 22 0 0 1 384 300H378V324L352 300H284A22 22 0 0 1 262 278V236A22 22 0 0 1 284 214Z" />
        <path d="M184 174H290M184 200H250" />
      </g>
      <g className="on grow">
        <path d="M280 326C280 280 276 244 280 204" />
        <path className="soft" d={LEAF} transform="translate(279 216) scale(1.5)" />
        <path className="soft" d={LEAF} transform="translate(279 270) rotate(-58) scale(1.4)" />
        <path className="soft" d={LEAF} transform="translate(279 256) rotate(58) scale(1.4)" />
      </g>
    </svg>
  );
}
