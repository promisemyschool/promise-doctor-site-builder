import type { KitModule } from '../kit/types';
import { generalScene } from './scene';
import { GeneralIcon, generalKind } from './icons';
import { Household } from './art';

export const general: KitModule = {
  scene: generalScene,
  Icon: GeneralIcon,
  Figure: Household,
  kindOf: generalKind,
  Mark: () => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M3 11.5L12 4l9 7.5M5.5 10v10h13V10M12 11v6M9 14h6" />
    </svg>
  ),
  figureLayouts: ['general-03', 'general-05', 'general-06'],
};
