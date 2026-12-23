export type Point = [number, number];

const n = (v: number) => Number(v.toFixed(1));

/** Soft folds: an arc bulging outwards between each pair of points, clockwise. Continues an open path. */
export const folds = (points: Point[], round = 0.8) =>
  points
    .slice(1)
    .map(([x, y], i) => {
      const r = n(Math.hypot(x - points[i][0], y - points[i][1]) * round);
      return `A${r} ${r} 0 0 1 ${x} ${y}`;
    })
    .join('');

/** One smooth line through every point, or around them when closed. */
export const flow = (points: Point[], closed = false): string => {
  if (closed) {
    // Trace one step past the join on both sides, then drop the overhang.
    const curves = flow([...points.slice(-1), ...points, ...points.slice(0, 2)]).split('C');
    return `M${points[0]}C${curves.slice(2, -1).join('C')}Z`;
  }
  return (
  `M${points[0]}` +
  points
    .slice(1)
    .map((end, i) => {
      const start = points[i];
      const before = points[i - 1] ?? start;
      const after = points[i + 2] ?? end;
      const c = [start[0] + (end[0] - before[0]) / 6, start[1] + (end[1] - before[1]) / 6, end[0] - (after[0] - start[0]) / 6, end[1] - (after[1] - start[1]) / 6];
      return `C${c.map(n).join(' ')} ${end.join(' ')}`;
    })
    .join('')
  );
};

/** A branch along one cubic curve: it flares out of its parent and thins to a soft round tip. */
export function limb(a: Point, b: Point, c: Point, d: Point, wide: number, thin: number) {
  const side = ([x, y]: Point, from: Point, to: Point, w: number) => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    const dx = (-(to[1] - from[1]) / length) * w;
    const dy = ((to[0] - from[0]) / length) * w;
    return [`${n(x + dx)} ${n(y + dy)}`, `${n(x - dx)} ${n(y - dy)}`];
  };
  const [a1, a2] = side(a, a, b, wide);
  const [b1, b2] = side(b, a, c, thin + (wide - thin) * 0.12);
  const [c1, c2] = side(c, b, d, thin * 1.5);
  const [d1, d2] = side(d, c, d, thin);
  return `M${a1}C${b1} ${c1} ${d1}A${thin} ${thin} 0 0 0 ${d2}C${c2} ${b2} ${a2}Z`;
}
