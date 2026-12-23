import type { KitModule } from '../kit/types';
import { SkinBlock } from './figure';
import { SkinIcon, SkinMark, skinKind } from './icons';
import { dermatologyScene } from './scene';

export const dermatology: KitModule = {
  scene: dermatologyScene,
  Icon: SkinIcon,
  Figure: SkinBlock,
  kindOf: skinKind,
  Mark: SkinMark,
  figureLayouts: ['dermatology-01', 'dermatology-04', 'dermatology-06'],
};
