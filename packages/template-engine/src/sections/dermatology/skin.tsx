import { vars } from '../kit/vars';

/*
 * A flat cross-section of skin. The surface is y = 0; epidermis down to about 56, dermis to 196, fat below.
 * `width` must be a multiple of 120 so that every wave closes at the edge.
 */
const EPIDERMIS = 38;
const DERMIS = 188;

const wave = (n: number, step: string) => Array.from({ length: n }, () => step).join('');

export function SkinLayers({ width, bottom }: { width: number; bottom: number }) {
  const surface = `M0 0${wave(width / 60, 'q30 -7 60 0')}`;
  const cells = Array.from({ length: Math.ceil(width / 60) + 1 }, (_, i) => i);
  return (
    <>
      <path className="dt-dermis" d={`${surface}V${DERMIS + 14}H0Z`} />
      <svg x="0" y={DERMIS} width={width} height={bottom - DERMIS} overflow="hidden">
        <rect className="dt-fat" width={width} height={bottom - DERMIS} />
        <g className="dt-lobules">
          {[0, 1, 2].map((row) =>
            cells.map((i) => <ellipse key={`${row}-${i}`} cx={i * 60 + (row % 2) * 30} cy={30 + row * 46} rx="27" ry="24" />),
          )}
        </g>
        <path className="dt-dermis" d={`M0 0V6${wave(width / 120, 'c20 0 40 12 60 12s40 -12 60 -12')}V0Z`} />
      </svg>
      <path className="dt-epidermis" d={`${surface}V${EPIDERMIS}${wave(width / 40, 'c-10 0 -10 18 -20 18s-10 -18 -20 -18')}Z`} />
      <path className="dt-surface" d={surface} />
    </>
  );
}

const at = (x: number, tilt = 0) => `translate(${x} 0)${tilt ? ` rotate(${tilt})` : ''}`;

/** A hair in its follicle, with the oil gland and the small muscle that raises it. */
export function Follicle({ x, tilt = 10 }: { x: number; tilt?: number }) {
  return (
    <g className="dt-follicle" transform={at(x, tilt)}>
      <path className="dt-muscle" d="M12 118C30 98 44 74 50 48" />
      <g className="dt-gland">
        <circle cx="-20" cy="60" r="13" />
        <circle cx="-33" cy="74" r="13" />
        <circle cx="-20" cy="86" r="13" />
        <path d="M-24 58H-4V78H-24Z" />
      </g>
      <path className="dt-sheath" d="M-11 -2C-7 26 -9 90 -11 126C-24 144 -18 172 0 172C18 172 24 144 11 126C9 90 7 26 11 -2Z" />
      <path className="dt-papilla" d="M-8 169C-9 152 9 152 8 169C4 172 -4 172 -8 169Z" />
      <path className="dt-hair" pathLength={1} d="M0 156C0 100 1 50 0 0C-1 -28 5 -50 18 -68" />
    </g>
  );
}

const DUCT = 'M4 178C-38 178 -36 161 0 161S36 145 0 145S-30 130 -3 122C9 117 5 104 1 92S-5 70 0 56S5 24 0 0';

/** A sweat gland. With `flow`, a small drop climbs its duct to the surface. */
export function SweatGland({ x, flow }: { x: number; flow?: boolean }) {
  return (
    <g transform={at(x)}>
      <path className="dt-duct" pathLength={1} d={DUCT} />
      {flow ? <circle className="dt-sweat" r="6" style={vars({ offsetPath: `path('${DUCT}')` })} /> : null}
    </g>
  );
}
