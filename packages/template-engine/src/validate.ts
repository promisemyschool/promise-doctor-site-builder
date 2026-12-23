/**
 * Server-side checks for what the builder saves. Pure (no React, no CSS) so the API can run
 * the same rules the editor is built from. Unlike the render-time schemas, which quietly fall
 * back to defaults, these report problems so bad data is rejected instead of stored.
 */
import { SECTION_FIELDS, ANIMATION_OPTIONS, type FieldDef } from './section-fields';
import { SECTION_BACKGROUNDS } from './section-style';
import { CARDIO_LAYOUTS, SPECIALITY_LAYOUTS } from './types';
import { isLocalizedText } from './localized-text';
import { isSafeMediaUrl } from './media';
import { isRevealStyle } from './reveal';
import { HERO_DISPLAYS } from './validators';
import { normalizeSectionType } from './section-type';
import type { SectionType } from './types';

export type ValidationResult = { ok: boolean; errors: string[] };

const MAX_SECTION_BYTES = 512 * 1024;
const MAX_THEME_BYTES = 64 * 1024;
const MAX_DEPTH = 8;
const MAX_LIST = 100;
const MAX_TEXT = 2_000;
const MAX_LONG_TEXT = 20_000;

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);

function depthOf(v: unknown, d = 0): number {
  if (d > MAX_DEPTH) return d;
  if (Array.isArray(v)) return v.reduce<number>((m, x) => Math.max(m, depthOf(x, d + 1)), d);
  if (isObj(v)) return Object.values(v).reduce<number>((m, x) => Math.max(m, depthOf(x, d + 1)), d);
  return d;
}

function jsonSize(v: unknown): number {
  try {
    return JSON.stringify(v)?.length ?? 0;
  } catch {
    return Infinity;
  }
}

/** A link a visitor can follow: http(s), mailto, tel, #anchor, or a site path. Never script/data URLs. */
export function isSafeLink(value: string): boolean {
  const v = value.trim();
  if (!v) return true;
  if (v.startsWith('#')) return true;
  if (v.startsWith('//')) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return /^(https?:|mailto:|tel:)/i.test(v);
  return !/[\u0000-\u001f]/.test(v);
}

function isHttpUrl(value: string): boolean {
  const v = value.trim();
  if (!v) return true;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isCssColor(value: string): boolean {
  return (
    /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value) ||
    /^(rgb|hsl)a?\(\s*[\d.]+%?\s*[, ]\s*[\d.]+%?\s*[, ]\s*[\d.]+%?\s*([,/]\s*[\d.]+%?\s*)?\)$/i.test(value)
  );
}

class Collector {
  errors: string[] = [];
  constructor(private prefix: string) {}
  add(path: string, message: string) {
    if (this.errors.length < 50) this.errors.push(`${this.prefix}${path}: ${message}`);
  }
}

function checkText(c: Collector, path: string, v: unknown, max: number) {
  const one = (s: unknown, p: string) => {
    if (typeof s !== 'string') return c.add(p, 'must be text');
    if (s.length > max) c.add(p, `is too long (max ${max} characters)`);
  };
  if (typeof v === 'string') return one(v, path);
  if (isLocalizedText(v)) {
    one(v.en, `${path}.en`);
    if (v.bn !== undefined) one(v.bn, `${path}.bn`);
    return;
  }
  c.add(path, 'must be text');
}

function checkField(c: Collector, path: string, field: FieldDef, v: unknown) {
  if (v === undefined || v === null) return;
  switch (field.kind) {
    case 'text':
      return checkText(c, path, v, MAX_TEXT);
    case 'textarea':
      return checkText(c, path, v, MAX_LONG_TEXT);
    case 'url':
      if (typeof v !== 'string' || !isHttpUrl(v)) c.add(path, 'must be an http(s) link');
      return;
    case 'href':
      if (typeof v !== 'string' || !isSafeLink(v)) c.add(path, 'is not a safe link');
      return;
    case 'image':
      if (typeof v !== 'string' || (v !== '' && !isSafeMediaUrl(v))) c.add(path, 'is not a usable image link');
      return;
    case 'color':
      if (typeof v !== 'string' || !isCssColor(v)) c.add(path, 'must be a colour');
      return;
    case 'number':
      if (!(typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))))
        c.add(path, 'must be a number');
      return;
    case 'boolean':
      if (typeof v !== 'boolean') c.add(path, 'must be true or false');
      return;
    case 'select':
      if (typeof v !== 'string' || !field.options.some(([id]) => id === v)) c.add(path, 'is not an allowed option');
      return;
    case 'stringList':
      if (!Array.isArray(v)) return c.add(path, 'must be a list');
      if (v.length > MAX_LIST) c.add(path, `has too many entries (max ${MAX_LIST})`);
      v.forEach((s, i) => {
        if (typeof s !== 'string' || s.length > 500) c.add(`${path}[${i}]`, 'must be short text');
      });
      return;
    case 'list': {
      if (!Array.isArray(v)) return c.add(path, 'must be a list');
      const max = field.max ?? MAX_LIST;
      if (v.length > max) c.add(path, `has too many items (max ${max})`);
      v.slice(0, max).forEach((item, i) => {
        if (!isObj(item)) return c.add(`${path}[${i}]`, 'must be an object');
        for (const sub of field.itemFields) checkField(c, `${path}[${i}].${sub.key}`, sub, item[sub.key]);
      });
      return;
    }
    default:
      return;
  }
}

