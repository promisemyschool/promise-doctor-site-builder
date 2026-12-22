import type { LayoutStyle } from './types';
import { heroSchema, type HeroDisplay } from './validators';

export type HeroData = ReturnType<typeof heroSchema.parse>;

export type HeroSlideModel = {
  imageUrl: string;
  mobileImageUrl: string;
  alt: string;
  eyebrow: string;
  headline: string;
  subheadline: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  textPosition?: 'left' | 'center' | 'right';
};

/**
 * Resolves the hero display mode. New data uses `display`; older data used
 * `imageMode` (single | carousel) with `images[]`, and the full-width look was
 * only reachable through the template's `overlay-hero` layout.
 */
export function resolveHeroDisplay(
  d: Pick<HeroData, 'display' | 'imageMode'>,
  layoutStyle?: LayoutStyle,
): HeroDisplay {
  if (d.display) return d.display;
  if (d.imageMode === 'carousel') return 'carousel';
  return layoutStyle === 'overlay-hero' ? 'banner' : 'portrait';
}

/** Slides from the new `slides` list, falling back to legacy `images`. */
export function resolveHeroSlides(d: HeroData): HeroSlideModel[] {
  const fromSlides = (Array.isArray(d.slides) ? d.slides : []).map((s) => ({
    imageUrl: s.imageUrl,
    mobileImageUrl: s.mobileImageUrl,
    alt: s.alt,
    eyebrow: s.eyebrow,
    headline: s.headline,
    subheadline: s.subheadline,
    primaryCtaLabel: s.primaryCtaLabel,
    primaryCtaHref: s.primaryCtaHref,
    secondaryCtaLabel: s.secondaryCtaLabel,
    secondaryCtaHref: s.secondaryCtaHref,
    textPosition: s.textPosition,
  }));
  if (fromSlides.length) return fromSlides;
  return (Array.isArray(d.images) ? d.images : []).map((i) => ({
    imageUrl: i.url,
    mobileImageUrl: '',
    alt: i.alt,
    eyebrow: '',
    headline: '',
    subheadline: '',
    primaryCtaLabel: '',
    primaryCtaHref: '',
    secondaryCtaLabel: '',
    secondaryCtaHref: '',
  }));
}

/** Data the editor should write: new keys only, legacy keys dropped. */
export function migrateHeroData(
  raw: Record<string, unknown>,
  layoutStyle?: LayoutStyle,
): Record<string, unknown> {
  const d = heroSchema.parse(raw);
  const { imageMode: _legacyMode, images: _legacyImages, ...rest } = raw;
  void _legacyMode;
  void _legacyImages;
  return {
    ...rest,
    display: resolveHeroDisplay(d, layoutStyle),
    slides: resolveHeroSlides(d),
  };
}
