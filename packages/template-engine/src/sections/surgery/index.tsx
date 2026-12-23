import type { KitModule } from '../kit/types';
import { SurgeryFigure } from './figure';
import { SurgeryIcon, SurgeryMark, surgeryKind } from './icons';
import { surgeryScene } from './scene';

export const surgery: KitModule = {
  scene: surgeryScene,
  Icon: SurgeryIcon,
  Figure: SurgeryFigure,
  kindOf: surgeryKind,
  Mark: SurgeryMark,
  figureLayouts: ['surgery-01', 'surgery-03', 'surgery-05'],
};
