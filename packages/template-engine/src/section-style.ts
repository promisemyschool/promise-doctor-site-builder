import { z } from 'zod';
import { isSafeMediaUrl } from './media';
import { isRevealStyle } from './reveal';
import type { FieldDef } from './section-fields';

export const SECTION_BACKGROUNDS = ['default', 'surface', 'primary', 'accent', 'image'] as const;

/** Shared by every section except the hero; lives in `data.style`. */
export const sectionStyleSchema = z
  .object({
    background: z.enum(SECTION_BACKGROUNDS).catch('default'),
    backgroundImageUrl: z.string().catch(''),
    align: z.enum(['left', 'center']).catch('left'),
    spacing: z.enum(['compact', 'normal', 'roomy']).catch('normal'),
    showTitle: z.boolean().catch(true),
    anchorId: z.string().catch(''),
    animation: z
      .string()
      .catch('inherit')
      .transform((v) => (v === 'inherit' || isRevealStyle(v) ? v : 'inherit')),
  })
  .passthrough();

export type SectionStyleValues = z.infer<typeof sectionStyleSchema>;

export function parseSectionStyle(raw: unknown): SectionStyleValues {
  return sectionStyleSchema.parse(raw && typeof raw === 'object' ? raw : {});
}

/** Letters, digits, dash and underscore only, so the id can't break out of the attribute. */
export function sanitizeAnchorId(value: string): string {
  return value
    .trim()
    .replace(/^#/, '')
    .replace(/[^A-Za-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

/** Attributes for the wrapper; empty when every option is at its default. */
export function sectionBlockAttrs(raw: unknown): {
  attrs: Record<string, string>;
  imageUrl: string;
  anchorId: string;
} {
  const s = parseSectionStyle(raw);
  const imageUrl =
    s.background === 'image' && isSafeMediaUrl(s.backgroundImageUrl) ? s.backgroundImageUrl : '';
  // "image" without a usable image falls back to the plain background.
  const background = s.background === 'image' && !imageUrl ? 'default' : s.background;
  const attrs: Record<string, string> = {};
  if (background !== 'default') attrs['data-bg'] = background;
  if (s.align === 'center') attrs['data-align'] = 'center';
  if (s.spacing !== 'normal') attrs['data-spacing'] = s.spacing;
  if (!s.showTitle) attrs['data-hide-title'] = 'true';
  return { attrs, imageUrl, anchorId: sanitizeAnchorId(s.anchorId) };
}

/** Editor fields for `data.style`, shown for every non-hero section. */
export const STYLE_FIELDS: FieldDef[] = [
  {
    key: 'background',
    kind: 'select',
    label: 'Background',
    options: [
      ['default', 'Page background'],
      ['surface', 'White surface'],
      ['primary', 'Primary colour'],
      ['accent', 'Accent colour'],
      ['image', 'Image'],
    ],
  },
  { key: 'backgroundImageUrl', kind: 'image', label: 'Background image', help: 'Used when Background is "Image".' },
  {
    key: 'align',
    kind: 'select',
    label: 'Text alignment',
    options: [
      ['left', 'Left'],
      ['center', 'Center'],
    ],
  },
  {
    key: 'spacing',
    kind: 'select',
    label: 'Spacing',
    options: [
      ['compact', 'Compact'],
      ['normal', 'Normal'],
      ['roomy', 'Roomy'],
    ],
  },
  { key: 'showTitle', kind: 'boolean', label: 'Show section title', help: 'Hidden titles stay available to screen readers.' },
  { key: 'anchorId', kind: 'text', label: 'Link anchor', help: 'Lets buttons link here, e.g. "offers" → #offers.' },
];