const oneOf = (c: Collector, path: string, v: unknown, allowed: readonly string[]) => {
  if (v === undefined) return;
  if (typeof v !== 'string' || !allowed.includes(v)) c.add(path, `must be one of ${allowed.join(', ')}`);
};

const range = (c: Collector, path: string, v: unknown, min: number, max: number) => {
  if (v === undefined) return;
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  if (!Number.isFinite(n) || n < min || n > max) c.add(path, `must be a number from ${min} to ${max}`);
};

const POSITIONS = ['left', 'center', 'right'] as const;
const IMAGE: FieldDef = { key: 'image', kind: 'image' };
const HREF: FieldDef = { key: 'href', kind: 'href' };
const TEXT: FieldDef = { key: 'text', kind: 'text' };

function checkLook(c: Collector, path: string, o: Record<string, unknown>) {
  oneOf(c, `${path}.height`, o.height, ['medium', 'large', 'full']);
  oneOf(c, `${path}.overlay`, o.overlay, ['none', 'light', 'dark', 'brand']);
  range(c, `${path}.overlayOpacity`, o.overlayOpacity, 0, 80);
}

function checkHero(c: Collector, d: Record<string, unknown>) {
  oneOf(c, 'display', d.display, HERO_DISPLAYS);
  oneOf(c, 'imageMode', d.imageMode, ['single', 'carousel']);
  if (d.slides !== undefined) {
    if (!Array.isArray(d.slides)) c.add('slides', 'must be a list');
    else {
      if (d.slides.length > 6) c.add('slides', 'has too many slides (max 6)');
      d.slides.slice(0, 6).forEach((s, i) => {
        const p = `slides[${i}]`;
        if (!isObj(s)) return c.add(p, 'must be an object');
        checkField(c, `${p}.imageUrl`, IMAGE, s.imageUrl);
        checkField(c, `${p}.mobileImageUrl`, IMAGE, s.mobileImageUrl);
        for (const k of ['alt', 'eyebrow', 'headline', 'subheadline', 'primaryCtaLabel', 'secondaryCtaLabel'])
          checkField(c, `${p}.${k}`, TEXT, s[k]);
        checkField(c, `${p}.primaryCtaHref`, HREF, s.primaryCtaHref);
        checkField(c, `${p}.secondaryCtaHref`, HREF, s.secondaryCtaHref);
        oneOf(c, `${p}.textPosition`, s.textPosition, POSITIONS);
      });
    }
  }
  if (d.images !== undefined) {
    if (!Array.isArray(d.images)) c.add('images', 'must be a list');
    else d.images.slice(0, 20).forEach((im, i) => isObj(im) && checkField(c, `images[${i}].url`, IMAGE, im.url));
  }
  if (d.banner !== undefined) {
    if (!isObj(d.banner)) c.add('banner', 'must be an object');
    else {
      const b = d.banner;
      checkField(c, 'banner.imageUrl', IMAGE, b.imageUrl);
      checkField(c, 'banner.mobileImageUrl', IMAGE, b.mobileImageUrl);
      checkField(c, 'banner.alt', TEXT, b.alt);
      checkLook(c, 'banner', b);
      oneOf(c, 'banner.textPosition', b.textPosition, POSITIONS);
      if (b.focalPoint !== undefined) {
        if (!isObj(b.focalPoint)) c.add('banner.focalPoint', 'must be an object');
        else {
          range(c, 'banner.focalPoint.x', b.focalPoint.x, 0, 100);
          range(c, 'banner.focalPoint.y', b.focalPoint.y, 0, 100);
        }
      }
    }
  }
  if (d.carousel !== undefined) {
    if (!isObj(d.carousel)) c.add('carousel', 'must be an object');
    else {
      const k = d.carousel;
      for (const f of ['autoplay', 'showArrows', 'showDots', 'pauseOnHover', 'loop'])
        if (k[f] !== undefined && typeof k[f] !== 'boolean') c.add(`carousel.${f}`, 'must be true or false');
      range(c, 'carousel.interval', k.interval, 3, 10);
      oneOf(c, 'carousel.transition', k.transition, ['fade', 'slide', 'zoom', 'kenburns']);
      checkLook(c, 'carousel', k);
    }
  }
}

