import type { KitModule } from '../kit/types';
import { MindFigure } from './art';
import { MindIcon, MindMark, mindKind } from './icons';
import { mindScene } from './scene';

export const psychiatry: KitModule = {
  scene: mindScene,
  Icon: MindIcon,
  Figure: MindFigure,
  kindOf: mindKind,
  Mark: MindMark,
  figureLayouts: ['psychiatry-02', 'psychiatry-03', 'psychiatry-06'],
};
