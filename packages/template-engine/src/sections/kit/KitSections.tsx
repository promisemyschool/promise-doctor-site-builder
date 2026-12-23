import type { Kit, LayoutStyle } from '../../types';
import { chambersSchema, ctaSchema, qualificationsSchema, servicesSchema, specialtiesSchema } from '../../validators';
import { normalizeLocale, pickText, sliderLabels, ui, type SiteLocale } from '../../i18n';
import { chamberMapEmbedSrc, chamberMapLink, chamberMapQuery } from '../../maps';
import { BD_WEEK, clockLabel } from '../../visits';
import { ArrowRightIcon } from '../../icons';
import type { BookingChamber } from '../InteractiveSections';
import { PrimaryButton, SectionHeading, SectionShell } from '../shared';
import { Slider } from '../Slider';
import { KitServiceRow } from './KitServices';
import { KITS } from './registry';

type Locale = SiteLocale | string | null | undefined;

export function KitServices({ data, kit, layoutStyle, locale }: { data: unknown; kit: Kit; layoutStyle: LayoutStyle; locale?: Locale }) {
  const d = servicesSchema.parse(data ?? {});
  const { Icon, Figure, kindOf, figureLayouts } = KITS[kit];
  return (
    <SectionShell id="services" tone="band">
      <KitServiceRow
        items={d.items}
        icons={d.items.map((item, i) => <Icon key={i} name={item.name} />)}
        kinds={d.items.map((item) => kindOf(item.name))}
        figure={Figure && figureLayouts.includes(layoutStyle) ? <Figure /> : undefined}
        label={d.title}
        labels={sliderLabels(locale)}
        heading={<SectionHeading title={d.title} />}
      />
    </SectionShell>
  );
}

export function KitSpecialties({ data, kit, locale }: { data: unknown; kit: Kit; locale?: Locale }) {
  const d = specialtiesSchema.parse(data ?? {});
  const { Icon } = KITS[kit];
  return (
    <SectionShell id="specialties">
      <Slider kind="focus" label={d.title} labels={sliderLabels(locale)} heading={<SectionHeading title={d.title} />}>
        {d.items.map((item, i) => (
          <div key={`${item.name}-${i}`} className="ds-tile">
            <Icon name={item.name} />
            <h3>{item.name}</h3>
            <p>{item.description}</p>
          </div>
        ))}
      </Slider>
    </SectionShell>
  );
}

export function KitQualifications({ data }: { data: unknown }) {
  const d = qualificationsSchema.parse(data ?? {});
  return (
    <SectionShell id="qualifications">
      <SectionHeading title={d.title} />
      <div className="cx-career">
        <ol>
          {d.items.map((item, i) => (
            <li key={`${item.degree}-${i}`}>
              {item.year ? <p className="cx-year">{item.year}</p> : null}
              <h3>{item.degree}</h3>
              {item.institution ? <p>{item.institution}</p> : null}
            </li>
          ))}
        </ol>
      </div>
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

/** The chamber week, Saturday first, with open days tinted. */
function WeekStrip({ days, locale }: { days: number[]; locale: SiteLocale }) {
  const copy = ui(locale);
  return (
    <ul className="cx-week" aria-label={copy.openDays}>
      {BD_WEEK.map((day) => {
        const open = days.includes(day);
        return (
          <li key={day} data-open={open || undefined} aria-hidden={!open || undefined}>
            <span>{copy.weekdays[day]}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function KitChambers({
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
            <article key={`${item.name}-${i}`} className="cx-chamber">
              <div className="cx-chamber-head">
                <h3>{item.name}</h3>
                <p>{item.address}</p>
                {item.room ? <p>{item.room}</p> : null}
              </div>
              {times.size ? (
                [...times].map(([label, days]) => (
                  <div key={label} className="cx-strip">
                    <WeekStrip days={days} locale={loc} />
                    <p>
                      <b>{label}</b> <small>{copy.bangladeshTime}</small>
                    </p>
                  </div>
                ))
              ) : item.schedule ? (
                <p className="cx-schedule">{item.schedule}</p>
              ) : null}
              {live?.fee ? (
                <p>
                  {copy.consultationFee}: <b>{live.fee}</b>
                </p>
              ) : null}
              <div className="cx-chamber-foot">
                {item.phone ? (
                  <a href={`tel:${item.phone.replace(/[^\d+]/g, '')}`}>
                    <small>{pickText(d.phoneLabel, copy.callForSerial)}</small>
                    {item.phone}
                  </a>
                ) : null}
                {link ? (
                  <a className="cx-directions" href={link} target="_blank" rel="noreferrer">
                    {pickText(d.directionsLabel, copy.directions)}
                    <ArrowRightIcon />
                  </a>
                ) : null}
              </div>
              {embed ? (
                <iframe title={`${item.name} map`} src={embed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
              ) : null}
            </article>
          );
        })}
      </Slider>
    </SectionShell>
  );
}

export function KitCta({ data }: { data: unknown }) {
  const d = ctaSchema.parse(data ?? {});
  return (
    <SectionShell id="cta" tone="band">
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
