import { Follicle, SkinLayers, SweatGland } from './skin';

/** A block of skin beside the services. CSS shows the part that the service in view is about. */
export function SkinBlock() {
  return (
    <svg className="dt-block" viewBox="0 -140 360 440" aria-hidden focusable="false">
      <SkinLayers width={360} bottom={300} />
      <g className="dt-on dt-on-pigment" fill="#8a5137" fillOpacity="0.72">
        <path d="M168 -2C190 -7 270 -7 292 -2C282 13 262 17 230 17S178 13 168 -2Z" />
        {[186, 204, 222, 240, 258, 276].map((x, i) => (
          <circle key={x} cx={x} cy={i % 2 ? 40 : 30} r={i % 2 ? 5 : 6} />
        ))}
      </g>
      <SweatGland x={300} />
      <Follicle x={104} />
      <g className="dt-extra">
        <Follicle x={214} tilt={6} />
      </g>
      <g className="dt-on dt-on-acne">
        <path fill="#e79c90" d="M58 0C74 -4 82 -30 104 -30S134 -4 150 0C140 26 128 66 112 78C90 84 84 60 82 44C80 26 70 12 58 0Z" />
        <path fill="#fbeecb" d="M104 -23C116 -22 118 -8 113 4C110 14 109 24 104 32C98 24 97 14 95 4C91 -8 93 -22 104 -23Z" />
      </g>
      <g className="dt-on dt-on-eczema" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path stroke="#a63f36" d="M196 -4L202 12L196 24L203 38M236 -4L230 14L237 30M268 -4L273 10L267 22" />
        <path className="flake" d="M180 -14C190 -22 204 -22 212 -14M224 -18C234 -26 248 -24 254 -15M264 -12C272 -18 282 -17 288 -11" />
      </g>
      <g className="dt-on dt-on-laser">
        <path className="beam" d="M202 -84H238L228 118H212Z" />
        <path className="tip" d="M194 -140H246V-104L238 -84H202L194 -104Z" />
      </g>
      <g className="dt-on dt-on-mole">
        <path fill="#7c4a35" d="M186 0C194 -24 246 -24 254 0C256 24 242 46 220 46S184 24 186 0Z" />
        <circle className="ring" cx="220" cy="6" r="58" />
      </g>
    </svg>
  );
}
