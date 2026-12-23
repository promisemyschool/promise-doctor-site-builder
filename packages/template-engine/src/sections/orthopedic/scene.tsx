import type { HeroParts } from '../kit/types';
import { vars } from '../kit/vars';
import { HandFilm, Hip, Knee, LegRaise, Recovery, Spine } from './art';
import { FRONT } from './spine';

const FRONT_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="125 0 515 660" preserveAspectRatio="none"><path d="${FRONT}"/></svg>`,
)}")`;

/** The six orthopedic heroes: same content, six compositions. */
export function orthoScene({ layoutStyle, locale, title, about, actions, photo, next }: HeroParts) {
  const copy = (
    <div className="cx-copy">
      {title}
      {about}
      {actions}
    </div>
  );
  switch (layoutStyle) {
    case 'orthopedic-02':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual">
            <Knee />
            {photo}
            {next}
          </div>
          {copy}
        </div>
      );
    case 'orthopedic-03':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-copy">
            {title}
            {about}
            {actions}
            {next}
          </div>
          <div className="cx-visual">
            <LegRaise
              digits={(n) => (locale === 'bn' ? n.toLocaleString('bn-BD') : String(n))}
              label={locale === 'bn' ? 'শোয়া অবস্থায় পা কত ডিগ্রি ওঠে তার পরীক্ষা' : 'A straight leg raise measured in degrees'}
            />
            {photo}
          </div>
        </div>
      );
    case 'orthopedic-04':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual">
            <Hip />
            {photo}
            {next}
          </div>
          {copy}
        </div>
      );
    case 'orthopedic-05':
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual">
            <div className="or-film">
              <HandFilm />
            </div>
            <div className="or-film">{photo}</div>
            {next}
          </div>
        </div>
      );
    case 'orthopedic-06':
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual">
            {photo}
            {next}
          </div>
          <div className="or-course">
            <Recovery />
            <i aria-hidden />
          </div>
        </div>
      );
    default:
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual" style={vars({ '--or-front': FRONT_MASK })}>
            <Spine />
            {photo}
            {next}
          </div>
        </div>
      );
  }
}
