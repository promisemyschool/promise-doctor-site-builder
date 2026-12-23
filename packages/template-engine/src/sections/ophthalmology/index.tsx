import type { KitModule } from '../kit/types';
import { EyeFigure } from './art';
import { EyeIcon, EyeMark, eyeKind } from './icons';
import { eyeScene } from './scene';

export const ophthalmology: KitModule = {
  scene: eyeScene,
  Icon: EyeIcon,
  Figure: EyeFigure,
  kindOf: eyeKind,
  Mark: EyeMark,
  figureLayouts: ['ophthalmology-01', 'ophthalmology-03', 'ophthalmology-05'],
};
