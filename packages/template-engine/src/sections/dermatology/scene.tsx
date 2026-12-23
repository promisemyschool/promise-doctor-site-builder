import type { HeroParts } from '../kit/types';
import { Dermatoscope, MoistBarrier, MoleCheck, SkinGround, Sunscreen, SunPath, ToneFan } from './art';

/** The six dermatology heroes: same content, six compositions. */
export function dermatologyScene({ layoutStyle, locale, title, about, actions, photo, next }: HeroParts) {
  const copy = (
    <div className="cx-copy">
      {title}
      {about}
      {actions}
    </div>
  );
  switch (layoutStyle) {
    case 'dermatology-02':
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual dt-section">
            {photo}
            <SkinGround />
            <div className="ds-wrap dt-names">
              <span>{locale === 'bn' ? 'এপিডার্মিস' : 'Epidermis'}</span>
              <span>{locale === 'bn' ? 'ডার্মিস' : 'Dermis'}</span>
              <span>{locale === 'bn' ? 'চর্বির স্তর' : 'Fat'}</span>
            </div>
            {next}
          </div>
        </div>
      );
    case 'dermatology-03':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual dt-tones">
            <ToneFan locale={locale} />
            {photo}
            {next}
          </div>
          {copy}
        </div>
      );
    case 'dermatology-04':
      return (
        <div className="ds-wrap dt-day">
          <SunPath locale={locale} />
          <SunPath locale={locale} compact />
          <div className="cx-copy">
            {title}
            {next}
          </div>
          <div className="dt-shade">
            {photo}
            <Sunscreen locale={locale} />
          </div>
          <div className="cx-copy">
            {about}
            {actions}
          </div>
        </div>
      );
    case 'dermatology-05':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual dt-moist">
            <MoistBarrier />
            {photo}
            {next}
          </div>
          {copy}
        </div>
      );
    case 'dermatology-06':
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual dt-moles">
            {photo}
            <MoleCheck locale={locale} />
            {next}
          </div>
        </div>
      );
    default:
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual dt-lens">
            <Dermatoscope />
            {photo}
            {next}
          </div>
        </div>
      );
  }
}
