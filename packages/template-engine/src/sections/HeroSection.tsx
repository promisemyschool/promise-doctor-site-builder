import type { LayoutStyle } from '../types';
import { heroSchema } from '../validators';
import { getSpecialtyMedia, isSafeMediaUrl } from '../media';
import { normalizeLocale, ui, type SiteLocale } from '../i18n';
import { sectionHashForHref, withLang } from '../href';
import { HeroCarousel, type HeroSlide } from './HeroCarousel';
import { resolveHeroDisplay, resolveHeroSlides } from '../hero-model';

const DEFAULTS = {
  primaryCtaLabel: 'Book appointment',
  secondaryCtaLabel: 'About the doctor',
};

/** Doctor's own text wins; the built-in translated copy fills empty or untouched defaults. */
function pickLabel(value: unknown, fallback: string, untouchedDefault?: string) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text || text === untouchedDefault) return fallback;
  return text;
}

/** Visible letters in the longest word, so CSS can size a name to fit without splitting it. */
function longestWord(text: string) {
  const letters = text.split(/\s+/).map((word) => [...word.replace(/\p{M}/gu, '')].length);
  return Math.max(6, ...letters);
}

type CopyOverrides = {
  eyebrow?: string;
  headline?: string;
  subheadline?: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
};

export function HeroSection({
  data,
  layoutStyle = 'split-hero',
  specialty,
  locale,
  demoSlug,
  isPreview = false,
}: {
  data: unknown;
  layoutStyle?: LayoutStyle;
  specialty?: string | null;
  locale?: SiteLocale | string | null;
  demoSlug?: string | null;
  isPreview?: boolean;
}) {
  const d = heroSchema.parse(data ?? {});
  const media = getSpecialtyMedia(specialty);
  const loc = normalizeLocale(locale);
  const copy = ui(loc);
  const display = resolveHeroDisplay(d, layoutStyle);
  const portrait = isSafeMediaUrl(d.imageUrl) ? d.imageUrl : media.portrait;
  const qualifications =
    typeof d.qualifications === 'string' && d.qualifications
      ? d.qualifications
      : 'MBBS, specialist postgraduate training';
  const designation =
    typeof d.designation === 'string' && d.designation
      ? d.designation
      : d.eyebrow;
  const institution =
    typeof d.institution === 'string' ? d.institution : '';
  const phone = typeof d.phone === 'string' ? d.phone : '';
  // Only what the doctor actually entered: no made-up chamber or hours here.
  const facts = [
    { label: copy.chamber, value: String(d.chamberName || '') },
    { label: copy.visitingHours, value: String(d.chamberHours || '') },
    {
      label: copy.callForSerial,
      value: phone,
      href: `tel:${phone.replace(/[^\d+]/g, '')}`,
    },
  ].filter((fact) => fact.value);
  const factsBlock =
    facts.length ? (
      <dl className="ds-hero-facts">
        {facts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.href ? <a href={fact.href}>{fact.value}</a> : fact.value}</dd>
          </div>
        ))}
      </dl>
    ) : null;
  const safeUrl = (url: unknown) =>
    typeof url === 'string' && isSafeMediaUrl(url) ? url : '';

  const renderCopy = (o: CopyOverrides = {}, asHeading = true) => {
    const eyebrow = o.eyebrow || d.eyebrow;
    const headline = o.headline || d.headline;
    const sub = o.subheadline || d.subheadline;
    const primaryLabel = pickLabel(
      o.primaryCtaLabel || d.primaryCtaLabel,
      copy.book,
      loc === 'bn' ? DEFAULTS.primaryCtaLabel : undefined,
    );
    const primaryHref = o.primaryCtaHref || d.primaryCtaHref || '#appointment';
    const secondaryHref = o.secondaryCtaHref || d.secondaryCtaHref;
    const secondaryLabel = pickLabel(
      o.secondaryCtaLabel || d.secondaryCtaLabel,
      copy.about,
      loc === 'bn' ? DEFAULTS.secondaryCtaLabel : undefined,
    );
    return (
      <div
        className="ds-hero-copy"
        style={{ ['--ds-longest' as string]: longestWord(headline) }}
      >
        {eyebrow ? (
          <span className="ds-pill">
            {eyebrow}
          </span>
        ) : null}
        {asHeading ? <h1>{headline}</h1> : <p className="ds-hero-title">{headline}</p>}
        <strong>{qualifications}</strong>
        <div className="ds-job">
          <div>
            {designation}
            {institution ? (
              <>
                <br />
                {institution}
              </>
            ) : null}
          </div>
        </div>
        <p>{sub}</p>
        <div className="ds-hero-actions">
          <a className="ds-btn" href={primaryHref}>
            {primaryLabel}
          </a>
          {phone && d.showCallButton ? (
            <a className="ds-outline" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
              {pickLabel(d.callLabel, copy.call)}
            </a>
          ) : !phone ? (
            <a
              className="ds-outline"
              href={
                sectionHashForHref(secondaryHref || '/about') ||
                withLang(secondaryHref || '#profile', loc, demoSlug)
              }
            >
              {secondaryLabel}
            </a>
          ) : null}
          {d.showClinicsButton ? (
            <a className="ds-outline" href="#chambers">
              {pickLabel(d.clinicsLabel, copy.viewClinics)}
            </a>
          ) : null}
        </div>
      </div>
    );
  };

  /* Full-width banner and carousel share the media-hero look. */
  if (display === 'banner' || display === 'carousel') {
    const banner = d.banner;
    const carousel = d.carousel;
    const fallbackImage = safeUrl(d.imageUrl) || media.hero;
    const view = display === 'carousel' ? carousel : banner;
    const overlay = view?.overlay ?? 'brand';
    const opacity = view?.overlayOpacity ?? 55;
    const height = view?.height ?? 'large';
    const tone = overlay === 'light' ? 'light' : 'dark';
    const shadeStyle = {
      ['--ds-hero-shade-opacity' as string]: String(opacity / 100),
    };

    if (display === 'banner') {
      const image = safeUrl(banner?.imageUrl) || fallbackImage;
      const mobile = safeUrl(banner?.mobileImageUrl);
      const focal = banner?.focalPoint;
      return (
        <section
          className="ds-hero ds-hero-media ds-hero-banner"
          id="home"
          data-tone={tone}
          data-height={height}
          data-overlay={overlay}
          style={shadeStyle}
        >
          <picture>
            {mobile ? <source media="(max-width: 640px)" srcSet={mobile} /> : null}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="ds-hero-bg"
              src={image}
              alt={banner?.alt || d.imageAlt || media.portraitAlt}
              width={1600}
              height={900}
              fetchPriority="high"
              style={focal ? { objectPosition: `${focal.x}% ${focal.y}%` } : undefined}
            />
          </picture>
          <div className="ds-hero-shade" aria-hidden />
          <div className="ds-wrap ds-hero-media-inner">
            <div className="ds-hero-media-copy" data-position={banner?.textPosition ?? 'left'}>
              {renderCopy()}
            </div>
            {factsBlock}
          </div>
        </section>
      );
    }

    const rawSlides = resolveHeroSlides(d)
      .map((slide) => ({ ...slide, imageUrl: safeUrl(slide.imageUrl) }))
      .filter((slide) => slide.imageUrl)
      .slice(0, 6);
    const slides: HeroSlide[] = rawSlides.length
      ? rawSlides.map((slide, i) => ({
          imageUrl: slide.imageUrl,
          mobileImageUrl: safeUrl(slide.mobileImageUrl) || undefined,
          alt: slide.alt || d.imageAlt || media.portraitAlt,
          position: slide.textPosition ?? 'left',
          content: renderCopy(slide, i === 0),
        }))
      : [
          {
            imageUrl: fallbackImage,
            alt: d.imageAlt || media.portraitAlt,
            position: 'left',
            content: renderCopy(),
          },
        ];
    return (
      <HeroCarousel
        slides={slides}
        preview={isPreview}
        labels={{
          region: copy.heroCarousel,
          prev: copy.previousSlide,
          next: copy.nextSlide,
          pause: copy.pauseSlides,
          play: copy.playSlides,
        }}
        settings={{
          autoplay: carousel?.autoplay ?? true,
          interval: carousel?.interval ?? 5,
          transition: carousel?.transition ?? 'fade',
          showArrows: carousel?.showArrows ?? true,
          showDots: carousel?.showDots ?? true,
          pauseOnHover: carousel?.pauseOnHover ?? true,
          loop: carousel?.loop ?? true,
          height,
          overlayStyle: overlay,
          tone,
        }}
      />
    );
  }

  const copyBlock = renderCopy();

  return (
    <section className="ds-hero" id="home">
      <div className="ds-wrap ds-hero-inner">
        {copyBlock}
        <div className="ds-portrait">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={portrait}
            alt={d.imageAlt || media.portraitAlt}
            width={933}
            height={1400}
            style={
              portrait === media.portrait && media.portraitFocus
                ? { objectPosition: media.portraitFocus }
                : undefined
            }
            fetchPriority="high"
          />
        </div>
        {factsBlock}
      </div>
    </section>
  );
}
