export type Point = readonly [x: number, y: number];

const f = (n: number) => Number(n.toFixed(1));

/** Turns a function in a bone's own frame (along, across) into page coordinates. */
function frame([x1, y1]: Point, [x2, y2]: Point) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
  const at = (along: number, across: number) => `${f(x1 + ux * along - uy * across)} ${f(y1 + uy * along + ux * across)}`;
  return { length, at };
}

/** A long bone: flared base, slim shaft, and a head with a shallow groove. Widths are half-widths. */
export function bone(from: Point, to: Point, base: number, shaft: number, head: number) {
  const { length: L, at } = frame(from, to);
  return [
    `M${at(base * 0.5, -base)}C${at(-base * 0.25, -base)} ${at(-base * 0.25, base)} ${at(base * 0.5, base)}`,
    `C${at(L * 0.17, base * 0.95)} ${at(L * 0.2, shaft)} ${at(L * 0.4, shaft)}`,
    `C${at(L * 0.7, shaft)} ${at(L * 0.8, head * 0.8)} ${at(L - head, head)}`,
    `C${at(L + head * 0.15, head * 1.1)} ${at(L + head * 0.2, head * 0.35)} ${at(L - head * 0.12, 0)}`,
    `C${at(L + head * 0.2, -head * 0.35)} ${at(L + head * 0.15, -head * 1.1)} ${at(L - head, -head)}`,
    `C${at(L * 0.8, -head * 0.8)} ${at(L * 0.7, -shaft)} ${at(L * 0.4, -shaft)}`,
    `C${at(L * 0.2, -shaft)} ${at(L * 0.17, -base * 0.95)} ${at(base * 0.5, -base)}Z`,
  ].join('');
}

/** A limb: rounded segments that narrow from joint to joint. Each joint is a point and a radius. */
export function limb(...joints: Array<readonly [x: number, y: number, r: number]>) {
  return joints
    .slice(1)
    .map(([x2, y2, r2], i) => {
      const [x1, y1, r1] = joints[i];
      const { length, at } = frame([x1, y1], [x2, y2]);
      const lean = (r1 - r2) / length;
      const side = Math.sqrt(1 - lean * lean);
      return (
        `M${at(r1 * lean, -r1 * side)}L${at(length + r2 * lean, -r2 * side)}` +
        `A${r2} ${r2} 0 0 1 ${at(length + r2 * lean, r2 * side)}L${at(r1 * lean, r1 * side)}` +
        `A${r1} ${r1} 0 1 1 ${at(r1 * lean, -r1 * side)}Z`
      );
    })
    .join('');
}
