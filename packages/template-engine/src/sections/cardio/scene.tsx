import type { HeroParts } from '../kit/types';
import { CoronaryHeart, HeartEcho, PressureGauge, Stethoscope, Trace } from './art';
import { Heart } from './heart';

/** The six cardiology heroes: same content, six compositions. */
export function cardioScene({ layoutStyle, locale, title, about, actions, photo, next }: HeroParts) {
  switch (layoutStyle) {
    case 'cardio-echo':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-copy">
            {title}
            {about}
            {actions}
          </div>
          <div className="cx-resound">
            <HeartEcho />
            {photo}
            {next}
          </div>
        </div>
      );
    case 'cardio-listen':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-listen">
            <Stethoscope />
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
    case 'cardio-vessel':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-copy">
            {title}
            {about}
            {actions}
          </div>
          <div className="cx-film">
            <CoronaryHeart />
            {photo}
            {next}
          </div>
        </div>
      );
    case 'cardio-pressure':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-cuff">
            <PressureGauge
              digits={(n) => (locale === 'bn' ? n.toLocaleString('bn-BD') : String(n))}
              label={locale === 'bn' ? 'রক্তচাপ মাপার যন্ত্র, ১২০-তে স্থির' : 'Blood pressure gauge resting at 120'}
            />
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
    case 'cardio-chambers':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-copy">
            {title}
            {about}
            {actions}
          </div>
          <div className="cx-four">
            <svg className="pipes" viewBox="0 0 600 600" aria-hidden focusable="false">
              <path className="blue" d="M112 130V-34" strokeWidth="50" />
              <path className="red" d="M326 330V46C326 -34 420 -44 446 26" strokeWidth="50" />
              <path className="red" d="M352 -8L340 -62M388 -24V-74M420 -10L436 -58" strokeWidth="19" />
              <path className="blue" d="M272 330V84C272 34 232 24 206 14" strokeWidth="46" />
              <path className="dots" d="M112 -40V130M206 14C232 24 272 34 272 84V200" />
              <path className="dots up" d="M326 200V46C326 -34 420 -44 446 26" />
            </svg>
            <div className="ra" />
            <div className="la">{photo}</div>
            <div className="rv" />
            <div className="lv">{next}</div>
            <svg viewBox="0 0 600 600" aria-hidden focusable="false">
              <g className="flow">
                <path d="M112 -40V120C112 200 148 220 148 300C148 420 262 440 262 306" />
                <path d="M452 306C452 372 338 384 338 306" />
              </g>
              <g className="leaflets">
                <path className="left" d="M92 300L148 300" />
                <path className="right" d="M208 300L152 300" />
                <path className="left" d="M392 300L448 300" />
                <path className="right" d="M508 300L452 300" />
              </g>
            </svg>
          </div>
        </div>
      );
    default:
      return (
        <>
          <div className="ds-wrap cx-hero-grid">
            <div className="cx-copy">
              {title}
              {about}
              {actions}
            </div>
            <div className="cx-bedside">
              {photo}
              <Heart className="ch-beating" />
              {next}
            </div>
          </div>
          <Trace beats={9} />
        </>
      );
  }
}
