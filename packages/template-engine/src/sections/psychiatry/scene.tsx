import type { HeroParts } from '../kit/types';
import { Breath, Dawn, Hill, MindGarden, Room, Untangle } from './art';

const BREATH = {
  en: { in: 'Breathe in', inFor: '4 seconds', out: 'Breathe out', outFor: '6 seconds' },
  bn: { in: 'শ্বাস নিন', inFor: '৪ সেকেন্ড', out: 'শ্বাস ছাড়ুন', outFor: '৬ সেকেন্ড' },
};
const ASK = { en: 'How have you been feeling lately?', bn: 'ইদানীং কেমন বোধ করছেন?' };

/** The six psychiatry heroes: same content, six compositions. */
export function mindScene({ layoutStyle, locale, title, about, actions, photo, next }: HeroParts) {
  switch (layoutStyle) {
    case 'psychiatry-02':
      return (
        <div className="ds-wrap py-three">
          <div className="cx-copy py-name">{title}</div>
          <div className="cx-visual">
            <Breath words={BREATH[locale]} />
            {photo}
          </div>
          <div className="cx-copy">
            {about}
            {actions}
            {next}
          </div>
        </div>
      );
    case 'psychiatry-03':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-copy">
            {title}
            {about}
            {actions}
            {next}
          </div>
          <div className="cx-visual">
            <Room />
            {photo}
          </div>
        </div>
      );
    case 'psychiatry-04':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual">
            <MindGarden />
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
    case 'psychiatry-05':
      return (
        <>
          <div className="cx-visual">
            <Dawn />
            {photo}
            <Hill />
          </div>
          <div className="py-meadow">
            <div className="ds-wrap cx-copy">
              {title}
              {about}
              {actions}
              {next}
            </div>
          </div>
        </>
      );
    case 'psychiatry-06':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual">
            <div className="py-doctor">{photo}</div>
            <p className="py-ask">{ASK[locale]}</p>
            <div className="py-reply" aria-hidden>
              <i />
              <i />
              <i />
            </div>
            {next}
          </div>
          <div className="cx-copy">
            {title}
            {about}
            {actions}
          </div>
        </div>
      );
    default:
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-copy">
            {title}
            {about}
            {actions}
          </div>
          <div className="cx-visual">
            <Untangle />
            {photo}
            {next}
          </div>
        </div>
      );
  }
}
