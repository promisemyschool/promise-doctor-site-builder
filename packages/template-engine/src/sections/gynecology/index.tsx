import type { KitModule } from '../kit/types';
import { CareFigure } from './figure';
import { GynecologyIcon, GynecologyMark, gynecologyKind } from './icons';
import { gynecologyScene } from './scene';

export const gynecology: KitModule = {
  scene: gynecologyScene,
  Icon: GynecologyIcon,
  Figure: CareFigure,
  Mark: GynecologyMark,
  kindOf: gynecologyKind,
  figureLayouts: ['gynecology-01', 'gynecology-02', 'gynecology-05'],
};
