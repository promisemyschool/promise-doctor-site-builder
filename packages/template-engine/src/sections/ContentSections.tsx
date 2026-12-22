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
import { normalizeLocale, pickText, ui, type SiteLocale } from '../i18n';
import { withLang } from '../href';
import { formatPostDate } from '../display';
import { isSafeMediaUrl } from '../media';
import { chamberMapEmbedSrc, chamberMapLink, chamberMapQuery } from '../maps';

export function DoctorProfileSection({
  data,
  locale,
}: {
  data: unknown;
  locale?: SiteLocale | string | null;
}) {
  const d = doctorProfileSchema.parse(data ?? {});
  const copy = ui(normalizeLocale(locale));
  return (
    <SectionShell id="profile" tone="surface">
      <div
        style={{
          display: 'grid',
          gap: '2rem',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            borderRadius: 'var(--ds-radius)',
            overflow: 'hidden',
            aspectRatio: '4 / 5',
            background: 'color-mix(in srgb, var(--ds-primary) 12%, #fff)',
            maxWidth: '360px',
          }}
        >
          {d.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={d.photoUrl}
              alt={d.name}
              loading="lazy"
              decoding="async"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : null}
        </div>
        <div>
          <p
            style={{
              color: 'var(--ds-primary)',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              fontSize: '0.75rem',
              margin: 0,
            }}
          >
            {pickText(d.aboutLabel, copy.aboutTheDoctor)}
          </p>
          <h2
            style={{
              fontFamily: 'var(--ds-heading-font)',
              fontSize: 'clamp(1.7rem, 2.5vw, 2.3rem)',
              margin: '0.5rem 0 0',
            }}
          >
            {d.name}
          </h2>
          <p style={{ color: 'var(--ds-muted)', margin: '0.35rem 0 0' }}>
            {d.title}
            {d.yearsExperience
              ? ` · ${d.yearsExperience}+ ${copy.yearsExperience}`
              : ''}
          </p>
          <p
            style={{
              marginTop: '1.1rem',
              lineHeight: 1.7,
              color: 'var(--ds-text)',
              maxWidth: '38rem',
            }}
          >
            {d.bio}
          </p>
          {d.languages?.length ? (
            <p style={{ marginTop: '1rem', color: 'var(--ds-muted)' }}>
              {pickText(d.languagesLabel, copy.languages)}: {d.languages.join(', ')}
            </p>
          ) : null}
          {d.highlights?.length ? (
            <ul
              style={{
                margin: '1.25rem 0 0',
                padding: 0,
                listStyle: 'none',
                display: 'grid',
                gap: '0.5rem',
              }}
            >
              {d.highlights.map((h) => (
                <li
                  key={h}
                  style={{
                    display: 'flex',
                    gap: '0.55rem',
                    alignItems: 'flex-start',
                  }}
                >
                  <span style={{ color: 'var(--ds-primary)' }}>●</span>
                  <span>{h}</span>
                </li>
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
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          {d.items.length ? (
            <div style={{ display: 'grid', gap: '0.85rem' }}>
              {d.items.map((item, i) => (
                <div
                  key={`${item.degree}-${i}`}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr auto',
                    gap: '1rem',
                    padding: '1rem 1.15rem',
                    borderRadius: 'var(--ds-radius)',
                    background: 'var(--ds-surface)',
                    border:
                      '1px solid color-mix(in srgb, var(--ds-primary) 10%, transparent)',
                  }}
                >
                  <div>
                    <strong>{item.degree}</strong>
                    <p style={{ margin: '0.25rem 0 0', color: 'var(--ds-muted)' }}>
                      {item.institution}
                    </p>
                  </div>
                  <span style={{ color: 'var(--ds-muted)', fontSize: '0.9rem' }}>
                    {item.year}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
          {d.achievements.length ? (
            <ul
              style={{
                margin: 0,
                padding: 0,
                listStyle: 'none',
                display: 'grid',
                gap: '0.55rem',
              }}
            >
              {d.achievements.map((item) => (
                <li
                  key={item}
                  style={{ display: 'flex', gap: '0.55rem', alignItems: 'flex-start' }}
                >
                  <span style={{ color: 'var(--ds-primary)' }}>●</span>
                  <span>{item}</span>
                </li>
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
      <div style={{ display: 'grid', gap: '1rem' }}>
        {d.items.map((item, i) => (
          <article
            key={`${item.role}-${i}`}
            style={{
              padding: '1.25rem 1.35rem',
              borderLeft: '3px solid var(--ds-primary)',
              background: 'var(--ds-surface)',
              borderRadius: '0 var(--ds-radius) var(--ds-radius) 0',
            }}
          >
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{item.role}</h3>
            <p style={{ margin: '0.25rem 0 0', color: 'var(--ds-muted)' }}>
              {item.organization}
              {item.period ? ` · ${item.period}` : ''}
            </p>
            {item.description ? (
              <p style={{ margin: '0.75rem 0 0', lineHeight: 1.6 }}>
                {item.description}
              </p>
            ) : null}
          </article>
        ))}
      </div>
    </SectionShell>
  );
}

export function SpecialtiesSection({ data }: { data: unknown }) {
  const d = specialtiesSchema.parse(data ?? {});
  return (
    <SectionShell id="specialties">
      <SectionHeading title={d.title} />
      <div
        style={{
          display: 'grid',
          gap: '1rem',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        }}
      >
        {d.items.map((item, i) => (
          <div
            key={`${item.name}-${i}`}
            style={{
              padding: '1.35rem',
              borderRadius: 'var(--ds-radius)',
              background: 'var(--ds-surface)',
              border:
                '1px solid color-mix(in srgb, var(--ds-primary) 12%, transparent)',
            }}
          >
            <h3
              style={{
                margin: 0,
                fontFamily: 'var(--ds-heading-font)',
                fontSize: '1.15rem',
              }}
            >
              {item.name}
            </h3>
            <p
              style={{
                margin: '0.55rem 0 0',
                color: 'var(--ds-muted)',
                lineHeight: 1.55,
              }}
            >
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </SectionShell>
  );
}

export function ServicesSection({ data }: { data: unknown }) {
  const d = servicesSchema.parse(data ?? {});
  return (
    <SectionShell id="services" tone="surface">
      <SectionHeading title={d.title} />
      <div className="ds-grid">
        {d.items.map((item, i) => (
          <div key={`${item.name}-${i}`} className="ds-card ds-service">
            <div className="ds-icon" aria-hidden>
              {['♥', '◉', '✚', '▣'][i % 4]}
            </div>
            <div>
              <h3>{item.name}</h3>
              <p>{item.description}</p>
              {item.duration ? (
                <p
                  style={{
                    margin: '0.35rem 0 0',
                    fontSize: '0.85rem',
                    color: 'var(--ds-muted)',
                  }}
                >
                  {item.duration}
                </p>
              ) : null}
            </div>
            {item.fee ? (
              <span style={{ fontWeight: 600, color: 'var(--ds-primary)' }}>
                {item.fee}
              </span>
            ) : null}
          </div>
        ))}
      </div>
    </SectionShell>
  );
}

export function HospitalAffiliationsSection({ data }: { data: unknown }) {
  const d = hospitalAffiliationsSchema.parse(data ?? {});
  return (
    <SectionShell id="hospitals">
      <SectionHeading title={d.title} />
      <div
        style={{
          display: 'grid',
          gap: '1rem',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        }}
      >
        {d.items.map((item, i) => (
          <div
            key={`${item.name}-${i}`}
            style={{
              padding: '1.25rem',
              borderRadius: 'var(--ds-radius)',
              background:
                'linear-gradient(160deg, color-mix(in srgb, var(--ds-primary) 8%, #fff), var(--ds-surface))',
            }}
          >
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{item.name}</h3>
            <p style={{ margin: '0.35rem 0 0', color: 'var(--ds-muted)' }}>
              {item.role}
            </p>
            <p style={{ margin: '0.2rem 0 0', color: 'var(--ds-muted)' }}>
              {item.location}
            </p>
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
      <SectionHeading title={d.title} />
      <div className="ds-grid two">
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
                  <span aria-hidden>◷</span>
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
      </div>
    </SectionShell>
  );
}

export function TestimonialsSection({ data }: { data: unknown }) {
  const d = testimonialsSchema.parse(data ?? {});
  return (
    <SectionShell id="testimonials">
      <SectionHeading title={d.title} />
      <div
        style={{
          display: 'grid',
          gap: '1rem',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        }}
      >
        {d.items.map((item, i) => (
          <blockquote
            key={`${item.author}-${i}`}
            style={{
              margin: 0,
              padding: '1.4rem',
              borderRadius: 'var(--ds-radius)',
              background: 'var(--ds-surface)',
              border:
                '1px solid color-mix(in srgb, var(--ds-primary) 10%, transparent)',
            }}
          >
            <p style={{ margin: 0, lineHeight: 1.65, fontSize: '1.02rem' }}>
              “{item.quote}”
            </p>
            <footer
              style={{
                marginTop: '1rem',
                color: 'var(--ds-muted)',
                fontSize: '0.9rem',
              }}
            >
              <strong style={{ color: 'var(--ds-text)' }}>{item.author}</strong>
              {item.role ? ` · ${item.role}` : ''}
            </footer>
          </blockquote>
        ))}
      </div>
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
      <SectionHeading title={d.title} />
      <div
        style={{
          display: 'grid',
          gap: '1rem',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        }}
      >
        {d.items.map((item, i) => (
          <article
            key={`${item.slug}-${i}`}
            style={{
              borderRadius: 'var(--ds-radius)',
              overflow: 'hidden',
              background: 'var(--ds-surface)',
              boxShadow: '0 8px 24px rgba(15, 23, 42, 0.04)',
            }}
          >
            <div
              style={{
                aspectRatio: '16 / 9',
                background: 'color-mix(in srgb, var(--ds-primary) 14%, #fff)',
              }}
            >
              {item.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.coverUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : null}
            </div>
            <div style={{ padding: '1.15rem 1.25rem 1.35rem' }}>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.8rem',
                  color: 'var(--ds-muted)',
                }}
              >
                {formatPostDate(item.publishedAt || '', locale)}
              </p>
              <h3
                style={{
                  margin: '0.4rem 0 0',
                  fontFamily: 'var(--ds-heading-font)',
                  fontSize: '1.15rem',
                }}
              >
                <A
                  href={withLang(`/blog/${item.slug}`, loc, demoSlug)}
                  style={{ textDecoration: 'none', color: 'inherit' }}
                >
                  {item.title}
                </A>
              </h3>
              <p
                style={{
                  margin: '0.5rem 0 0',
                  color: 'var(--ds-muted)',
                  lineHeight: 1.55,
                }}
              >
                {item.excerpt}
              </p>
            </div>
          </article>
        ))}
      </div>
    </SectionShell>
  );
}

export function FaqSection({ data }: { data: unknown }) {
  const d = faqSchema.parse(data ?? {});
  return (
    <SectionShell id="faq">
      <SectionHeading title={d.title} />
      <div style={{ display: 'grid', gap: '0.75rem', maxWidth: '48rem' }}>
        {d.items.map((item, i) => (
          <details
            key={`${item.question}-${i}`}
            style={{
              padding: '1rem 1.15rem',
              borderRadius: 'var(--ds-radius)',
              background: 'var(--ds-surface)',
              border:
                '1px solid color-mix(in srgb, var(--ds-primary) 10%, transparent)',
            }}
          >
            <summary
              style={{
                cursor: 'pointer',
                fontWeight: 600,
                listStyle: 'none',
              }}
            >
              {item.question}
            </summary>
            <p
              style={{
                margin: '0.75rem 0 0',
                color: 'var(--ds-muted)',
                lineHeight: 1.6,
              }}
            >
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </SectionShell>
  );
}

export function GallerySection({ data }: { data: unknown }) {
  const d = gallerySchema.parse(data ?? {});
  const animation = d.animation || 'fade';
  return (
    <SectionShell id="gallery" tone="surface">
      <SectionHeading title={d.title} />
      <div
        className="ds-gallery"
        data-animation={animation}
        style={{
          display: 'grid',
          gap: '0.75rem',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        }}
      >
        {d.items.length === 0 ? (
          <EmptyHint label="Gallery images will appear here." />
        ) : (
          d.items.map((item, i) => (
            <figure
              key={`${item.url}-${i}`}
              className="ds-gallery-item"
              style={{
                margin: 0,
                borderRadius: 'var(--ds-radius)',
                overflow: 'hidden',
                aspectRatio: '4 / 3',
                background: 'color-mix(in srgb, var(--ds-primary) 10%, #fff)',
                animationDelay: `${Math.min(i, 8) * 90}ms`,
              }}
            >
              {item.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.url}
                  alt={item.alt || item.caption || ''}
                  loading="lazy"
                  decoding="async"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : null}
            </figure>
          ))
        )}
      </div>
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
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1.25rem',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ maxWidth: '36rem' }}>
          <h2
            style={{
              margin: 0,
              fontFamily: 'var(--ds-heading-font)',
              fontSize: 'clamp(1.6rem, 2.5vw, 2.2rem)',
            }}
          >
            {d.headline}
          </h2>
          <p style={{ margin: '0.65rem 0 0', opacity: 0.9, lineHeight: 1.6 }}>
            {d.description}
          </p>
        </div>
        <PrimaryButton href={d.buttonHref} inverted>
          {d.buttonLabel}
        </PrimaryButton>
      </div>
    </SectionShell>
  );
}
