import type { HeroParts } from '../kit/types';
import { InstrumentTray, KeyholeView, RecoveryPath, Suture, TheatreDoors, TheatreLight } from './art';

/** The six surgery heroes: same content, six compositions. */
export function surgeryScene({ layoutStyle, locale, title, about, actions, photo, next }: HeroParts) {
  const copy = (
    <div className="cx-copy">
      {title}
      {about}
      {actions}
    </div>
  );
  switch (layoutStyle) {
    case 'surgery-02':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual sg-visual">
            {photo}
            <Suture />
            {next}
          </div>
          {copy}
        </div>
      );
    case 'surgery-03':
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual sg-visual">
            <InstrumentTray />
            {photo}
            {next}
          </div>
        </div>
      );
    case 'surgery-04':
      return (
        <div className="ds-wrap sg-keyhole">
          <div className="sg-visual">
            {photo}
            <KeyholeView />
          </div>
          <div className="cx-copy">
            <div>{title}</div>
            <div>
              {about}
              {actions}
              {next}
            </div>
          </div>
        </div>
      );
    case 'surgery-05':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-copy">
            {title}
            {about}
            {actions}
            {next}
          </div>
          <div className="cx-visual sg-visual">
            <TheatreDoors locale={locale} />
            {photo}
          </div>
        </div>
      );
    case 'surgery-06':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual sg-visual">
            <RecoveryPath locale={locale} />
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
          <div className="cx-visual sg-visual">
            <TheatreLight />
            {photo}
            {next}
          </div>
        </div>
      );
  }
}
