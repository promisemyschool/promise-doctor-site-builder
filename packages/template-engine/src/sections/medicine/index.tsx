import type { KitModule } from '../kit/types';
import { Torso } from './figure';
import { MedicineIcon, medicineKind } from './icons';
import { medicineScene } from './scene';

export const medicine: KitModule = {
  scene: medicineScene,
  Icon: MedicineIcon,
  Figure: () => <Torso />,
  kindOf: medicineKind,
  // The Rx sign
  Mark: () => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M5 17V4h5.5a4 4 0 0 1 0 8H5M10 12l9 9M19 13l-8 8" />
    </svg>
  ),
  figureLayouts: ['medicine-02', 'medicine-04', 'medicine-05'],
};
