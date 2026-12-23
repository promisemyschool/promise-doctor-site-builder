import { bone, limb } from './shapes';

const RIBS = Array.from({ length: 8 }, (_, i) => {
  const reach = [24, 34, 41, 45, 47, 47, 44, 38][i];
  const y = 134 + i * 14;
  return `M146 ${y}C${146 - reach * 0.7} ${y - 8} ${150 - reach * 1.25} ${y + 10} ${152 - reach} ${y + 24}${i < 6 ? `C${156 - reach * 0.8} ${y + 32} ${148 - reach * 0.3} ${y + 26} 144 ${y + 20 - i * 2}` : ''}`;
});
const SPINE = Array.from({ length: 21 }, (_, i) => {
  const [w, h, y] = i < 5 ? [9, 6, 92 + i * 8] : i < 16 ? [11, 8, 132 + (i - 5) * 10] : [16, 11, 243 + (i - 16) * 14];
  return { x: 150 - w / 2, y, width: w, height: h };
});

/** One side of the body; the other is its mirror image. */
function Side() {
  return (
    <>
      <path className="b shoulder" d={bone([146, 124], [98, 116], 4, 2.4, 4)} />
      <path className="b shoulder" d="M100 122L124 130C128 150 126 172 120 186C110 172 104 150 100 134Z" />
      <path className="b shoulder" d={bone([90, 130], [79, 236], 9, 4.2, 8)} />
      <path className="b arm" d={bone([82, 246], [72, 330], 5, 2.8, 4)} />
      <path className="b arm" d={bone([75, 247], [62, 329], 4, 2.6, 5.5)} />
      <path className="b" d={[[58, 344, 48, 382], [63, 345, 57, 388], [68, 345, 65, 387], [73, 343, 73, 380], [58, 340, 40, 364]].map(([a, b, c, d]) => bone([a, b], [c, d], 2.6, 1.6, 2.2)).join('')} />
      <path className="b hip" d="M144 316C136 300 116 290 100 300C94 316 100 336 112 344C120 348 124 356 124 366C128 380 142 378 146 368V358C138 358 134 352 136 344C140 338 146 334 146 330Z" />
      <path className="b" d={bone([106, 356], [122, 482], 8, 5.4, 12)} />
      <circle className="b ball" cx="117" cy="350" r="8.5" />
      <path className="b shin" d={bone([125, 499], [127, 608], 12, 4.6, 8)} />
      <path className="b shin" d={bone([111, 508], [116, 611], 4, 2.2, 4.4)} />
      <path className="b" d="M118 620C124 616 132 616 134 622L134 640C130 648 112 650 106 646C104 640 114 632 118 620Z" />
      <path className="b kneecap" d="M123 476C130 474 134 480 131 487C127 493 120 492 117 486C116 480 118 477 123 476Z" />
    </>
  );
}

/** A standing skeleton. The part a service is about takes the page's colour. */
export function Skeleton() {
  const mirror = 'translate(300 0) scale(-1 1)';
  return (
    <svg className="or-skeleton" viewBox="16 0 268 664" aria-hidden focusable="false">
      <g className="flesh">
        {[undefined, mirror].map((transform) => (
          <path
            key={transform ?? 'left'}
            transform={transform}
            d={
              limb([92, 134, 22], [78, 240, 14], [66, 332, 10], [56, 384, 12]) +
              limb([114, 350, 36], [122, 488, 23], [124, 600, 13], [116, 646, 13]) +
              limb([128, 140, 32], [130, 250, 30], [122, 326, 36]) +
              limb([150, 88, 16], [150, 130, 24])
            }
          />
        ))}
        <ellipse cx="150" cy="54" rx="35" ry="44" />
      </g>
      <path className="b" fillRule="evenodd" d="M150 18C126 18 119 38 121 54C122 64 128 68 129 76C131 88 140 95 150 95S169 88 171 76C172 68 178 64 179 54C181 38 174 18 150 18ZM132 54C138 50 144 53 144 59C142 66 133 66 131 61ZM168 54C162 50 156 53 156 59C158 66 167 66 169 61ZM150 64L146 73H154Z" />
      <g className="ribs">
        {RIBS.map((d) => <path key={d} d={d} />)}
        <g transform={mirror}>{RIBS.map((d) => <path key={d} d={d} />)}</g>
      </g>
      <path className="b" d="M145 130H155L154 196L150 206L146 196Z" />
      <g className="b back">
        {SPINE.map((v) => <rect key={v.y} {...v} rx="2.4" />)}
        <path d="M138 314H162C162 332 156 346 150 352C144 346 138 332 138 314Z" />
      </g>
      <Side />
      <g transform={mirror}>
        <Side />
      </g>
      <g className="mark pain">
        <circle cx="125" cy="490" r="26" />
        <circle cx="175" cy="490" r="26" />
      </g>
      <path className="mark crack" d="M116 548L124 555L128 550L138 558" />
      <g className="mark sport">
        <path d="M112 474C108 486 109 496 113 506M137 474C141 486 141 496 137 506" />
        <path d="M108 612C102 622 104 632 110 640M136 610C142 620 142 630 138 640" />
      </g>
      <g className="mark implant">
        <path className="cup" d="M194 346A14 14 0 0 0 170 344" />
        <circle cx="183" cy="350" r="8.5" />
        <path className="stem" d="M186 354L195 364L188 416L184 416L184 374Z" />
      </g>
      <g className="mark range">
        <path d="M34 330A206 206 0 0 1 20 236M20 236L14 248M20 236L29 246" />
        <path d="M266 330A206 206 0 0 0 280 236M280 236L286 248M280 236L271 246" />
      </g>
    </svg>
  );
}
