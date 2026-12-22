/** Format a BDT amount as ৳1,500 (no decimals unless the amount has paisa). */
export function formatMoney(
  value: string | number | null | undefined,
  fallback = '—',
): string {
  if (value === null || value === undefined || value === '') return fallback;
  const n = typeof value === 'number' ? value : Number(String(value).replace(/[^0-9.-]/g, ''));
  if (!Number.isFinite(n)) return String(value);
  const hasFraction = Math.round(n * 100) % 100 !== 0;
  return `৳${n.toLocaleString('en-US', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  // "2026-12-19 10:00" or "2026-12-19" → treat as local time.
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?(?::\d{2}(?:\.\d+)?)?$/.exec(value.trim());
  if (m) {
    return new Date(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "19 Dec 2026" */
export function formatDate(value: string | Date | null | undefined, fallback = '—'): string {
  const d = toDate(value);
  if (!d) return fallback;
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "10:00 AM" from a Date or "HH:mm" string */
export function formatTime(value: string | Date | null | undefined, fallback = ''): string {
  if (!value) return fallback;
  let h: number;
  let min: number;
  if (typeof value === 'string' && /^\d{1,2}:\d{2}/.test(value)) {
    [h, min] = value.split(':').map(Number);
  } else {
    const d = toDate(value);
    if (!d) return fallback;
    h = d.getHours();
    min = d.getMinutes();
  }
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(min).padStart(2, '0')} ${suffix}`;
}

/** "19 Dec 2026, 10:00 AM" (date only when no time is present) */
export function formatDateTime(value: string | Date | null | undefined, fallback = '—'): string {
  const d = toDate(value);
  if (!d) return fallback;
  const hasTime =
    value instanceof Date ||
    /[ T]\d{2}:\d{2}/.test(String(value));
  return hasTime
    ? `${formatDate(d)}, ${formatTime(d)}`
    : formatDate(d);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-') // keeps Bangla titles
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
