import type { CSSProperties } from 'react';
import {
  chambersSchema,
  doctorProfileSchema,
  experienceSchema,
  heroSchema,
  qualificationsSchema,
  servicesSchema,
} from '../../validators';
import { normalizeLocale, pickText, sliderLabels, ui, type SiteLocale } from '../../i18n';
import { getSpecialtyMedia, isSafeMediaUrl } from '../../media';
import { chamberMapEmbedSrc, chamberMapLink, chamberMapQuery } from '../../maps';
import { ArrowRightIcon } from '../../icons';
import { BD_WEEK, clockLabel } from '../../visits';
import { SectionHeading, SectionShell } from '../shared';
import { Slider } from '../Slider';
import type { BookingChamber } from '../InteractiveSections';
import { CountUp, Seen } from './motion';
import { ScopeServices } from './ScopeServices';
import { WeekDial } from './WeekDial';
import { NextVisit } from '../next-visit';

type Locale = SiteLocale | string | null | undefined;
const vars = (v: Record<string, string | number>) => v as CSSProperties;
const tel = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

export function SignatureHero({
  data,
  specialty,
  locale,
  chambers = [],
}: {
  data: unknown;
  specialty?: string | null;
  locale?: Locale;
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
  const phone = typeof d.phone === 'string' ? d.phone : '';
  const line = (value: unknown) => (typeof value === 'string' ? value : '');
  return (
    <section className="sig-hero" id="home">
      <div className="ds-wrap sig-hero-inner">
        <div className="sig-hero-copy" style={vars({ '--longest': longest })}>
          {d.eyebrow ? <p className="sig-eyebrow">{d.eyebrow}</p> : null}
          <h1>
            {words.map((word, i) => (
              <span key={i} className="sig-word">
                <span style={vars({ '--i': i })}>{i === words.length - 1 && words.length > 1 ? <em>{word}</em> : word}</span>{' '}
              </span>
            ))}
          </h1>
          <div className="sig-hero-about">
            {line(d.qualifications) ? <p className="sig-degrees">{line(d.qualifications)}</p> : null}
            <p>
              {[line(d.designation), line(d.institution)].filter(Boolean).join(', ')}
            </p>
            {d.subheadline ? <p className="sig-hero-sub">{d.subheadline}</p> : null}
          </div>
          <div className="sig-hero-actions">
            <a className="ds-btn" href={d.primaryCtaHref || '#appointment'}>
              {pickText(d.primaryCtaLabel, copy.book)}
              <ArrowRightIcon />
            </a>
            {phone && d.showCallButton ? (
              <a className="sig-call" href={tel(phone)}>
                <small>{pickText(d.callLabel, copy.call)}</small>
                {phone}
              </a>
            ) : null}
          </div>
          <NextVisit chambers={chambers} locale={loc} className="sig-next-desktop" />
        </div>
        <WeekDial chambers={chambers} locale={loc}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={own ? d.imageUrl : media.portrait}
            alt={d.imageAlt || media.portraitAlt}
            width={962}
            height={1141}
            fetchPriority="high"
            style={!stock ? undefined : { objectPosition: media.portraitFocus || '50% 0%' }}
          />
        </WeekDial>
      </div>
    </section>
  );
}

/** Highlights are stored in one language, so common figure labels are translated here. */
const FIGURE_LABELS_BN: Record<string, string> = {
  'patients served': 'রোগীর সেবা',
  'patients treated': 'রোগীর চিকিৎসা',
  procedures: 'প্রসিডিউর',
  surgeries: 'অস্ত্রোপচার',
};

/** "500,000 patients served" becomes a figure and a label; anything else stays a line of text. */
export function splitFigure(text: string) {
  const match = /^(\d[\d,]*)(\+|%)?\s+(\S.*)$/.exec(text.trim());
  if (!match) return null;
  return { value: Number(match[1].replace(/,/g, '')), suffix: match[2] ?? '', label: match[3] };
}

export function SignatureProfile({ data, locale, hidePhoto }: { data: unknown; locale?: Locale; hidePhoto?: boolean }) {
  const d = doctorProfileSchema.parse(data ?? {});
  const loc = normalizeLocale(locale);
  const copy = ui(loc);
  const words = d.bio.split(/\s+/).filter(Boolean);
  const figures = d.highlights.map(splitFigure).filter((f) => f !== null);
  const notes = d.highlights.filter((h) => !splitFigure(h));
  if (d.yearsExperience > 0) figures.unshift({ value: d.yearsExperience, suffix: '', label: copy.yearsExperience });
  return (
    <SectionShell id="profile" tone="surface">
      <div className="sig-profile">
        <div className="sig-profile-side">
          <h2>{pickText(d.aboutLabel, copy.aboutTheDoctor)}</h2>
          {!hidePhoto && d.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={d.photoUrl} alt={d.name} loading="lazy" decoding="async" />
          ) : null}
        </div>
        <div>
          <p className="sig-lit">
            {words.map((word, i) => (
              <span key={i} style={vars({ '--p': (i / words.length).toFixed(3) })}>
                {word}{' '}
              </span>
            ))}
          </p>
          {figures.length ? (
            <dl className="sig-figures">
              {figures.map((f) => (
                <div key={f.label}>
                  <dt>{(loc === 'bn' && FIGURE_LABELS_BN[f.label.toLowerCase()]) || f.label}</dt>
                  <dd>
                    <CountUp value={f.value} suffix={f.suffix} locale={loc} />
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
          {notes.length ? (
            <ul className="ds-ticks">
              {notes.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          ) : null}
          {d.languages.length ? (
            <p className="ds-profile-langs">
              {pickText(d.languagesLabel, copy.languages)}: {d.languages.join(', ')}
            </p>
          ) : null}
        </div>
      </div>
    </SectionShell>
  );
}

export function SignatureServices({ data, locale }: { data: unknown; locale?: Locale }) {
  const d = servicesSchema.parse(data ?? {});
  return (
    <SectionShell id="services" tone="band">
      <SectionHeading title={d.title} />
      <ScopeServices items={d.items} locale={normalizeLocale(locale)} />
    </SectionShell>
  );
}

export function SignatureQualifications({ data, locale }: { data: unknown; locale?: Locale }) {
  const d = qualificationsSchema.parse(data ?? {});
  const loc = normalizeLocale(locale);
  return (
    <SectionShell id="qualifications">
      <Slider kind="qualifications" label={d.title} labels={sliderLabels(loc)} heading={<SectionHeading title={d.title} />}>
        {d.items.map((item, i) => (
          <div key={`${item.degree}-${i}`}>
            <Seen className="sig-degree" style={vars({ '--i': i })}>
              <div className="sig-degree-mark" aria-hidden="true">
                <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  {i % 3 === 0 ? (
                    <>
                      <path d="M3 12l13-6 13 6-13 6-13-6zM8 15v7c5 4 11 4 16 0v-7M28 13v9" />
                      <circle cx="28" cy="24" r="1.5" />
                    </>
                  ) : i % 3 === 1 ? (
                    <>
                      <path d="M7 4h14l5 5v19H7zM20 4v6h6M11 14h11M11 18h7" />
                      <path d="M17 24l3-3 3 3-3 3z" />
                    </>
                  ) : (
                    <>
                      <path d="M16 9c-4-3-8-3-13-2v17c5-1 9-1 13 2 4-3 8-3 13-2V7c-5-1-9-1-13 2zM16 9v17M7 12c2 0 4 0 6 1M19 13c2-1 4-1 6-1" />
                    </>
                  )}
                </svg>
                <span>{String(i + 1).padStart(2, '0')}</span>
              </div>
              <div className="sig-degree-seal" aria-hidden="true">
                <svg viewBox="0 0 64 64" fill="none">
                  <circle cx="32" cy="32" r="27" stroke="currentColor" strokeWidth="1" strokeDasharray="2 4" />
                  <circle cx="32" cy="32" r="21" stroke="currentColor" strokeWidth="0.8" />
                  <path d="M32 15l3.5 11.5L47 30l-11.5 3.5L32 45l-3.5-11.5L17 30l11.5-3.5z" fill="currentColor" />
                </svg>
              </div>
              <h3>{item.degree}</h3>
              {item.institution ? <p>{item.institution}</p> : null}
              {item.year ? <span className="sig-year">{item.year}</span> : null}
            </Seen>
          </div>
        ))}
      </Slider>
      {d.achievements.length ? (
        <ul className="ds-ticks">
          {d.achievements.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
    </SectionShell>
  );
}

export function SignatureExperience({ data }: { data: unknown }) {
  const d = experienceSchema.parse(data ?? {});
  return (
    <SectionShell id="experience">
      <div className="sig-path-grid">
        <SectionHeading title={d.title} />
        <ol className="sig-path">
          {d.items.map((item, i) => (
            <li key={`${item.role}-${i}`}>
              <Seen>
                {item.period ? <p className="sig-period">{item.period}</p> : null}
                <h3>{item.role}</h3>
                <p>{item.organization}</p>
                {item.description ? <p>{item.description}</p> : null}
              </Seen>
            </li>
          ))}
        </ol>
      </div>
    </SectionShell>
  );
}

/** Chamber details as the paper serial slip patients are handed at the counter. */
export function SignatureChambers({
  data,
  locale,
  chambers = [],
  mapsEnabled = true,
  mapsApiKey,
}: {
  data: unknown;
  locale?: Locale;
  chambers?: BookingChamber[];
  mapsEnabled?: boolean;
  mapsApiKey?: string | null;
}) {
  const d = chambersSchema.parse(data ?? {});
  const loc = normalizeLocale(locale);
  const copy = ui(loc);
  return (
    <SectionShell id="chambers" tone="muted">
      <Slider kind="chambers" label={d.title} labels={sliderLabels(locale)} heading={<SectionHeading title={d.title} />}>
        {d.items.map((item, i) => {
          const query = chamberMapQuery(item);
          const embed = mapsEnabled ? chamberMapEmbedSrc(query, mapsApiKey) : '';
          const link = chamberMapLink(query);
          const live = chambers.find((c) => c.name === item.name);
          const times = new Map<string, number[]>();
          for (const h of live?.hours ?? []) {
            const label = `${clockLabel(h.open, loc)} – ${clockLabel(h.close, loc)}`;
            times.set(label, [...(times.get(label) ?? []), h.day]);
          }
          return (
            <article key={`${item.name}-${i}`} className="sig-chamber" data-map={embed ? '' : undefined}>
              <Seen className="sig-printer">
                <div className="sig-slip">
                  <h3>{item.name}</h3>
                  <p>{item.address}</p>
                  {item.room ? <p>{item.room}</p> : null}
                  {times.size
                    ? [...times].map(([label, days]) => (
                        <div key={label} className="sig-slip-hours">
                          <ul aria-label={copy.openDays}>
                            {BD_WEEK.map((day) => (
                              <li key={day} data-open={days.includes(day) || undefined} aria-hidden={!days.includes(day) || undefined}>
                                {copy.weekdays[day]}
                              </li>
                            ))}
                          </ul>
                          <p>
                            <b>{label}</b> <small>{copy.bangladeshTime}</small>
                          </p>
                        </div>
                      ))
                    : item.schedule
                      ? <p><b>{item.schedule}</b></p>
                      : null}
                  {live?.fee ? <p>{copy.consultationFee}: <b>{live.fee}</b></p> : null}
                  <div className="sig-slip-foot">
                    {item.phone ? (
                      <a href={tel(item.phone)}>
                        <small>{pickText(d.phoneLabel, copy.callForSerial)}</small>
                        {item.phone}
                      </a>
                    ) : null}
                    {link ? (
                      <a className="sig-directions" href={link} target="_blank" rel="noreferrer">
                        {pickText(d.directionsLabel, copy.directions)}
                        <ArrowRightIcon />
                      </a>
                    ) : null}
                  </div>
                </div>
              </Seen>
              {embed ? (
                <div className="sig-map">
                  <iframe title={`${item.name} map`} src={embed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
                </div>
              ) : null}
            </article>
          );
        })}
      </Slider>
    </SectionShell>
  );
}
