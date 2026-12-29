export const PAPERS = { A4: [210, 297], A5: [148, 210], Letter: [216, 279] } as const;
export type Paper = keyof typeof PAPERS | 'custom';

/** What may be left off the paper. Medicines, investigations, advice and follow-up always print. */
export const PRINT_FIELDS = [
  ['name', 'Patient name'], ['age', 'Age'], ['gender', 'Gender'], ['weight', 'Weight'], ['phone', 'Phone'], ['date', 'Date'], ['allergies', 'Allergies'],
  ['chiefComplaints', 'Chief complaints'], ['examination', 'Examination'], ['diagnosis', 'Diagnosis'],
  ['signature', 'Signature line'], ['reference', 'Reference number'],
] as const;
export type PrintField = (typeof PRINT_FIELDS)[number][0];

/** Every distance is in millimetres from the top or left edge of the paper. */
export interface PrintLayout {
  /** "plain" prints the doctor's header; "pad" leaves room for one that is already on the paper. */
  mode: 'plain' | 'pad';
  paper: Paper; width: number; height: number;
  /** Pad only: where printing starts on the first page. */
  patientTop: number; testsTop: number; rxTop: number;
  /** Pad only: start of page 2 onwards, and the space kept free at the bottom of every page. */
  nextTop: number; bottom: number;
  patientLeft: number;
  /** "column" has its own place; "below" follows the medicines. */
  tests: 'column' | 'below';
  testsLeft: number; testsWidth: number; rxLeft: number; rxWidth: number;
  fontSize: number;
  show: Record<PrintField, boolean>;
}

export const LAYOUT_NUMBERS = {
  width: ['Paper width', 70, 330], height: ['Paper height', 100, 460],
  patientTop: ['Patient line: from top', 0, 400], patientLeft: ['Patient line: from left', 0, 300],
  testsTop: ['Tests: from top', 0, 400], testsLeft: ['Tests: from left', 0, 300], testsWidth: ['Tests: width', 20, 300],
  rxTop: ['Medicines: from top', 0, 400], rxLeft: ['Medicines: from left', 0, 300], rxWidth: ['Medicines: width', 40, 320],
  nextTop: ['Next pages: from top', 5, 400], bottom: ['Keep free at bottom', 5, 200], fontSize: ['Text size (px)', 8, 20],
} as const;
export type LayoutNumber = keyof typeof LAYOUT_NUMBERS;

/** Sensible starting positions for a paper size, scaled from A4. */
export function defaultLayout(mode: PrintLayout['mode'] = 'plain', paper: Paper = 'A4', width?: number, height?: number): PrintLayout {
  const [w, h] = paper === 'custom' ? [width ?? 210, height ?? 297] : PAPERS[paper];
  const x = (n: number) => Math.round((n * w) / 210);
  const y = (n: number) => Math.round((n * h) / 297);
  return {
    mode, paper, width: w, height: h,
    patientTop: y(50), testsTop: y(64), rxTop: y(64), nextTop: y(64), bottom: Math.max(5, y(25)),
    patientLeft: x(14), tests: 'column', testsLeft: x(14), testsWidth: x(58), rxLeft: x(80), rxWidth: x(116),
    fontSize: 13,
    show: Object.fromEntries(PRINT_FIELDS.map(([k]) => [k, k !== 'phone'])) as Record<PrintField, boolean>,
  };
}

/** Says why a layout cannot be printed, or returns null. */
export function layoutProblem(l: PrintLayout): string | null {
  for (const [k, [label, min, max]] of Object.entries(LAYOUT_NUMBERS)) {
    const v = l[k as LayoutNumber];
    if (!Number.isFinite(v) || v < min || v > max) return `${label} must be between ${min} and ${max}`;
  }
  if (l.rxLeft + l.rxWidth > l.width) return 'The medicines area is wider than the paper';
  if (l.patientLeft + 40 > l.width) return 'The patient line starts too far to the right';
  if (l.tests === 'column') {
    if (l.testsLeft + l.testsWidth > l.width) return 'The tests area is wider than the paper';
    if (l.testsLeft < l.rxLeft + l.rxWidth && l.rxLeft < l.testsLeft + l.testsWidth) return 'The tests and medicines areas overlap. Move them apart, or print the tests below the medicines.';
  }
  if (l.mode === 'pad') {
    const tops = l.tests === 'column' ? [l.testsTop, l.rxTop] : [l.rxTop];
    if (l.patientTop > Math.min(...tops)) return 'The patient line must be above the tests and medicines';
    if (Math.max(...tops, l.nextTop) + l.bottom + 30 > l.height) return 'There is no room left to print. Use a smaller top or bottom space.';
  }
  return null;
}
