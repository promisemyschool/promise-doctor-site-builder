import type { HeroParts } from '../kit/types';
import { BrainSlice, NervePath, Neuron, OneLine, SignIcon, type StrokeSign } from './art';
import { vars } from '../kit/vars';
import { Brain } from './brain';

const STROKE_SIGNS = {
  en: {
    title: 'Know the signs of a stroke',
    face: ['Face', 'One side droops'],
    arms: ['Arms', 'One arm drifts down'],
    speech: ['Speech', 'Words are slurred'],
    time: ['Time', 'Go to hospital at once'],
  },
  bn: {
    title: 'স্ট্রোকের লক্ষণ চিনুন',
    face: ['মুখ', 'এক পাশ বেঁকে যায়'],
    arms: ['হাত', 'এক হাত নেমে যায়'],
    speech: ['কথা', 'কথা জড়িয়ে যায়'],
    time: ['সময়', 'দেরি না করে হাসপাতালে যান'],
  },
};
const SIGNS: StrokeSign[] = ['face', 'arms', 'speech', 'time'];

/** The six neurology heroes: same content, six compositions. */
export function neuroScene({ layoutStyle, locale, title, about, actions, photo, next }: HeroParts) {
  const copy = (
    <div className="cx-copy">
      {title}
      {about}
      {actions}
    </div>
  );
  switch (layoutStyle) {
    case 'neurology-02':
      return (
        <div className="ds-wrap nr-long">
          <div className="nr-cell">
            <Neuron />
            {photo}
          </div>
          <div className="nr-below">
            <div className="cx-copy">{title}</div>
            <div className="cx-copy">
              {about}
              {actions}
            </div>
          </div>
          {next}
        </div>
      );
    case 'neurology-03':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual nr-facing">
            {photo}
            <OneLine />
            {next}
          </div>
          {copy}
        </div>
      );
    case 'neurology-04':
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual nr-pathway">
            <NervePath />
            {photo}
            {next}
          </div>
        </div>
      );
    case 'neurology-05':
      return (
        <div className="ds-wrap nr-scan">
          <div className="nr-film">
            <BrainSlice />
          </div>
          <div className="cx-copy">
            {title}
            {about}
            {actions}
            {next}
          </div>
          {photo}
        </div>
      );
    case 'neurology-06': {
      const text = STROKE_SIGNS[locale];
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual nr-fast">
            {photo}
            <div className="nr-signs">
              <p>{text.title}</p>
              <ul>
                {SIGNS.map((sign, i) => (
                  <li key={sign} style={vars({ '--i': i })}>
                    <SignIcon sign={sign} />
                    <span>
                      <b>{text[sign][0]}</b>
                      <small>{text[sign][1]}</small>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            {next}
          </div>
          {copy}
        </div>
      );
    }
    default:
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual nr-lobes">
            <Brain />
            {photo}
            {next}
          </div>
        </div>
      );
  }
}
