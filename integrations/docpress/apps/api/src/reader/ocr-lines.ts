/** From DocRev. One piece of text and the four corners around it. */
export type TextBox = { text: string; score: number; poly: Array<[number, number]> };

/** Below this the reader is guessing, mostly at stamps, logos and pen strokes. */
const MIN_SCORE = 0.3;

const PLUS_CHAIN = /[^\s+十]{1,8}(?:\s*[+十]\s*[^\s+十]{1,8})+/g;

/**
 * The Bangla ১ (one) is read as 5, s, > or 2, which would turn "one tablet" into five.
 * A dose is kept only when three or four parts were all read as 0, 1 or ½. In any other, the unsure parts become "?",
 * for the user to fill in from the paper. Strengths and names joined by a plus are left alone.
 */
export function maskUnsureDoses(text: string): string {
  const masked = text.replace(PLUS_CHAIN, (chain) => {
    const slots = chain.split(/[+十]/).map((slot) => slot.trim().replace(/[—–-]+$/, "").replace(/^[oO]$/, "0"));
    if (slots.some((slot) => /[a-z]{2}/i.test(slot)) || slots.every((slot) => /^\(?\d{2,}(?:\.\d+)?\)?$/.test(slot))) return chain;
    const tail = chain.match(/[—–-]+$/)?.[0] ?? "";
    // Two parts are usually a dose with one part missed, so neither can be trusted.
    if (slots.length < 3 || slots.length > 4) return slots.map(() => "?").join("+") + tail;
    return slots.map((slot) => (/^[01½]$/.test(slot) ? slot : "?")).join("+") + tail;
  });
  // A dose stuck to a word: "Tab.X2+0+1".
  return masked.replace(/(?<!\d)\d{1,2}(?:\s*\+\s*\d{1,2})+(?!\d)/g, (dose) => {
    const slots = dose.split("+").map((slot) => slot.trim());
    if (slots.every((slot) => slot.length === 2)) return dose;
    return slots.map((slot) => (/^[01]$/.test(slot) ? slot : "?")).join("+");
  });
}

/**
 * Puts the pieces of text back into lines, top to bottom.
 * Pieces join when they sit side by side at the same height. A wide gap means another column.
 */
export function boxesToText(boxes: TextBox[]): string {
  const pieces = boxes
    .filter((b) => b.score >= MIN_SCORE && b.text.trim())
    .map((b) => {
      const xs = b.poly.map((p) => p[0]);
      const ys = b.poly.map((p) => p[1]);
      return { text: b.text.trim(), left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
    })
    .sort((a, b) => a.top + a.bottom - (b.top + b.bottom));

  const rows: Array<typeof pieces> = [];
  for (const piece of pieces) {
    const height = piece.bottom - piece.top;
    const row = rows.slice(-6).find((r) =>
      r.some((other) => {
        const otherHeight = other.bottom - other.top;
        const overlap = Math.min(other.bottom, piece.bottom) - Math.max(other.top, piece.top);
        const small = Math.min(height, otherHeight);
        const gap = Math.max(piece.left - other.right, other.left - piece.right);
        return overlap > small * 0.5 && gap < 1.5 * Math.max(height, otherHeight) && gap > -small;
      }),
    );
    if (row) row.push(piece);
    else rows.push([piece]);
  }
  const lines = rows.map((row) =>
    row
      .sort((a, b) => a.left - b.left)
      .map((p) => p.text)
      .join(" "),
  );
  return lines.map(maskUnsureDoses).join("\n");
}
