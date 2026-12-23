import { vars } from '../kit/vars';
import type { HeroParts } from '../kit/types';
import { Balloon, CotMobile, Footprint, GiraffeChart, GrowthChart, MeasuredChild, ToyBlocks } from './art';

/** Ages of the vaccine visits in the national EPI schedule. Vaccine names are left out: they change more often. */
const VISITS = {
  en: { label: 'Vaccine visits from birth to 15 months', ages: ['Birth', '6 weeks', '10 weeks', '14 weeks', '9 months', '15 months'] },
  bn: { label: 'জন্ম থেকে ১৫ মাস, টিকার সময়', ages: ['জন্মের পর', '৬ সপ্তাহ', '১০ সপ্তাহ', '১৪ সপ্তাহ', '৯ মাস', '১৫ মাস'] },
};

/** The six pediatric heroes: same content, six compositions. */
export function pediatricScene({ layoutStyle, locale, title, about, actions, photo, next }: HeroParts) {
  const bn = locale === 'bn';
  const digits = (n: number) => (bn ? n.toLocaleString('bn-BD') : String(n));
  const copy = (
    <div className="cx-copy">
      {title}
      {about}
      {actions}
    </div>
  );

  switch (layoutStyle) {
    case 'pediatrics-02':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual">
            <CotMobile />
            {photo}
            {next}
          </div>
          {copy}
        </div>
      );
    case 'pediatrics-03':
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual">
            <ToyBlocks letters={bn ? ['অ', 'ক', '১'] : ['A', 'B', '1']} />
            {photo}
            {next}
          </div>
        </div>
      );
    case 'pediatrics-04':
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual">
            <GrowthChart
              digits={digits}
              birth={bn ? 'জন্ম' : 'Birth'}
              years={bn ? 'বছর' : 'years'}
              label={bn ? 'জন্ম থেকে পাঁচ বছর বয়স পর্যন্ত ওজন বৃদ্ধির রেখাচিত্র' : 'Weight growth curves from birth to five years'}
            />
            {photo}
            {next}
          </div>
        </div>
      );
    case 'pediatrics-05':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-copy pd-name">{title}</div>
          <div className="cx-visual">
            <svg className="pd-clouds" viewBox="0 0 600 810" aria-hidden focusable="false">
              <path d="M-62 640C-92 640 -96 600 -64 596C-62 560 -14 548 6 578C32 562 66 580 60 606C86 612 84 640 58 640Z" />
              <path transform="translate(26 -410)" d="M536 520C510 520 508 488 534 484C536 456 574 446 590 470C612 458 638 472 634 494C656 498 654 520 632 520Z" />
            </svg>
            <div className="pd-float">
              <Balloon />
              {photo}
            </div>
          </div>
          <div className="cx-copy pd-intro">
            {about}
            {actions}
            {next}
          </div>
        </div>
      );
    case 'pediatrics-06': {
      const visits = VISITS[bn ? 'bn' : 'en'];
      return (
        <div className="ds-wrap pd-path">
          <div className="cx-hero-grid">
            {copy}
            <div className="cx-visual">
              {photo}
              {next}
            </div>
          </div>
          <div className="pd-walk">
            <p>{visits.label}</p>
            <ol>
              {visits.ages.map((age, i) => (
                <li key={age} style={vars({ '--i': i })}>
                  <Footprint />
                  <span>{age}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      );
    }
    default:
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual">
            <GiraffeChart
              digits={digits}
              label={bn ? 'জিরাফের গলায় সেন্টিমিটারে উচ্চতা মাপার স্কেল' : 'A giraffe height chart in centimetres'}
            />
            {photo}
            <MeasuredChild />
            {next}
          </div>
        </div>
      );
  }
}
