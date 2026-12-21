import type { SiteLocale } from './i18n';

/** A translatable value: plain strings stay English-only, objects carry both. */
export type LocalizedText = { en: string; bn?: string };

export function isLocalizedText(value: unknown): value is LocalizedText {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  const v = value as Record<string, unknown>;
  return (
    typeof v.en === 'string' &&
    keys.every((k) => k === 'en' || k === 'bn') &&
    (v.bn === undefined || typeof v.bn === 'string')
  );
}

/**
 * Picks the visitor's language: the doctor's Bangla text, else their English text
 * (which the built-in phrase dictionary may then translate), as `fallbackBn` decides.
 */
export function pickLocalized(
  value: unknown,
  locale: SiteLocale,
  fallbackBn: (en: string) => string = (en) => en,
): string {
  if (typeof value === 'string') return value;
  if (!isLocalizedText(value)) return '';
  if (locale === 'bn') {
    return value.bn?.trim() ? value.bn : fallbackBn(value.en);
  }
  return value.en;
}

/** Replaces every {en, bn} object in a data tree with the string for `locale`. */
export function resolveLocalized<T>(
  value: T,
  locale: SiteLocale,
  fallbackBn?: (en: string) => string,
): T {
  if (isLocalizedText(value)) {
    return pickLocalized(value, locale, fallbackBn) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => resolveLocalized(item, locale, fallbackBn)) as T;
  }
  if (value && typeof value === 'object') {
    const next: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      next[k] = resolveLocalized(v, locale, fallbackBn);
    }
    return next as T;
  }
  return value;
}

/** Sets one language of a field, collapsing back to a plain string when no Bangla is set. */
export function setLocalized(
  current: unknown,
  locale: SiteLocale,
  text: string,
): string | LocalizedText {
  const en = isLocalizedText(current) ? current.en : typeof current === 'string' ? current : '';
  const bn = isLocalizedText(current) ? current.bn : undefined;
  if (locale === 'en') return bn ? { en: text, bn } : text;
  return text.trim() ? { en, bn: text } : en;
}
