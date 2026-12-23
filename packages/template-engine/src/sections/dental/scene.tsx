import type { HeroParts } from '../kit/types';
import { Braces, ImplantFilm, Molar, MouthMirror, Smile, ToothChart } from './art';

/** The six dentistry heroes: same content, six compositions. */
export function dentalScene({ layoutStyle, locale, title, about, actions, photo, next }: HeroParts) {
  const copy = (
    <div className="cx-copy">
      {title}
      {about}
      {actions}
    </div>
  );
  switch (layoutStyle) {
    case 'dental-02':
      return (
        <div className="ds-wrap dn-centre">
          <div className="cx-visual">
            <Smile />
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
    case 'dental-03':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual">
            <ToothChart
              digits={(n) => (locale === 'bn' ? n.toLocaleString('bn-BD') : String(n))}
              label={locale === 'bn' ? '৩২টি দাঁতের চার্ট' : 'Chart of all 32 teeth'}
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
    case 'dental-04':
      return (
        <>
          <div className="ds-wrap cx-hero-grid">
            <div className="cx-copy">
              {title}
              {about}
              {actions}
              {next}
            </div>
            <div className="cx-visual">{photo}</div>
          </div>
          <Braces />
        </>
      );
    case 'dental-05':
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual">
            <ImplantFilm />
            {photo}
            {next}
          </div>
        </div>
      );
    case 'dental-06':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual">
            <MouthMirror />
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
    default:
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual">
            <Molar />
            {photo}
            {next}
          </div>
        </div>
      );
  }
}