function checkStyle(c: Collector, style: unknown) {
  if (style === undefined) return;
  if (!isObj(style)) return c.add('style', 'must be an object');
  oneOf(c, 'style.background', style.background, SECTION_BACKGROUNDS);
  oneOf(c, 'style.align', style.align, ['left', 'center']);
  oneOf(c, 'style.spacing', style.spacing, ['compact', 'normal', 'roomy']);
  oneOf(c, 'style.animation', style.animation, ANIMATION_OPTIONS.map(([id]) => id));
  if (style.showTitle !== undefined && typeof style.showTitle !== 'boolean')
    c.add('style.showTitle', 'must be true or false');
  checkField(c, 'style.backgroundImageUrl', IMAGE, style.backgroundImageUrl);
  if (style.anchorId !== undefined && (typeof style.anchorId !== 'string' || style.anchorId.length > 64))
    c.add('style.anchorId', 'must be short text');
}

export function validateSectionData(type: string, data: unknown): ValidationResult {
  const mapped = normalizeSectionType(type) as SectionType | null;
  const c = new Collector(`${type}.`);
  if (!mapped) {
    c.add('type', 'is not a known section type');
    return { ok: false, errors: c.errors };
  }
  if (!isObj(data)) {
    c.add('data', 'must be an object');
    return { ok: false, errors: c.errors };
  }
  if (jsonSize(data) > MAX_SECTION_BYTES) c.add('data', 'is too large');
  else if (depthOf(data) > MAX_DEPTH) c.add('data', 'is nested too deeply');
  else {
    for (const group of SECTION_FIELDS[mapped])
      for (const field of group.fields) {
        if (field.kind === 'custom') continue;
        checkField(c, field.key, field, data[field.key]);
      }
    if (mapped === 'hero') checkHero(c, data);
    else checkStyle(c, data.style);
  }
  return { ok: c.errors.length === 0, errors: c.errors };
}

const THEME_COLOR_KEYS = [
  'primaryColor',
  'secondaryColor',
  'accentColor',
  'backgroundColor',
  'surfaceColor',
  'textColor',
  'mutedTextColor',
];
const LAYOUTS = ['split-hero', 'centered-hero', 'editorial', 'overlay-hero', 'minimal', 'bold-bands', 'signature', ...CARDIO_LAYOUTS, ...SPECIALITY_LAYOUTS];

export function validateTheme(theme: unknown): ValidationResult {
  const c = new Collector('theme.');
  if (!isObj(theme)) {
    c.add('', 'must be an object');
    return { ok: false, errors: c.errors.map((e) => e.replace('theme.: ', 'theme ')) };
  }
  if (jsonSize(theme) > MAX_THEME_BYTES) c.add('', 'is too large');
  else if (depthOf(theme) > MAX_DEPTH) c.add('', 'is nested too deeply');
  else {
    const colorField: FieldDef = { key: 'c', kind: 'color' };
    for (const k of THEME_COLOR_KEYS) checkField(c, k, colorField, theme[k]);
    // Older themes stored colours under `colors`.
    if (theme.colors !== undefined) {
      if (!isObj(theme.colors)) c.add('colors', 'must be an object');
      else for (const [k, v] of Object.entries(theme.colors)) checkField(c, `colors.${k}`, colorField, v);
    }
    for (const k of ['fontHeading', 'fontBody'])
      if (theme[k] !== undefined && (typeof theme[k] !== 'string' || (theme[k] as string).length > 300))
        c.add(k, 'must be a font name');
    if (theme.borderRadius !== undefined && (typeof theme.borderRadius !== 'string' || !/^\d{1,3}(\.\d+)?(px|rem|%)?$/.test(theme.borderRadius)))
      c.add('borderRadius', 'must be a size such as 16px');
    oneOf(c, 'layoutStyle', theme.layoutStyle, LAYOUTS);
    oneOf(c, 'loadAnimation', theme.loadAnimation, ['none', 'fade', 'rise', 'scale']);
    const r = theme.revealAnimation;
    if (r !== undefined) {
      if (!isObj(r)) c.add('revealAnimation', 'must be an object');
      else {
        if (r.style !== undefined && !isRevealStyle(r.style)) c.add('revealAnimation.style', 'is not an allowed style');
        oneOf(c, 'revealAnimation.duration', r.duration, ['fast', 'normal', 'slow']);
        oneOf(c, 'revealAnimation.easing', r.easing, ['ease-out', 'spring']);
        for (const f of ['stagger', 'once'])
          if (r[f] !== undefined && typeof r[f] !== 'boolean') c.add(`revealAnimation.${f}`, 'must be true or false');
      }
    }
    const ch = theme.chrome;
    if (ch !== undefined) {
      if (!isObj(ch)) c.add('chrome', 'must be an object');
      else {
        for (const f of ['showHeaderCta', 'showFooterSocial'])
          if (ch[f] !== undefined && typeof ch[f] !== 'boolean') c.add(`chrome.${f}`, 'must be true or false');
        checkText(c, 'chrome.headerCtaLabel', ch.headerCtaLabel ?? '', 200);
        checkText(c, 'chrome.footerText', ch.footerText ?? '', 500);
        checkText(c, 'chrome.footerDisclaimer', ch.footerDisclaimer ?? '', 2_000);
        checkField(c, 'chrome.headerCtaHref', HREF, ch.headerCtaHref);
      }
    }
  }
  return { ok: c.errors.length === 0, errors: c.errors };
}
