/** The spine from the side, facing right: 7 neck, 12 chest and 5 lower-back vertebrae on their natural curves. */
const f = (n: number) => Number(n.toFixed(1));

// Where the middle of the vertebral bodies runs: [y, x].
const CURVE: Array<[number, number]> = [[10, 150], [70, 166], [135, 152], [215, 116], [295, 102], [385, 116], [475, 158], [545, 178], [615, 160], [660, 130]];

function middle(y: number) {
  const i = Math.min(CURVE.length - 2, Math.max(0, CURVE.findIndex(([at]) => at > y) - 1));
  const slope = (k: number) => {
    const [a, b] = [CURVE[Math.max(0, k - 1)], CURVE[Math.min(CURVE.length - 1, k + 1)]];
    return (b[1] - a[1]) / (b[0] - a[0]);
  };
  const [[y0, x0], [y1, x1]] = [CURVE[i], CURVE[i + 1]];
  const h = y1 - y0;
  const t = (y - y0) / h;
  return (
    x0 * (2 * t ** 3 - 3 * t ** 2 + 1) + slope(i) * h * (t ** 3 - 2 * t ** 2 + t) +
    x1 * (3 * t ** 2 - 2 * t ** 3) + slope(i + 1) * h * (t ** 3 - t ** 2)
  );
}

interface Vertebra { x: number; y: number; turn: number; body: string; arch: string; disc: string; front: number }

function build() {
  const list: Vertebra[] = [];
  let y = 16;
  for (let i = 0; i < 24; i++) {
    const [neck, chest] = [i < 7, i >= 7 && i < 19];
    const k = neck ? i / 6 : chest ? (i - 7) / 11 : (i - 19) / 4;
    const h = neck ? 12 + k * 2 : chest ? 15 + k * 8 : 27 + k * 3;
    const w = neck ? 22 + k * 5 : chest ? 27 + k * 14 : 44 + k * 5;
    const gap = neck ? 5 : chest ? 5 : 9;
    y += h / 2;
    const [a, b] = [w / 2, h / 2];
    // The arch behind the body: short in the neck, long and sloping in the chest, broad in the lower back.
    const pedicle = neck ? 9 : chest ? 11 : 14;
    const reach = neck ? 12 + k * 14 : chest ? 27 - k * 4 : 25;
    const drop = neck ? 5 : chest ? 21 - k * 8 : 7;
    const tip = neck ? 3 : chest ? 3.4 + k * 1.6 : 8;
    const p = -a - pedicle;
    list.push({
      x: middle(y),
      y,
      turn: (-Math.atan((middle(y + 4) - middle(y - 4)) / 8) * 180) / Math.PI,
      body: `M${f(-a)} ${f(-b)}Q0 ${f(-b + 1.6)} ${f(a)} ${f(-b)}Q${f(a * 0.8)} 0 ${f(a)} ${f(b)}Q0 ${f(b - 1.6)} ${f(-a)} ${f(b)}Q${f(-a * 0.84)} 0 ${f(-a)} ${f(-b)}Z`,
      arch:
        `M${f(-a + 3)} ${f(-b * 0.62)}L${f(p + 5)} ${f(-b * 0.7)}Q${f(p + 3)} ${f(-b * 1.3)} ${f(p - 2)} ${f(-b * 1.15)}` +
        `Q${f(p - 6)} ${f(-b * 0.3)} ${f(p - reach)} ${f(drop - tip)}Q${f(p - reach - tip)} ${f(drop)} ${f(p - reach)} ${f(drop + tip)}` +
        `Q${f(p - 8)} ${f(b * 0.9)} ${f(p - 1)} ${f(b * 1.05)}Q${f(p + 5)} ${f(b)} ${f(p + 5)} ${f(b * 0.2)}L${f(-a + 3)} ${f(b * 0.16)}Z`,
      disc: `M${f(-a + 2)} ${f(b + gap / 2)}H${f(a - 2)}`,
      front: a,
    });
    y += h / 2 + gap;
  }
  return list;
}

export const VERTEBRAE = build().map((v) => ({ ...v, place: `translate(${f(v.x)} ${f(v.y)}) rotate(${f(v.turn)})` }));

/** A smooth line through the points, continued from the first one. */
const smooth = (points: Array<[number, number]>) =>
  points
    .slice(1)
    .map(([x, y], i) => {
      const [px, py] = points[i];
      const [bx, by] = points[Math.max(0, i - 1)];
      const [ax, ay] = points[Math.min(points.length - 1, i + 2)];
      return `C${f(px + (x - bx) / 6)} ${f(py + (y - by) / 6)} ${f(x - (ax - px) / 6)} ${f(y - (ay - py) / 6)} ${f(x)} ${f(y)}`;
    })
    .join('');

const every = VERTEBRAE.filter((_, i) => i % 4 === 0 || i === 23);
const cord = every.map((v): [number, number] => [v.x - v.front - (v.y < 130 ? 5 : 7), v.y]);
/** The spinal cord, in its canal behind the bodies. */
export const CORD = `M${f(cord[0][0])} ${f(cord[0][1] - 14)}L${cord[0].map(f).join(' ')}${smooth(cord)}`;

/** The portrait's outline (640 x 760): its near edge follows the front of the spine. */
const edge = every.map((v): [number, number] => [v.x + v.front + 22, v.y]);
const last = edge[edge.length - 1];
export const FRONT = `M${f(edge[0][0] + 26)} 0H604Q640 0 640 36V624Q640 660 604 660H${f(last[0] + 30)}Q${f(last[0])} 660 ${f(last[0])} ${f(last[1])}${smooth([...edge].reverse())}Q${f(edge[0][0])} 0 ${f(edge[0][0] + 26)} 0Z`;
