/** Tooth outlines and the arithmetic that lines them up along an arch. */

/** Teeth seen from the front, gum end up, in a 100 x 120 box. */
export const FACE = {
  incisor: 'M50 0C69 0 82 5 86 19C92 43 98 68 99 95C100 111 94 117 82 118C62 120 38 120 18 118C6 117 0 111 1 95C2 68 8 43 14 19C18 5 31 0 50 0Z',
  canine: 'M50 0C69 0 82 6 86 20C92 44 99 62 98 82C97 97 80 107 61 117C54 120 46 120 39 117C20 107 3 97 2 82C1 62 8 44 14 20C18 6 31 0 50 0Z',
  premolar: 'M50 0C69 0 81 6 85 20C91 44 98 62 97 84C96 100 80 108 62 116C55 119 45 119 38 116C20 108 4 100 3 84C2 62 9 44 15 20C19 6 31 0 50 0Z',
  molar: 'M50 5C62 -1 82 -1 88 14C95 40 99 62 97 90C96 108 86 117 73 117C62 117 57 110 50 109C43 110 38 117 27 117C14 117 4 108 3 90C1 62 5 40 12 14C18 -1 38 -1 50 5Z',
};
export type Face = keyof typeof FACE;

/** From the midline outwards. */
export const UPPER_FACES: Face[] = ['incisor', 'incisor', 'canine', 'premolar', 'premolar', 'molar', 'molar'];

/** Biting surfaces from above, cheek side up, in a -50..50 box, with their grooves. */
const TOP = {
  incisor: ['M-47 -16C-32 -46 32 -46 47 -16C48 6 28 44 0 46C-28 44 -48 6 -47 -16Z', 'M-28 2C-12 12 12 12 28 2'],
  canine: ['M-47 -2C-37 -36 -15 -49 0 -49C15 -49 37 -36 47 -2C44 28 22 47 0 49C-22 47 -44 28 -47 -2Z', 'M-20 4C-8 12 8 12 20 4'],
  premolar: ['M0 -49C34 -49 48 -30 46 -4C43 28 28 49 0 49C-28 49 -43 28 -46 -4C-48 -30 -34 -49 0 -49Z', 'M-24 -2C-10 7 10 7 24 -2'],
  molar: [
    'M-24 -48C-8 -42 8 -42 24 -48C42 -50 50 -32 47 -12C45 -2 45 6 47 16C49 36 40 50 22 48C8 43 -8 43 -22 48C-40 50 -49 36 -47 16C-45 6 -45 -2 -47 -12C-50 -32 -42 -50 -24 -48Z',
    'M-27 -3C-14 6 -8 -5 0 0C8 5 14 -5 27 4M1 -27C-5 -13 4 -9 0 0C-4 10 5 14 -1 27',
  ],
} as const;
const TOP_KINDS = ['incisor', 'incisor', 'canine', 'premolar', 'premolar', 'molar', 'molar', 'molar'] as const;

/** Average crown widths and depths in millimetres, central incisor to wisdom tooth. */
const SIZE = {
  upper: [[8.5, 6.6], [6.6, 6], [7.6, 8], [7, 9], [6.8, 9], [10.2, 11], [9.8, 11], [8.8, 10]],
  lower: [[5.6, 5.8], [6, 6.2], [6.9, 7.7], [7, 7.8], [7.2, 8.2], [11, 10.4], [10.5, 10.2], [9.8, 9.6]],
};

export interface ChartTooth {
  key: string;
  /** Position in its quadrant, 1 to 8, as dentists number them. */
  n: number;
  shape: string;
  groove: string;
  place: string;
  label: [number, number];
  /** Where it sits on `CHART_PATH`, in percent. */
  at: number;
}

const CX = 350;
const RX = 236;
const RY = 300;
const UP = 380;
const LOW = 424;
const f = (n: number) => +n.toFixed(1);

/** Both arches as one closed line, clockwise from the upper midline. */
export const CHART_PATH = `M${CX} ${UP - RY}A${RX} ${RY} 0 0 1 ${CX + RX} ${UP}V${LOW}A${RX} ${RY} 0 0 1 ${CX - RX} ${LOW}V${UP}A${RX} ${RY} 0 0 1 ${CX} ${UP - RY}Z`;

const STEPS = 900;
const quarter = Array.from({ length: STEPS + 1 }, (_, i) => (i / STEPS) * (Math.PI / 2)).reduce<Array<[number, number]>>((all, t, i) => {
  const [t0, s0] = all[i - 1] ?? [0, 0];
  all.push([t, i ? s0 + Math.hypot(RX * (Math.sin(t) - Math.sin(t0)), RY * (Math.cos(t) - Math.cos(t0))) : 0]);
  return all;
}, []);
const QUARTER = quarter[STEPS]![1];
const TOTAL = QUARTER * 4 + (LOW - UP) * 2;

export const CHART_TEETH: ChartTooth[] = (['upper', 'lower'] as const).flatMap((jaw) => {
  const sizes = SIZE[jaw];
  const scale = (QUARTER - 6) / sizes.reduce((sum, [w]) => sum + w!, 0);
  let walked = 3;
  return sizes.flatMap(([w, d], i) => {
    const mid = walked + (w! * scale) / 2;
    walked += w! * scale;
    const t = quarter.find(([, s]) => s >= mid)![0];
    return [1, -1].map((side) => {
      const down = jaw === 'lower' ? 1 : -1;
      const x = CX + side * RX * Math.sin(t);
      const y = (jaw === 'lower' ? LOW : UP) + down * RY * Math.cos(t);
      let nx = (side * Math.sin(t)) / RX;
      let ny = (down * Math.cos(t)) / RY;
      const l = Math.hypot(nx, ny);
      nx /= l;
      ny /= l;
      const turn = (Math.atan2(nx, -ny) * 180) / Math.PI;
      const depth = d! * scale;
      const out = depth / 2 + 23;
      const [shape, groove] = TOP[TOP_KINDS[i]!];
      const along = jaw === 'upper' ? mid : TOTAL / 2 - mid;
      return {
        key: `${jaw}${side}${i}`,
        n: i + 1,
        shape,
        groove,
        place: `translate(${f(x)} ${f(y)}) rotate(${f(turn)}) scale(${((w! * scale - 5) / 100).toFixed(3)} ${(depth / 100).toFixed(3)})`,
        label: [f(x + nx * out), f(y + ny * out)] as [number, number],
        at: f(((side > 0 ? along : TOTAL - along) / TOTAL) * 100),
      };
    });
  });
});
