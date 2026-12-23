/** One heartbeat's shape. Heights are fractions of the amplitude; negative values point down. */
export type Beat = { p?: number; q?: number; r?: number; s?: number; t?: number };

const NORMAL: Required<Beat> = { p: 0.13, q: 0.1, r: 1, s: 0.24, t: 0.27 };
const n = (v: number) => Number(v.toFixed(2));

/** P wave, QRS complex and T wave drawn from `x` across `w`, continuing an open path at `base`. */
export function beatPath(x: number, w: number, base: number, amp: number, beat: Beat = {}) {
  const b = { ...NORMAL, ...beat };
  const at = (f: number) => n(x + w * f);
  const up = (h: number) => n(base - amp * h);
  const wave = (from: number, to: number, h: number) => {
    const s = to - from;
    return `L${at(from)} ${n(base)}C${at(from + s * 0.3)} ${n(base)} ${at(from + s * 0.3)} ${up(h)} ${at(from + s * 0.52)} ${up(h)}S${at(from + s * 0.74)} ${n(base)} ${at(to)} ${n(base)}`;
  };
  return [
    wave(0.1, 0.24, b.p),
    `L${at(0.34)} ${n(base)}L${at(0.362)} ${up(-b.q)}L${at(0.395)} ${up(b.r)}L${at(0.43)} ${up(-b.s)}L${at(0.452)} ${n(base)}`,
    wave(0.55, 0.8, b.t),
    `L${at(1)} ${n(base)}`,
  ].join('');
}

export function tracePath(beats: number, beatWidth: number, base: number, amp: number, beat?: Beat) {
  return `M0 ${base}${Array.from({ length: beats }, (_, i) => beatPath(i * beatWidth, beatWidth, base, amp, beat)).join('')}`;
}
