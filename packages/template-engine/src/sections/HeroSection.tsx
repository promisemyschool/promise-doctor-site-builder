import type { LayoutStyle } from '../types';
import { heroSchema } from '../validators';
import { getSpecialtyMedia, isSafeMediaUrl, specialtyMediaKey } from '../media';
import { normalizeLocale, ui, type SiteLocale } from '../i18n';
import { sectionHashForHref, withLang } from '../href';
import { HeroCarousel, type HeroSlide } from './HeroCarousel';
import { resolveHeroDisplay, resolveHeroSlides } from '../hero-model';

function SpecialtyMark({ specialty }: { specialty?: string | null }) {
  const key = specialtyMediaKey(specialty);
  if (key === 'cardiology') {
    return (
      <svg className="ds-wave" viewBox="0 0 180 90" aria-hidden>
        <path
          d="M0 45H50L62 26L78 74L96 5L110 55L121 45H180"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
        />
      </svg>
    );
  }
  if (key === 'dermatology') {
    return (
      <svg className="ds-wave" viewBox="0 0 120 90" aria-hidden>
        <path
          d="M60 82C28 62 18 38 34 22c12-12 26-4 26 10 0-14 14-22 26-10 16 16 6 40-26 60Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
        />
      </svg>
    );
  }
  if (key === 'pediatrics') {
    return (
      <svg className="ds-wave" viewBox="0 0 120 90" aria-hidden>
        <circle cx="38" cy="36" r="16" fill="none" stroke="currentColor" strokeWidth="3" />
        <circle cx="82" cy="36" r="16" fill="none" stroke="currentColor" strokeWidth="3" />
        <path d="M28 78c8-16 56-16 64 0" fill="none" stroke="currentColor" strokeWidth="3" />
      </svg>
    );
  }
  if (key === 'gynecology') {
    return (
      <svg className="ds-wave" viewBox="0 0 120 90" aria-hidden>
        <circle cx="60" cy="38" r="20" fill="none" stroke="currentColor" strokeWidth="3" />
        <path d="M60 58v22M48 70h24" fill="none" stroke="currentColor" strokeWidth="3" />
      </svg>
    );
  }
  if (key === 'orthopedic') {
    return (
      <svg className="ds-wave" viewBox="0 0 120 90" aria-hidden>
        <path
          d="M28 18c10 8 10 18 0 26 10 8 10 18 0 26M92 18c-10 8-10 18 0 26-10 8-10 18 0 26M40 32h40M40 58h40"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
        />
      </svg>
    );
  }
  return (
    <svg className="ds-wave" viewBox="0 0 120 90" aria-hidden>
      <rect x="28" y="18" width="64" height="54" rx="8" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M42 36h36M42 48h24M42 60h30" fill="none" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}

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
  const chamberName =
    typeof d.chamberName === 'string' && d.chamberName
      ? d.chamberName
      : 'Main chamber';
  const chamberHours =
    typeof d.chamberHours === 'string' && d.chamberHours
      ? d.chamberHours
      : '5:00 PM – 9:00 PM';
  const phone = typeof d.phone === 'string' ? d.phone : '';
  const layout = layoutStyle || 'split-hero';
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
      <div className="ds-hero-copy">
        {eyebrow ? (
          <span className="ds-pill">
            <span aria-hidden>◉</span>
            {eyebrow}
          </span>
        ) : null}
        {asHeading ? <h1>{headline}</h1> : <p className="ds-hero-title">{headline}</p>}
        <strong>{qualifications}</strong>
        <div className="ds-job">
          <span className="ds-icon" aria-hidden>
            ⌂
          </span>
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

  const portraitBlock = (
    <div className="ds-portrait">
      <div className="ds-ring">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={portrait}
          alt={d.imageAlt || media.portraitAlt}
          width={640}
          height={610}
          fetchPriority="high"
        />
      </div>
      <a className="ds-float" href="#chambers">
        <span className="ds-icon" aria-hidden>
          ◷
        </span>
        <span>
          <small>{chamberName}</small>
          <b>{chamberHours}</b>
        </span>
      </a>
      <SpecialtyMark specialty={specialty} />
    </div>
  );

  if (layout === 'centered-hero' || layout === 'minimal') {
    return (
      <section className="ds-hero" id="home">
        <div className="ds-wrap ds-hero-inner">
          {portraitBlock}
          {copyBlock}
        </div>
      </section>
    );
  }

  return (
    <section className="ds-hero" id="home">
      <div className="ds-wrap ds-hero-inner">
        {copyBlock}
        {portraitBlock}
      </div>
    </section>
  );
}
