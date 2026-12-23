import type { HeroParts } from '../kit/types';
import { BagFront, BagTools, CheckupCard, Family, FamilyTree, House, Neighbourhood } from './art';

/** The six family doctor heroes: same content, six ideas. */
export function generalScene({ layoutStyle, locale, title, about, actions, photo, next }: HeroParts) {
  const copy = (
    <div className="cx-copy">
      {title}
      {about}
      {actions}
      {layoutStyle === 'general-05' ? null : next}
    </div>
  );
  switch (layoutStyle) {
    case 'general-02':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual">
            {photo}
            <Family />
          </div>
          {copy}
        </div>
      );
    case 'general-03':
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual">
            <BagTools />
            {photo}
            <BagFront />
          </div>
        </div>
      );
    case 'general-04':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual">
            <FamilyTree />
            {photo}
          </div>
          {copy}
        </div>
      );
    case 'general-05':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual">
            <CheckupCard bn={locale === 'bn'} photo={photo} next={next} />
          </div>
          {copy}
        </div>
      );
    case 'general-06':
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual">
            <Neighbourhood />
            {photo}
          </div>
        </div>
      );
    default:
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual">
            <House />
            {photo}
          </div>
        </div>
      );
  }
}
