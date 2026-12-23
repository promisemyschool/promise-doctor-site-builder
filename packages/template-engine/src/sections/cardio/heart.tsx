import { useId } from 'react';

/** A vessel drawn as stacked strokes: edge, wall, then a soft highlight along one side. */
function Tube({ d, w, tone }: { d: string; w: number; tone: 'red' | 'blue' | 'vein' }) {
  return (
    <g className={`ch-tube ch-${tone}`}>
      <path d={d} strokeWidth={w} className="edge" />
      <path d={d} strokeWidth={w - 3} className="wall" />
      <path d={d} strokeWidth={w * 0.55} className="mid" transform={`translate(${-w * 0.1} ${-w * 0.03})`} />
      <path d={d} strokeWidth={Math.max(1.5, w * 0.12)} className="shine" transform={`translate(${-w * 0.23} ${-w * 0.06})`} />
    </g>
  );
}

const VENTRICLES =
  'M146 246C172 214 214 208 252 206C300 202 346 222 362 268C378 316 366 368 342 408C322 442 296 466 272 466C236 462 176 424 142 378C110 334 116 282 146 246Z';
const LAD = 'M262 214C276 244 280 268 284 300C290 346 298 392 284 452';
const RCA = 'M192 232C158 246 134 278 134 318C134 350 150 380 178 404';

/** Muscle fibres: fine lines that wrap the ventricles the way engraved plates shade them. */
const FIBRES = [
  'M160 256C190 246 226 250 262 272', 'M144 282C182 268 230 278 272 306', 'M136 310C180 296 232 308 280 340',
  'M140 340C184 326 236 340 286 374', 'M156 372C196 358 240 370 288 404', 'M184 404C216 392 250 402 284 432',
  'M282 236C310 232 336 244 354 268', 'M288 268C316 262 344 276 364 304', 'M294 304C320 298 346 312 364 338',
  'M298 340C320 336 340 346 354 370', 'M298 376C316 372 330 382 340 402', 'M296 410C308 408 316 414 324 428',
];

