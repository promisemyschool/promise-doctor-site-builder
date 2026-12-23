import type { HeroParts } from '../kit/types';
import { Arch, Growth, LilyBack, LilyFront, MoonCycle, MotherAndChild, PregnancyWheel, Womb } from './art';

/** The six gynecology heroes: same content, six compositions. */
export function gynecologyScene({ layoutStyle, locale, title, about, actions, photo, next }: HeroParts) {
  const copy = (
    <div className="cx-copy">
      {title}
      {about}
      {actions}
    </div>
  );
  switch (layoutStyle) {
    case 'gynecology-02':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual">
            <Arch />
            {photo}
            <MotherAndChild />
            {next}
          </div>
          {copy}
        </div>
      );
    case 'gynecology-03':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-copy">{title}</div>
          <div className="cx-visual">
            <MoonCycle locale={locale} />
            {photo}
          </div>
          <div className="cx-copy">
            {about}
            {actions}
            {next}
          </div>
        </div>
      );
    case 'gynecology-04':
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual">
            <Womb />
            {photo}
            {next}
          </div>
        </div>
      );
    case 'gynecology-05':
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual">
            {photo}
            {next}
          </div>
          <Growth locale={locale} />
        </div>
      );
    case 'gynecology-06':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual">
            <LilyBack />
            {photo}
            <LilyFront />
            {next}
          </div>
          {copy}
        </div>
      );
    default:
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual">
            <PregnancyWheel locale={locale} />
            {photo}
            {next}
          </div>
        </div>
      );
  }
}
