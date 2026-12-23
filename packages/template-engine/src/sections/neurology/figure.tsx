import { Brain } from './brain';

/** The brain beside the services: each kind of service lights the part it is about. */
export function BrainFigure() {
  return (
    <Brain className="nr-figure">
      <g className="mark headache">
        <path d="M22 262C2 150 76 40 226 10" />
        <path d="M-8 254C-24 128 62 14 210 -18" />
      </g>
      <g className="mark stroke">
        <path className="patch" d="M330 142C362 112 428 122 440 166C448 208 398 226 358 214C322 204 310 168 330 142Z" />
        <path d="M222 338C250 304 296 290 330 268M330 268C366 250 410 244 452 258M330 268C326 240 338 214 356 190M356 190C366 172 386 162 408 162M300 288C328 306 372 306 402 322" />
        <circle cx="330" cy="268" r="9" />
      </g>
      <g className="mark epilepsy">
        <circle className="dot" cx="312" cy="346" r="10" />
        <circle cx="312" cy="346" r="26" />
        <circle cx="312" cy="346" r="44" />
      </g>
      <g className="mark movement">
        <path className="strip" d="M292 58C278 92 304 122 284 158C262 192 280 222 262 258" />
        <path d="M292 268C312 330 366 356 420 380" strokeDasharray="1 12" />
      </g>
      <g className="mark memory">
        <path className="strip" d="M268 352C312 376 366 366 402 336C424 316 414 292 392 298" />
      </g>
      <g className="mark nerve">
        <path d="M388 446V524M388 466C350 474 322 492 310 528M388 466C426 474 454 492 466 528M388 494C368 500 354 510 348 530M388 494C408 500 422 510 428 530" />
      </g>
    </Brain>
  );
}
