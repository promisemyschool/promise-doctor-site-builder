import type { Kit, LayoutStyle } from '../../types';
import { heroSchema } from '../../validators';
import { normalizeLocale, pickText, ui, type SiteLocale } from '../../i18n';
import { getSpecialtyMedia, isSafeMediaUrl } from '../../media';
import { ArrowRightIcon } from '../../icons';
import type { BookingChamber } from '../InteractiveSections';
import { NextVisit } from '../next-visit';
import { vars } from './vars';
import { KITS } from './registry';

const text = (value: unknown) => (typeof value === 'string' ? value : '');

/** The portrait hero for speciality layouts: shared content, composed by the speciality's own scene. */
export function KitHero({
  kit,
  data,
  layoutStyle,
  specialty,
  locale,
  chambers = [],
}: {
  kit: Kit;
  data: unknown;
  layoutStyle: LayoutStyle;
  specialty?: string | null;
  locale?: SiteLocale | string | null;
  chambers?: BookingChamber[];
}) {
  const d = heroSchema.parse(data ?? {});
  const loc = normalizeLocale(locale);
  const copy = ui(loc);
  const media = getSpecialtyMedia(specialty);
  const own = isSafeMediaUrl(d.imageUrl);
  const stock = !own || String(d.imageUrl).startsWith('/templates/');
  const words = d.headline.split(/\s+/).filter(Boolean);
  const longest = Math.max(6, ...words.map((w) => [...w.replace(/\p{M}/gu, '')].length));
  const phone = text(d.phone);
  const job = [text(d.designation), text(d.institution)].filter(Boolean).join(', ');

  const next = <NextVisit chambers={chambers} locale={loc} className="cx-next" />;
  const title = (
    <>
      {d.eyebrow ? <p className="cx-eyebrow">{d.eyebrow}</p> : null}
      <h1 style={vars({ '--longest': longest })}>
        {words.map((word, i) => (
          <span key={i} className="cx-word" style={vars({ '--i': i })}>
            {word}{' '}
          </span>
        ))}
      </h1>
    </>
  );
  const about = (
    <div className="cx-about">
      {text(d.qualifications) ? <p className="cx-degrees">{text(d.qualifications)}</p> : null}
      {job ? <p>{job}</p> : null}
      {d.subheadline ? <p className="cx-sub">{d.subheadline}</p> : null}
    </div>
  );
  const actions = (
    <div className="cx-actions">
      <a className="ds-btn" href={d.primaryCtaHref || '#appointment'}>
        {pickText(d.primaryCtaLabel, copy.book)}
        <ArrowRightIcon />
      </a>
      {phone && d.showCallButton ? (
        <a className="cx-call" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
          <small>{pickText(d.callLabel, copy.call)}</small>
          {phone}
        </a>
      ) : null}
    </div>
  );
  const photo = (
    <div className="cx-photo" data-stock={stock || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={own ? d.imageUrl : media.portrait} alt={d.imageAlt || media.portraitAlt} width={960} height={1120} fetchPriority="high" />
    </div>
  );

  return (
    <section className="cx-hero" id="home">
      {KITS[kit].scene({ layoutStyle, locale: loc, title, about, actions, photo, next, chambers })}
    </section>
  );
}
