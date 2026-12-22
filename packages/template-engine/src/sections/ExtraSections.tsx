import { isProfileUrl } from '../display';
import {
  patientGuidesSchema,
  socialPlatformsSchema,
  videosSchema,
} from '../validators';
import { youtubeEmbedSrc, youtubeThumbSrc } from '../youtube';
import { withLang } from '../href';
import { normalizeLocale, pickText, ui, type SiteLocale } from '../i18n';
import type { LinkComponent } from '../types';
import { EmptyHint, SectionHeading, SectionShell } from './shared';

export function VideosSection({
  data,
  locale,
}: {
  data: unknown;
  locale?: SiteLocale | string | null;
}) {
  const d = videosSchema.parse(data ?? {});
  const copy = ui(normalizeLocale(locale));
  return (
    <SectionShell id="videos" tone="surface">
      <SectionHeading title={d.title} />
      {d.description ? (
        <p style={{ margin: '-0.4rem 0 1.2rem', color: 'var(--ds-muted)', maxWidth: '40rem' }}>
          {d.description}
        </p>
      ) : null}
      {d.items.length === 0 ? (
        <EmptyHint label="Add YouTube links in the page builder." />
      ) : (
        <div className="ds-video-grid">
          {d.items.map((item, index) => {
            const embed = youtubeEmbedSrc(item.youtubeUrl);
            const thumb = youtubeThumbSrc(item.youtubeUrl);
            return (
              <article key={`${item.title}-${index}`} className="ds-card ds-video-card">
                {embed ? (
                  <div className="ds-video-frame">
                    <iframe
                      src={embed}
                      title={item.title || 'Patient video'}
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumb} alt="" />
                ) : null}
                <div className="ds-video-meta">
                  {item.category ? <span>{item.category}</span> : null}
                  {item.duration ? <span>{item.duration}</span> : null}
                </div>
                <h3>{item.title}</h3>
              </article>
            );
          })}
        </div>
      )}
      {d.channelUrl ? (
        <p style={{ marginTop: '1.1rem' }}>
          <a href={d.channelUrl} target="_blank" rel="noreferrer">
            {pickText(d.channelLabel, copy.viewChannel)}
          </a>
        </p>
      ) : null}
    </SectionShell>
  );
}

export function PatientGuidesSection({
  data,
  locale,
  demoSlug,
  linkComponent,
}: {
  data: unknown;
  locale?: SiteLocale | string | null;
  demoSlug?: string | null;
  linkComponent?: LinkComponent;
}) {
  const d = patientGuidesSchema.parse(data ?? {});
  const loc = normalizeLocale(locale);
  const copy = ui(loc);
  const Link = linkComponent;
  return (
    <SectionShell id="guides">
      <SectionHeading title={d.title} />
      {d.description ? (
        <p style={{ margin: '-0.4rem 0 1.2rem', color: 'var(--ds-muted)', maxWidth: '40rem' }}>
          {d.description}
        </p>
      ) : null}
      <div className="ds-guide-grid">
        {d.items.map((item, index) => {
          const href = withLang(`/guides/${item.slug || index}`, loc, demoSlug);
          const title = <h3>{item.title}</h3>;
          return (
            <article key={`${item.slug}-${index}`} className="ds-card">
              {item.category ? (
                <p className="ds-guide-kicker">{item.category}</p>
              ) : null}
              {Link ? <Link href={href}>{title}</Link> : <a href={href}>{title}</a>}
              <p>{item.excerpt}</p>
              {Link ? (
                <Link href={href} className="ds-guide-link">
                  {pickText(d.readLabel, copy.readGuide)} →
                </Link>
              ) : (
                <a className="ds-guide-link" href={href}>
                  {pickText(d.readLabel, copy.readGuide)} →
                </a>
              )}
            </article>
          );
        })}
      </div>
    </SectionShell>
  );
}

export function SocialPlatformsSection({ data }: { data: unknown }) {
  const d = socialPlatformsSchema.parse(data ?? {});
  // Placeholder links (facebook.com/) are left out; hide the section if none remain.
  if (!d.items.some((item) => isProfileUrl(item.url || ''))) return null;
  return (
    <SectionShell id="social" tone="muted">
      <SectionHeading title={d.title} />
      {d.description ? (
        <p style={{ margin: '-0.4rem 0 1.2rem', color: 'var(--ds-muted)', maxWidth: '40rem' }}>
          {d.description}
        </p>
      ) : null}
      <div className="ds-social-grid">
        {d.items
          .filter((item) => isProfileUrl(item.url || ''))
          .map((item, index) => (
            <a
              key={`${item.platform}-${index}`}
              className="ds-card ds-social-card"
              href={item.url}
              target="_blank"
              rel="noreferrer"
            >
              <strong>{item.platform || item.label}</strong>
              <span>{item.label || 'Open profile'}</span>
            </a>
          ))}
      </div>
    </SectionShell>
  );
}
