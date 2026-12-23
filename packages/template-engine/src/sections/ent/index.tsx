import type { KitModule } from '../kit/types';
import { Airway } from './art';
import { EntIcon, EntMark, entKind } from './icons';
import { entScene } from './scene';

export const ent: KitModule = {
  scene: entScene,
  Icon: EntIcon,
  Figure: () => <Airway />,
  kindOf: entKind,
  Mark: EntMark,
  figureLayouts: ['ent-01', 'ent-03', 'ent-05'],
};
