export type FontRole = 'heading' | 'body' | 'both';

export interface FontOption {
  id: string;
  label: string;
  stack: string;
  role: FontRole;
}

export const FONT_OPTIONS: FontOption[] = [
  {
    id: 'dm-sans',
    label: 'DM Sans',
    stack: 'var(--font-dm-sans), "Hind Siliguri", sans-serif',
    role: 'both',
  },
  {
    id: 'outfit',
    label: 'Outfit',
    stack: 'var(--font-outfit), "Hind Siliguri", sans-serif',
    role: 'both',
  },
  {
    id: 'ibm-plex',
    label: 'IBM Plex Sans',
    stack: 'var(--font-ibm-plex), "Hind Siliguri", sans-serif',
    role: 'both',
  },
  {
    id: 'nunito-sans',
    label: 'Nunito Sans',
    stack: 'var(--font-nunito-sans), "Hind Siliguri", sans-serif',
    role: 'both',
  },
  {
    id: 'source-sans',
    label: 'Source Sans 3',
    stack: 'var(--font-source-sans), "Hind Siliguri", sans-serif',
    role: 'body',
  },
  {
    id: 'source-serif',
    label: 'Source Serif 4',
    stack: 'var(--font-source-serif), "Hind Siliguri", serif',
    role: 'heading',
  },
  {
    id: 'fraunces',
    label: 'Fraunces',
    stack: 'var(--font-fraunces), "Hind Siliguri", serif',
    role: 'heading',
  },
  {
    id: 'libre-baskerville',
    label: 'Libre Baskerville',
    stack: 'var(--font-libre-baskerville), "Hind Siliguri", serif',
    role: 'heading',
  },
];

export const DEFAULT_HEADING_FONT = FONT_OPTIONS[0].stack;
export const DEFAULT_BODY_FONT = FONT_OPTIONS[0].stack;

const ALLOWED_STACKS = new Set(FONT_OPTIONS.map((font) => font.stack));

export function headingFontOptions() {
  return FONT_OPTIONS;
}

export function bodyFontOptions() {
  return FONT_OPTIONS;
}

function canonicalizeFont(value: string): string | undefined {
  if (ALLOWED_STACKS.has(value)) return value;
  const lower = value.toLowerCase();
  return FONT_OPTIONS.find(
    (font) =>
      lower.includes(font.label.toLowerCase()) || lower.includes(font.id),
  )?.stack;
}

export function sanitizeFontStack(
  value: string | undefined,
  fallback: string,
): string {
  if (!value) return fallback;
  return canonicalizeFont(value) || fallback;
}
