import { CUT } from './art';

const THREADS = Array.from({ length: 8 }, (_, i) => `M${167 + i * 2} ${282 + i * 21}L${233 - i * 2} ${274 + i * 21}`).join('');

/** A molar cut open in its gum and bone. Each service shows the part it treats. */
export function ToothSection() {
  return (
    <svg className="dn-cut" viewBox="0 0 400 520" aria-hidden focusable="false">
      <clipPath id="dn-cut-clip">
        <rect width="400" height="520" rx="22" />
      </clipPath>
      <g clipPath="url(#dn-cut-clip)">
        <path className="gum" d="M0 238C40 226 62 206 84 214C92 232 96 250 100 266H300C304 250 308 232 316 214C338 206 360 226 400 238V520H0Z" />
        <path className="bone" d="M0 294C40 288 74 280 98 284H302C326 280 360 288 400 294V520H0Z" />
      </g>
      <g className="natural">
        <path className="dentine" d={CUT.tooth} />
        <path className="pulp" d={CUT.pulp} />
        <path className="canal" d={CUT.pulp} />
      </g>
      <g className="screw">
        <path className="gum" d="M80 213H320L302 285H98Z" />
        <path className="body" d="M164 262H236L222 440C220 456 212 464 200 464C188 464 180 456 178 440Z" />
        <path className="thread" d={THREADS} />
        <path className="body" d="M172 214H228L236 262H164Z" />
        <path className="cap" d="M96 214C84 196 72 184 66 156C58 112 66 66 104 48C132 34 172 40 200 62C228 40 268 34 296 48C334 66 342 112 334 156C328 184 316 196 304 214C260 226 140 226 96 214Z" />
      </g>
      <path className="enamel" d={CUT.enamel} />
      <path className="bright" d={CUT.enamel} />
      <path className="filling" d="M158 45C164 76 168 128 184 136C194 140 206 140 216 136C232 128 236 76 242 45C226 46 212 52 200 62C188 52 174 46 158 45Z" />
      <path className="scale" d="M72 186C64 200 70 220 86 228C92 214 84 198 72 186ZM328 186C336 200 330 220 314 228C308 214 316 198 328 186Z" />
      <path className="clean" pathLength={1} d="M52 168C52 196 62 222 82 240M348 168C348 196 338 222 318 240" />
      <g className="brace">
        <path d="M0 134H400" />
        <rect x="172" y="108" width="56" height="52" rx="9" />
        <path d="M172 134H228M200 108V160" />
      </g>
    </svg>
  );
}
