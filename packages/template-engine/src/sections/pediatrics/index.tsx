import type { KitModule } from '../kit/types';
import { TeddyFigure } from './figure';
import { ChildIcon, TeddyMark, childKind } from './icons';
import { pediatricScene } from './scene';

export const pediatrics: KitModule = {
  scene: pediatricScene,
  Icon: ChildIcon,
  Figure: TeddyFigure,
  Mark: TeddyMark,
  kindOf: childKind,
  figureLayouts: ['pediatrics-02', 'pediatrics-03', 'pediatrics-05'],
};
