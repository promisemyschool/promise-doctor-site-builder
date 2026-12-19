import type { LayoutStyle } from '../types';
import { heroSchema } from '../validators';
import { getSpecialtyMedia, isSafeMediaUrl, specialtyMediaKey } from '../media';
import { normalizeLocale, ui, type SiteLocale } from '../i18n';
import { sectionHashForHref, withLang } from '../href';
import { HeroCarousel } from './HeroCarousel';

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

export function HeroSection({
  data,
  layoutStyle = 'split-hero',
  specialty,
  locale,
  demoSlug,
}: {
  data: unknown;
  layoutStyle?: LayoutStyle;
  specialty?: string | null;
  locale?: SiteLocale | string | null;
  demoSlug?: string | null;
}) {
  const d = heroSchema.parse(data ?? {});
  const media = getSpecialtyMedia(specialty);
  const loc = normalizeLocale(locale);
  const copy = ui(loc);
  const portrait = isSafeMediaUrl(d.imageUrl) ? d.imageUrl : media.portrait;
  const carouselSlides = (Array.isArray(d.images) ? d.images : [])
    .map((item) => {
      const slide = item as { url?: string; alt?: string };
      return {
        url: slide.url && isSafeMediaUrl(slide.url) ? slide.url : '',
        alt: slide.alt || d.imageAlt || media.portraitAlt,
      };
    })
    .filter((slide) => slide.url);
  const useCarousel = d.imageMode === 'carousel' && carouselSlides.length > 0;
  const heroImage = useCarousel ? carouselSlides[0].url : portrait;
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

  const copyBlock = (
    <div className="ds-hero-copy">
      {d.eyebrow ? (
        <span className="ds-pill">
          <span aria-hidden>◉</span>
          {d.eyebrow}
        </span>
      ) : null}
      <h1>{d.headline}</h1>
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
      <p>{d.subheadline}</p>
      <div className="ds-hero-actions">
        <a className="ds-btn" href={d.primaryCtaHref || '#appointment'}>
          {loc === 'bn' ? copy.book : d.primaryCtaLabel || copy.book}
        </a>
        {phone ? (
          <a className="ds-outline" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
            {copy.call}
          </a>
        ) : (
          <a
            className="ds-outline"
            href={
              sectionHashForHref(d.secondaryCtaHref || '/about') ||
              withLang(d.secondaryCtaHref || '#profile', loc, demoSlug)
            }
          >
            {loc === 'bn' ? copy.about : d.secondaryCtaLabel || copy.about}
          </a>
        )}
        <a className="ds-outline" href="#chambers">
          {copy.viewClinics}
        </a>
      </div>
    </div>
  );

  const portraitBlock = (
    <div className="ds-portrait">
      <div className="ds-ring">
        {useCarousel ? (
          <HeroCarousel
            slides={carouselSlides}
            variant={layout === 'overlay-hero' ? 'banner' : 'portrait'}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={portrait}
            alt={d.imageAlt || media.portraitAlt}
            width={640}
            height={610}
            fetchPriority="high"
          />
        )}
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

  if (layout === 'overlay-hero') {
    return (
      <section
        className="ds-hero"
        id="home"
        style={{
          backgroundImage: `linear-gradient(90deg, color-mix(in srgb, var(--ds-secondary) 82%, transparent), color-mix(in srgb, var(--ds-primary) 38%, transparent)), url(${heroImage || media.hero})`,
        }}
      >
        <div className="ds-wrap ds-hero-inner">
          {copyBlock}
          {portraitBlock}
        </div>
      </section>
    );
  }

  if (layout === 'centered-hero') {
    return (
      <section className="ds-hero" id="home">
        <div className="ds-wrap ds-hero-inner">
          {portraitBlock}
          {copyBlock}
        </div>
      </section>
    );
  }

  if (layout === 'minimal') {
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
