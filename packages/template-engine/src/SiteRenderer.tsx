import { Fragment } from 'react';
import './site.css';
import './modern.css';
import './signature.css';
import './kit.css';
import './sections/dermatology/dermatology.css';
import './sections/pediatrics/pediatrics.css';
import './sections/gynecology/gynecology.css';
import './sections/orthopedic/orthopedic.css';
import './sections/medicine/medicine.css';
import './sections/general/general.css';
import './sections/dental/dental.css';
import './sections/surgery/surgery.css';
import './sections/ophthalmology/ophthalmology.css';
import './sections/psychiatry/psychiatry.css';
import './sections/ent/ent.css';
import './sections/neurology/neurology.css';

import { kitOf } from './types';
import { KITS } from './sections/kit/registry';
import type {
  LinkComponent,
  PageConfig,
  SectionConfig,
  SiteRenderModel,
} from './types';
import { themeToCssVars } from './theme';
import { isRevealStyle, resolveReveal } from './reveal';
import { parseSectionStyle, sectionBlockAttrs } from './section-style';
import type { RevealAnimation } from './types';
import { SectionRenderer } from './sections';
import { MobileBar, SiteFooter, SiteHeader } from './SiteChrome';
import { SiteEffects, WhatsAppWidget } from './SiteEffects';
import { ScrollToSection } from './ScrollToSection';
import { ctaHref, standardSectionId } from './href';
import { findSectionPost } from './section-post';
import { formatPostDate } from './display';
import { getSpecialtyMedia, specialtyMediaKey } from './media';
import { normalizeLocale } from './i18n';
import { resolveHeroDisplay } from './hero-model';
import { heroSchema } from './validators';
import { localizeSiteModel } from './localize';

function DefaultLink({
  href,
  children,
  className,
  style,
  ...rest
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  'data-active'?: string;
}) {
  return (
    <a href={href} className={className} style={style} {...rest}>
      {children}
    </a>
  );
}