export function Heart({ className = '' }: { className?: string }) {
  const id = `ch${useId().replace(/\W/g, '')}`;
  return (
    <svg className={`ch ${className}`} viewBox="40 0 370 480" aria-hidden focusable="false">
      <defs>
        <radialGradient id={`${id}v`} cx="0.36" cy="0.26" r="0.85">
          <stop offset="0" className="ch-s1" />
          <stop offset="0.42" className="ch-s2" />
          <stop offset="1" className="ch-s3" />
        </radialGradient>
        <radialGradient id={`${id}a`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" className="ch-a1" />
          <stop offset="1" className="ch-a2" />
        </radialGradient>
        <linearGradient id={`${id}l`} x1="0" x2="1">
          <stop offset="0.45" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#1a0207" stopOpacity="0.5" />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <path d={VENTRICLES} />
        </clipPath>
      </defs>

      <g className="ch-body">
        <g className="ch-great">
          <Tube tone="blue" w={34} d="M262 176C220 160 150 168 84 158" />
          <Tube tone="vein" w={19} d="M318 214C344 204 362 200 392 202" />
          <Tube tone="vein" w={19} d="M322 240C350 234 366 236 396 244" />
          <Tube tone="vein" w={18} d="M108 214C88 208 74 208 52 212" />
          <Tube tone="blue" w={42} d="M126 350C122 384 124 410 122 446" />
          <Tube tone="red" w={52} d="M284 84C316 108 318 150 312 196" />
          <Tube tone="red" w={20} d="M204 78C200 52 190 34 184 10" />
          <Tube tone="red" w={18} d="M234 66C234 44 234 30 236 6" />
          <Tube tone="red" w={18} d="M262 70C268 48 278 34 288 14" />
        </g>
        <g className="ch-great">
          <Tube tone="blue" w={44} d="M128 34C134 90 138 140 134 214" />
          <Tube tone="red" w={60} d="M206 240C188 190 180 130 210 96C234 72 272 72 292 98" />
        </g>

        <path className="ch-atrium" fill={`url(#${id}a)`} d="M118 196C88 204 70 244 76 288C80 328 104 354 134 356C160 352 172 330 178 296C186 262 200 238 192 218C176 196 146 188 118 196Z" />
        <path className="ch-line" d="M92 236C104 226 118 224 132 228M84 264C100 252 120 252 136 258M86 294C102 284 120 284 134 290M98 322C110 314 122 314 132 320" />
        <path className="ch-atrium" fill={`url(#${id}a)`} d="M300 200C312 186 334 186 348 196C362 204 372 220 366 234C352 246 326 244 308 234C296 224 292 210 300 200Z" />

        <path className="ch-vent" fill={`url(#${id}v)`} d={VENTRICLES} />
        <g clipPath={`url(#${id}c)`}>
          <path d={VENTRICLES} fill={`url(#${id}l)`} />
          <path className="ch-groove" d={LAD} />
          <path className="ch-fat" d="M136 254C176 214 240 214 278 216C318 214 350 232 366 262" />
          <path className="ch-line" d={FIBRES.join('')} />
          <path className="ch-gloss" d="M166 268C148 296 150 332 168 358" />
          <path className="ch-gloss thin" d="M308 250C326 254 338 268 344 288" />
        </g>
        <path className="ch-atrium" fill={`url(#${id}a)`} d="M172 222C166 206 178 196 194 200C214 202 224 216 218 232C208 246 180 242 172 222Z" />
        <Tube tone="blue" w={56} d="M236 252C240 214 250 190 282 172C304 160 326 158 348 150" />

        <g className="ch-cor">
          <path className="under" d={`${LAD}${RCA}`} />
          <path d={LAD} strokeWidth="6" />
          <path d={RCA} strokeWidth="6" />
          <path d="M280 268C300 284 322 292 344 324M286 320C304 332 322 346 332 372M290 366C300 376 310 390 314 410M278 262C262 280 244 292 222 298M286 330C268 344 250 350 228 352" strokeWidth="3.4" />
          <path d="M136 300C154 306 170 316 184 334M136 336C154 344 176 354 194 374M304 288C312 300 314 312 312 324M226 298C214 306 206 312 200 324M322 298C334 300 344 304 354 312M232 352C222 360 216 368 212 380" strokeWidth="2" />
          <path className="flow" pathLength={1} d={LAD} />
          <path className="flow" pathLength={1} d={RCA} />
        </g>
      </g>

      {/* What the active service is about, laid over the same heart. */}
      <g className="ch-over ch-over-ecg">
        <path pathLength={1} d="M126 214C150 240 176 254 206 268M126 214C140 250 164 270 206 268" />
        <path pathLength={1} className="late" d="M206 268C232 288 246 306 254 330C262 372 270 410 276 446C300 430 330 394 344 348M254 330C234 372 212 390 178 386C158 372 146 350 142 328" />
        <circle cx="126" cy="214" r="8" />
        <circle cx="206" cy="268" r="7" className="late" />
      </g>
      <g className="ch-over ch-over-echo">
        <path className="fan" d="M250 470L92 214A300 300 0 0 1 408 214Z" />
        <path className="ray" d="M250 470L250 170" />
        <path d="M168 336A156 156 0 0 1 332 336M130 275A228 228 0 0 1 370 275" />
      </g>
      <g className="ch-over ch-over-pressure">
        {[0, 1, 2].map((i) => (
          <circle key={i} cx="238" cy="96" r="34" style={{ ['--i' as string]: i }} />
        ))}
      </g>
      <g className="ch-over ch-over-vessel">
        <path className="stent" d="M283 292L288 330" />
        <path className="mesh" d="M283 292L288 330" />
        <circle cx="286" cy="311" r="38" />
      </g>
      <g className="ch-over ch-over-failure">
        <path pathLength={1} d="M256 408C240 360 232 320 214 262C202 214 188 160 206 122" />
      </g>
      <g className="ch-over ch-over-valve">
        <circle cx="206" cy="246" r="24" />
        <path d="M206 246V222M206 246L185 258M206 246L227 258" />
        <circle cx="248" cy="232" r="21" />
        <path d="M248 232V211M248 232L230 243M248 232L266 243" />
      </g>
    </svg>
  );
}
