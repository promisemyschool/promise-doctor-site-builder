import type { HeroParts } from '../kit/types';
import { Airway, EarTile, HeadMirror, HearingChart, ListeningEar, NoseTile, PathOfSound, ThroatTile } from './art';

/** The six ENT heroes: same content, six compositions. */
export function entScene({ layoutStyle, locale, title, about, actions, photo, next }: HeroParts) {
  const bn = locale === 'bn';
  switch (layoutStyle) {
    case 'ent-02':
      return (
        <div className="ds-wrap">
          <div className="en-sound">
            <PathOfSound />
            {photo}
          </div>
          <div className="en-below">
            <div className="cx-copy">{title}</div>
            <div className="cx-copy">
              {about}
              {actions}
              {next}
            </div>
          </div>
        </div>
      );
    case 'ent-03':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual en-three">
            <ul>
              <li><EarTile />{bn ? 'কান' : 'Ear'}</li>
              <li><NoseTile />{bn ? 'নাক' : 'Nose'}</li>
              <li><ThroatTile />{bn ? 'গলা' : 'Throat'}</li>
            </ul>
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
    case 'ent-04':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-copy">
            {title}
            {about}
            {actions}
            {next}
          </div>
          <div className="cx-visual en-breath">
            <Airway breath />
            {photo}
          </div>
        </div>
      );
    case 'ent-05':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual en-light">
            <HeadMirror />
            {photo}
            {next}
          </div>
          <div className="cx-copy">
            {title}
            {about}
            {actions}
          </div>
        </div>
      );
    case 'ent-06':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-copy">
            {title}
            {about}
            {actions}
            {next}
          </div>
          <div className="cx-visual en-test">
            <HearingChart
              digits={(n) => (bn ? n.toLocaleString('bn-BD', { useGrouping: false }) : String(n))}
              words={
                bn
                  ? { label: 'হিয়ারিং টেস্টের নমুনা চার্ট, দুই কানই স্বাভাবিক', normal: 'স্বাভাবিক শ্রবণ', right: 'ডান কান', left: 'বাম কান', whisper: 'ফিসফিস', talk: 'কথাবার্তা', traffic: 'যানবাহন' }
                  : { label: 'Sample hearing test chart, both ears in the normal range', normal: 'Normal hearing', right: 'Right ear', left: 'Left ear', whisper: 'Whisper', talk: 'Conversation', traffic: 'Traffic' }
              }
            />
            {photo}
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
          <div className="cx-visual en-listen">
            <ListeningEar />
            {photo}
            <ListeningEar front />
            {next}
          </div>
        </div>
      );
  }
}