function sectionsForPage(
  sections: SectionConfig[],
  page?: PageConfig,
): SectionConfig[] {
  const enabled = sections
    .filter((s) => s.enabled)
    .sort((a, b) => a.order - b.order);

  if (!page?.sectionIds?.length) {
    if (page && !page.isHome && page.slug !== '/') {
      const slug = page.slug.replace(/^\//, '');
      if (slug === 'services') {
        return enabled.filter((s) =>
          ['services', 'gallery', 'appointment-booking', 'cta'].includes(s.type),
        );
      }
      if (slug === 'about') {
        return enabled.filter((s) =>
          [
            'doctor-profile',
            'qualifications',
            'experience',
            'specialties',
            'hospital-affiliations',
          ].includes(s.type),
        );
      }
      if (slug === 'education') {
        return enabled.filter((s) =>
          ['qualifications', 'experience', 'videos', 'patient-guides'].includes(
            s.type,
          ),
        );
      }
      if (slug === 'contact') {
        return enabled.filter((s) =>
          ['contact', 'chambers', 'appointment-booking', 'cta'].includes(s.type),
        );
      }
      if (slug === 'blog' || slug.startsWith('blog/')) {
        return enabled.filter((s) => s.type === 'blog-posts');
      }
    }
    return enabled;
  }

  const map = new Map(enabled.map((s) => [s.id, s]));
  return page.sectionIds
    .map((id) => map.get(id))
    .filter((s): s is SectionConfig => !!s);
}

/** True when the portrait hero already shows the photo the profile would repeat. */
function heroShowsPhoto(sections: SectionConfig[], model: SiteRenderModel): boolean {
  const hero = sections.find((s) => s.type === 'hero');
  const profile = sections.find((s) => s.type === 'doctor-profile');
  if (!hero || !profile?.data?.photoUrl) return false;
  const d = heroSchema.parse(hero.data ?? {});
  return (
    resolveHeroDisplay(d, model.layoutStyle) === 'portrait' &&
    d.imageUrl === profile.data.photoUrl
  );
}

/** Wraps every non-hero section: per-section style options and scroll reveal. */
function SectionBlock({
  section,
  reveal,
  index,
  children,
}: {
  section: SectionConfig;
  reveal: RevealAnimation;
  index: number;
  children: React.ReactNode;
}) {
  // The hero has its own layout, load animation and carousel transitions.
  if (section.type === 'hero') return <>{children}</>;
  const { attrs, imageUrl, anchorId } = sectionBlockAttrs(section.data?.style);
  const own = parseSectionStyle(section.data?.style).animation;
  const style = own !== 'inherit' && isRevealStyle(own) ? own : reveal.style;
  const animated = style !== 'none';
  return (
    <div
      id={anchorId || undefined}
      className={animated ? 'ds-block ds-reveal' : 'ds-block'}
      data-reveal={animated ? style : undefined}
      data-alt={index % 2 === 1 ? 'true' : undefined}
      style={
        imageUrl
          ? ({ ['--ds-block-image' as string]: `url(${JSON.stringify(imageUrl)})` } as React.CSSProperties)
          : undefined
      }
      {...attrs}
    >
      {children}
    </div>
  );
}

function contactPhone(model: SiteRenderModel): string {
  if (model.contactPhone) return model.contactPhone;
  const contact = model.sections.find((s) => s.type === 'contact');
  const phone = contact?.data?.phone;
  if (typeof phone === 'string' && phone) return phone;
  const chambers = model.sections.find((s) => s.type === 'chambers');
  const items = chambers?.data?.items;
  if (Array.isArray(items) && items[0] && typeof items[0] === 'object') {
    const first = items[0] as { phone?: string };
    if (first.phone) return first.phone;
  }
  return '';
}

export function SiteRenderer({
  model,
  linkComponent,
  onSectionSelect,
  selectedSectionId,
}: {
  model: SiteRenderModel;
  linkComponent?: LinkComponent;
  onSectionSelect?: (id: string) => void;
  selectedSectionId?: string | null;
}) {
  const Link = linkComponent || DefaultLink;
  const localized = localizeSiteModel(model);
  const currentPath = localized.currentPath || '/';
  const sectionAnchor = standardSectionId(currentPath);
  const pagePath = sectionAnchor ? '/' : currentPath;
  const isBlogPost = /^\/blog\/[^/]+/.test(currentPath);
  const isGuidePost = /^\/guides\/[^/]+/.test(currentPath);
  const locale = normalizeLocale(localized.locale);
  const media = getSpecialtyMedia(localized.specialtyName);

  const page =
    localized.pages.find((p) => {
      if (p.isHome || p.slug === '/') return pagePath === '/' || pagePath === '';
      return (
        pagePath === p.slug ||
        pagePath === `${p.slug}/` ||
        pagePath.startsWith(`${p.slug}/`)
      );
    }) ||
    localized.pages.find((p) => p.isHome) ||
    localized.pages[0];

  const slug = (page?.slug || '/').replace(/^\//, '');
  const isCustomPage =
    !!page &&
    !page.isHome &&
    page.slug !== '/' &&
    !['about', 'services', 'contact', 'blog', 'education'].includes(slug) &&
    !slug.startsWith('blog/') &&
    !slug.startsWith('guides/');
  const sections =
    isBlogPost || isGuidePost || isCustomPage
      ? []
      : sectionsForPage(localized.sections, page);
  const hideProfilePhoto = heroShowsPhoto(sections, localized);
  const cssVars = themeToCssVars(localized.theme);
  const phone = contactPhone(localized);
  const reveal = resolveReveal(localized.theme.revealAnimation);
  // Sample cards in "Health notes" have no database post; show their own text.
  const blogPost =
    localized.blogPost ||
    (isBlogPost ? findSectionPost(localized.sections, currentPath) : undefined);
  const kit = kitOf(localized.layoutStyle);
  const framed: SiteRenderModel = {
    ...localized,
    locale,
    logoUrl: localized.logoUrl,
  };

  return (
    <div
      className="ds-site-root"
      style={cssVars}
      lang={locale}
      data-specialty={specialtyMediaKey(localized.specialtyName)}
      data-layout={localized.layoutStyle || 'split-hero'}
      data-kit={kit}
      data-design="modern"
      data-load-animation={localized.theme.loadAnimation || 'none'}
      data-reveal-duration={reveal.duration}
      data-reveal-easing={reveal.easing || 'ease-out'}
    >
      <SiteEffects
        websiteId={localized.websiteId}
        loadAnimation={localized.theme.loadAnimation}
        replay={Boolean(localized.isPreview)}
        reveal={reveal}
        isPreview={Boolean(localized.isPreview)}
      />
      <SiteHeader model={framed} mark={kit ? KITS[kit].Mark?.() : undefined} />
      <ScrollToSection id={standardSectionId(model.currentPath || '/')} />
      <main>
        {localized.guidePost ? (
          <article className="ds-wrap ds-main">
            {localized.guidePost.category ? (
              <p style={{ color: 'var(--ds-primary)', fontWeight: 700 }}>
                {localized.guidePost.category}
              </p>
            ) : null}
            <h1>{localized.guidePost.title}</h1>
            {localized.guidePost.excerpt ? (
              <p style={{ color: 'var(--ds-muted)' }}>{localized.guidePost.excerpt}</p>
            ) : null}
            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.75 }}>
              {localized.guidePost.content}
            </div>
          </article>
        ) : blogPost ? (
          <article className="ds-wrap ds-main">
            <p style={{ color: 'var(--ds-muted)', fontSize: '0.9rem' }}>
              {blogPost.publishedAt
                ? formatPostDate(blogPost.publishedAt, locale)
                : ''}
            </p>
            <h1>{blogPost.title}</h1>
            {blogPost.excerpt ? (
              <p style={{ color: 'var(--ds-muted)' }}>{blogPost.excerpt}</p>
            ) : null}
            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.75 }}>
              {blogPost.content}
            </div>
          </article>
        ) : isCustomPage ? (
          <article className="ds-wrap ds-main ds-custom-page">
            {page?.featuredImageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={page.featuredImageUrl} alt="" />
            ) : null}
            <h1>{page?.heading || page?.title}</h1>
            {page?.content ? <div className="ds-custom-copy">{page.content}</div> : null}
          </article>
        ) : (
          sections.map((section, index) => {
            const block = (
            <SectionBlock section={section} reveal={reveal} index={index}>
            <SectionRenderer
              isPreview={localized.isPreview}
              hidePhoto={hideProfilePhoto}
              type={section.type}
              data={section.data}
              layoutStyle={localized.layoutStyle}
              linkComponent={Link}
              websiteId={localized.websiteId}
              apiUrl={localized.apiUrl}
              chambers={localized.chambers}
              specialty={localized.specialtyName}
              locale={locale}
              demoSlug={localized.demoSlug}
              mapsEnabled={localized.mapsEnabled !== false}
              mapsApiKey={localized.mapsApiKey}
            />
            </SectionBlock>
            );
            return onSectionSelect ? (
              <div
                key={section.id}
                className={selectedSectionId === section.id ? 'outline outline-2 outline-teal-600' : 'cursor-pointer hover:outline hover:outline-1 hover:outline-teal-400'}
                onClickCapture={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  onSectionSelect(section.id);
                }}
              >
                {block}
              </div>
            ) : <Fragment key={section.id}>{block}</Fragment>;
          })
        )}
      </main>
      <SiteFooter model={framed} phone={phone} />
      <MobileBar
        chamber={localized.chambers?.[0]}
        phone={phone}
        locale={locale}
        bookHref={ctaHref('#appointment', locale, {
          demoSlug: localized.demoSlug,
          basePath: localized.basePath,
          currentPath,
        })}
      />
      <WhatsAppWidget
        enabled={localized.whatsappEnabled}
        number={localized.whatsappNumber}
        doctorName={localized.doctorName || localized.name}
        locale={locale}
      />
    </div>
  );
}
