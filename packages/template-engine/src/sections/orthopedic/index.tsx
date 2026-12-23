import type { KitModule } from '../kit/types';
import { Skeleton } from './figure';
import { OrthoIcon, OrthoMark, orthoKind } from './icons';
import { orthoScene } from './scene';

export const orthopedic: KitModule = {
  scene: orthoScene,
  Icon: OrthoIcon,
  Figure: Skeleton,
  Mark: OrthoMark,
  kindOf: orthoKind,
  figureLayouts: ['orthopedic-02', 'orthopedic-04', 'orthopedic-05'],
};
