import type { HeroParts } from '../kit/types';
import { DoseDay, PaperClip, Prescription, Thermometer, TubeRack } from './art';
import { Torso } from './figure';

/** The internal medicine heroes. `medicine-01` keeps the Signature design, so it only falls back here. */
export function medicineScene({ layoutStyle, locale, title, about, actions, photo, next }: HeroParts) {
  const bn = locale === 'bn';
  const digits = (n: number) => (bn ? n.toLocaleString('bn-BD') : String(n));
  const copy = (
    <div className="cx-copy">
      {title}
      {about}
      {actions}
    </div>
  );

  switch (layoutStyle) {
    case 'medicine-03':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual md-pair">
            <Torso className="md-tour" />
            {photo}
            {next}
          </div>
          {copy}
        </div>
      );
    case 'medicine-04':
      return (
        <div className="ds-wrap">
          <div className="md-day">
            <DoseDay digits={digits} bn={bn} />
            {photo}
          </div>
          <div className="md-below">
            <div>{title}</div>
            <div>
              {about}
              {actions}
              {next}
            </div>
          </div>
        </div>
      );
    case 'medicine-05':
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual md-lab">
            <TubeRack />
            {photo}
            {next}
          </div>
        </div>
      );
    case 'medicine-06':
      return (
        <div className="ds-wrap cx-hero-grid">
          <div className="cx-visual md-pad">
            <Prescription />
            <div className="md-print">
              {photo}
              <PaperClip />
            </div>
            {next}
          </div>
          {copy}
        </div>
      );
    default:
      return (
        <div className="ds-wrap cx-hero-grid">
          {copy}
          <div className="cx-visual md-temp">
            <Thermometer digits={digits} bn={bn} />
            {photo}
            {next}
          </div>
        </div>
      );
  }
}
