/* Dentistry */
import type { KitModule } from '../kit/types';
import { dentalScene } from './scene';
import { DentalIcon, DentalMark, dentalKind } from './icons';
import { ToothSection } from './figure';

export const dental: KitModule = {
  scene: dentalScene,
  Icon: DentalIcon,
  Figure: ToothSection,
  kindOf: dentalKind,
  Mark: DentalMark,
  figureLayouts: ['dental-02', 'dental-03', 'dental-06'],
};
