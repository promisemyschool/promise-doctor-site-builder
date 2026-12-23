import type { HeroParts } from '../kit/types';
import { EyeLids, EyeWhite, HowWeSee, Iris, LensWheel, Reading, SightChart, Spectacles } from './art';

/** The six ophthalmology heroes: same content, six compositions. */
export function eyeScene({ layoutStyle, locale, title, about, actions, photo, next }: HeroParts) {
  const bn = locale === 'bn';
  const digits = (n: number, places = 0) =>
    n.toLocaleString(bn ? 'bn-BD' : 'en-US', { minimumFractionDigits: places, maximumFractionDigits: places });
  const copy = (
    <div className="cx-copy">
      {title}
      {about}
      {actions}
    </div>
  );

  switch (layoutStyle) {
    case 'ophthalmology-02':
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual ey-room">
            {photo}
            <SightChart digits={digits} label={bn ? 'দৃষ্টি পরীক্ষার চার্ট' : 'Sight test chart'} />
            {next}
          </div>
        </div>
      );
    case 'ophthalmology-03':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual ey-pair">
            <Reading locale={locale} />
            <div className="ey-lens">{photo}</div>
            <Spectacles />
            {next}
          </div>
          {copy}
        </div>
      );
    case 'ophthalmology-04':
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual ey-path">
            {photo}
            <HowWeSee />
            {next}
          </div>
        </div>
      );
    case 'ophthalmology-05':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual ey-trial">
            <LensWheel
              power={`+${digits(1.25, 2)}`}
              label={bn ? 'পরীক্ষার লেন্সের চাকা, সঠিক লেন্সে অক্ষর পরিষ্কার' : 'A wheel of trial lenses, the letter clear in the right one'}
            />
            {photo}
          </div>
          <div className="cx-copy">
            {title}
            {about}
            {actions}
            {next}
          </div>
        </div>
      );
    case 'ophthalmology-06':
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual ey-close">
            <Iris />
            {photo}
            {next}
          </div>
        </div>
      );
    default:
      return (
        <div className="ds-wrap ey-front">
          <div className="cx-visual ey-look">
            <div className="ey-open">
              <EyeWhite />
              {photo}
            </div>
            <EyeLids />
          </div>
          <div className="cx-copy">{title}</div>
          <div className="cx-copy">
            {about}
            {actions}
            {next}
          </div>
        </div>
      );
  }
}
