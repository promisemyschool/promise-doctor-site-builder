import type { CSSProperties, ReactNode } from 'react';
import {
  chambersSchema,
  ctaSchema,
  doctorProfileSchema,
  experienceSchema,
  faqSchema,
  gallerySchema,
  hospitalAffiliationsSchema,
  qualificationsSchema,
  servicesSchema,
  specialtiesSchema,
  testimonialsSchema,
  blogPostsSchema,
} from '../validators';
import {
  EmptyHint,
  PrimaryButton,
  SectionHeading,
  SectionShell,
} from './shared';
import { Slider } from './Slider';
import { ClockIcon } from '../icons';
import { normalizeLocale, pickText, sliderLabels, ui, type SiteLocale } from '../i18n';
import { withLang } from '../href';
import { formatPostDate } from '../display';
import { isSafeMediaUrl } from '../media';
import { chamberMapEmbedSrc, chamberMapLink, chamberMapQuery } from '../maps';

export function DoctorProfileSection({
  data,
  locale,
  hidePhoto = false,
}: {
  data: unknown;
  locale?: SiteLocale | string | null;
  /** Set when the hero directly above already shows this same photo. */
  hidePhoto?: boolean;
}) {
  const d = doctorProfileSchema.parse(data ?? {});
  const copy = ui(normalizeLocale(locale));
  return (
    <SectionShell id="profile" tone="surface">
      <div className="ds-profile" data-photo={hidePhoto ? 'none' : undefined}>
        {hidePhoto ? null : (
          <div className="ds-profile-photo">
            {d.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={d.photoUrl} alt={d.name} loading="lazy" decoding="async" />
            ) : null}
          </div>
        )}
        <div className="ds-profile-intro">
          <p className="ds-kicker">{pickText(d.aboutLabel, copy.aboutTheDoctor)}</p>
          <h2>{d.name}</h2>
          <p className="ds-profile-title">
            {d.title}
            {d.yearsExperience
              ? ` · ${d.yearsExperience}+ ${copy.yearsExperience}`
              : ''}
          </p>
        </div>
        <div className="ds-profile-body">
          <p className="ds-profile-bio">{d.bio}</p>
          {d.languages?.length ? (
            <p className="ds-profile-langs">
              {pickText(d.languagesLabel, copy.languages)}: {d.languages.join(', ')}
            </p>
          ) : null}
          {d.highlights?.length ? (
            <ul className="ds-ticks">
              {d.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </SectionShell>
  );
}

export function QualificationsSection({ data }: { data: unknown }) {
  const d = qualificationsSchema.parse(data ?? {});
  return (
    <SectionShell id="qualifications">
      <SectionHeading title={d.title} />
      {d.items.length === 0 && d.achievements.length === 0 ? (
        <EmptyHint label="Education and achievements will appear here." />
      ) : (
        <div className="ds-quals">
          {d.items.length ? (
            <div className="ds-rows">
              {d.items.map((item, i) => (
                <div key={`${item.degree}-${i}`} className="ds-row">
                  <div>
                    <h3>{item.degree}</h3>
                    <p>{item.institution}</p>
                  </div>
                  <span className="ds-row-meta">{item.year}</span>
                </div>
              ))}
            </div>
          ) : null}
          {d.achievements.length ? (
            <ul className="ds-ticks">
              {d.achievements.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </SectionShell>
  );
}

export function ExperienceSection({ data }: { data: unknown }) {
  const d = experienceSchema.parse(data ?? {});
  return (
    <SectionShell id="experience" tone="muted">
      <SectionHeading title={d.title} />
      <div className="ds-rows">
        {d.items.map((item, i) => (
          <article key={`${item.role}-${i}`} className="ds-row">
            <div>
              <h3>{item.role}</h3>
              <p>{item.organization}</p>
              {item.description ? <p>{item.description}</p> : null}
            </div>
            {item.period ? <span className="ds-row-meta">{item.period}</span> : null}
          </article>
        ))}
      </div>
    </SectionShell>
  );
}

export function SpecialtiesSection({
  data,
  locale,
}: {
  data: unknown;
  locale?: SiteLocale | string | null;
}) {
  const d = specialtiesSchema.parse(data ?? {});
  return (
    <SectionShell id="specialties">
      <Slider
        kind="focus"
        label={d.title}
        labels={sliderLabels(locale)}
        heading={<SectionHeading title={d.title} />}
      >
        {d.items.map((item, i) => (
          <div key={`${item.name}-${i}`} className="ds-tile">
            <h3>{item.name}</h3>
            <p>{item.description}</p>
          </div>
        ))}
      </Slider>
    </SectionShell>
  );
}

export function ServicesSection({ data, locale }: { data: unknown; locale?: SiteLocale | string | null }) {
  const d = servicesSchema.parse(data ?? {});
  return (
    <SectionShell id="services" tone="surface">
      <Slider kind="services" label={d.title} labels={sliderLabels(locale)} heading={<SectionHeading title={d.title} />}>
        {d.items.map((item, i) => (
          <div key={`${item.name}-${i}`} className="ds-tile ds-service">
            <h3>{item.name}</h3>
            <p>{item.description}</p>
            {item.duration || item.fee ? (
              <p className="ds-service-meta">
                {item.duration}
                {item.fee ? <b>{item.fee}</b> : null}
              </p>
            ) : null}
          </div>
        ))}
      </Slider>
    </SectionShell>
  );
}

export function HospitalAffiliationsSection({ data }: { data: unknown }) {
  const d = hospitalAffiliationsSchema.parse(data ?? {});
  return (
    <SectionShell id="hospitals">
      <SectionHeading title={d.title} />
      <div className="ds-rows">
        {d.items.map((item, i) => (
          <div key={`${item.name}-${i}`} className="ds-row">
            <div>
              <h3>{item.name}</h3>
              <p>{item.role}</p>
            </div>
            {item.location ? <span className="ds-row-meta">{item.location}</span> : null}
          </div>
        ))}
      </div>
    </SectionShell>
  );
}

export function ChambersSection({
  data,
  locale,
  mapsEnabled = true,
  mapsApiKey,
}: {
  data: unknown;
  locale?: SiteLocale | string | null;
  mapsEnabled?: boolean;
  mapsApiKey?: string | null;
}) {
  const d = chambersSchema.parse(data ?? {});
  const copy = ui(normalizeLocale(locale));
  return (
    <SectionShell id="chambers" tone="muted">
      <Slider kind="chambers" label={d.title} labels={sliderLabels(locale)} heading={<SectionHeading title={d.title} />}>
        {d.items.map((item, i) => {
          const query = chamberMapQuery(item);
          const embed = mapsEnabled ? chamberMapEmbedSrc(query, mapsApiKey) : '';
          const link = chamberMapLink(query);
          return (
            <article key={`${item.name}-${i}`} className="ds-card">
              <h3>{item.name}</h3>
              <p>{item.address}</p>
              {item.room ? <p>{item.room}</p> : null}
              {item.schedule ? (
                <div className="ds-hours">
                  <ClockIcon />
                  <div>
                    {item.schedule}
                    <small>{copy.bangladeshTime}</small>
                  </div>
                </div>
              ) : null}
              {item.phone ? (
                <a className="ds-soft" href={`tel:${item.phone.replace(/[^\d+]/g, '')}`}>
                  {pickText(d.phoneLabel, copy.callForSerial)}: {item.phone}
                </a>
              ) : null}
              {embed ? (
                <div className="ds-map">
                  <iframe
                    title={`${item.name} map`}
                    src={embed}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                  />
                  {link ? (
                    <a href={link} target="_blank" rel="noreferrer">
                      {pickText(d.directionsLabel, copy.directions)}
                    </a>
                  ) : null}
                </div>
              ) : null}
            </article>
          );
        })}
      </Slider>
    </SectionShell>
  );
}

export function TestimonialsSection({
  data,
  locale,
}: {
  data: unknown;
  locale?: SiteLocale | string | null;
}) {
  const d = testimonialsSchema.parse(data ?? {});
  return (
    <SectionShell id="testimonials">
      <Slider
        kind="stories"
        label={d.title}
        labels={sliderLabels(locale)}
        heading={<SectionHeading title={d.title} />}
      >
        {d.items.map((item, i) => (
          <blockquote key={`${item.author}-${i}`} className="ds-tile ds-quote">
            <p>“{item.quote}”</p>
            <footer>
              <strong>{item.author}</strong>
              {item.role ? <span>{item.role}</span> : null}
            </footer>
          </blockquote>
        ))}
      </Slider>
    </SectionShell>
  );
}

export function BlogPostsSection({
  data,
  linkComponent: Link,
  locale,
  demoSlug,
}: {
  data: unknown;
  linkComponent?: React.ComponentType<{
    href: string;
    children: ReactNode;
    style?: CSSProperties;
  }>;
  locale?: SiteLocale | string | null;
  demoSlug?: string | null;
}) {
  const d = blogPostsSchema.parse(data ?? {});
  const A = Link || 'a';
  const loc = normalizeLocale(locale);
  return (
    <SectionShell id="blog" tone="muted">
      <Slider
        kind="posts"
        label={d.title}
        labels={sliderLabels(locale)}
        heading={<SectionHeading title={d.title} />}
      >
        {d.items.map((item, i) => (
          <article key={`${item.slug}-${i}`} className="ds-tile ds-post">
            <div className="ds-post-cover">
              {item.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.coverUrl} alt="" loading="lazy" decoding="async" />
              ) : null}
            </div>
            <div className="ds-post-body">
              <p className="ds-post-date">{formatPostDate(item.publishedAt || '', locale)}</p>
              <h3>
                <A
                  href={withLang(`/blog/${item.slug}`, loc, demoSlug)}
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  {item.title}
                </A>
              </h3>
              <p>{item.excerpt}</p>
            </div>
          </article>
        ))}
      </Slider>
    </SectionShell>
  );
}

export function FaqSection({ data }: { data: unknown }) {
  const d = faqSchema.parse(data ?? {});
  return (
    <SectionShell id="faq">
      <SectionHeading title={d.title} />
      <div className="ds-faq">
        {d.items.map((item, i) => (
          <details key={`${item.question}-${i}`}>
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </div>
    </SectionShell>
  );
}

export function GallerySection({
  data,
  locale,
}: {
  data: unknown;
  locale?: SiteLocale | string | null;
}) {
  const d = gallerySchema.parse(data ?? {});
  const animation = d.animation || 'fade';
  return (
    <SectionShell id="gallery" tone="surface">
      {d.items.length === 0 ? (
        <>
          <SectionHeading title={d.title} />
          <EmptyHint label="Gallery images will appear here." />
        </>
      ) : (
        <div className="ds-gallery" data-animation={animation}>
          <Slider
            kind="gallery"
            label={d.title}
            labels={sliderLabels(locale)}
            heading={<SectionHeading title={d.title} />}
          >
            {d.items.map((item, i) => (
              <figure key={`${item.url}-${i}`} className="ds-figure">
                <div
                  className="ds-gallery-item"
                  style={{ animationDelay: `${Math.min(i, 8) * 90}ms` }}
                >
                  {item.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.url}
                      alt={item.alt || item.caption || ''}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : null}
                </div>
                {item.caption ? <figcaption>{item.caption}</figcaption> : null}
              </figure>
            ))}
          </Slider>
        </div>
      )}
    </SectionShell>
  );
}

export function CtaSection({ data }: { data: unknown }) {
  const d = ctaSchema.parse(data ?? {});
  const bgUrl =
    d.ctaStyle === 'image' && isSafeMediaUrl(d.backgroundImageUrl)
      ? d.backgroundImageUrl
      : '';
  return (
    <SectionShell
      id="cta"
      tone={d.ctaStyle === 'card' ? 'surface' : 'band'}
      style={
        bgUrl
          ? {
              backgroundImage: `linear-gradient(color-mix(in srgb, var(--ds-secondary) 70%, transparent), color-mix(in srgb, var(--ds-secondary) 70%, transparent)), url(${JSON.stringify(bgUrl)})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : undefined
      }
    >
      <div className="ds-cta">
        <div>
          <h2>{d.headline}</h2>
          <p>{d.description}</p>
        </div>
        <PrimaryButton href={d.buttonHref} inverted>
          {d.buttonLabel}
        </PrimaryButton>
      </div>
    </SectionShell>
  );
}
