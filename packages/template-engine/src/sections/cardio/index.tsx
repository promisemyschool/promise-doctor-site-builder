import type { KitModule } from '../kit/types';
import { cardioScene } from './scene';
import { CardioIcon, cardioKind } from './icons';
import { Heart } from './heart';

export const cardio: KitModule = {
  scene: cardioScene,
  Icon: CardioIcon,
  Figure: () => <Heart className="ch-beating" />,
  kindOf: cardioKind,
  figureLayouts: ['cardio-rhythm', 'cardio-listen', 'cardio-vessel'],
};
