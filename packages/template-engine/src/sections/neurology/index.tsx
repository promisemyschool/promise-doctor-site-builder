import type { KitModule } from '../kit/types';
import { BrainFigure } from './figure';
import { NeuroIcon, neuroKind } from './icons';
import { neuroScene } from './scene';

/** A small brain in profile. */
function Mark() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M10 17.5A3.5 3.5 0 0 1 5 15.5A4 4 0 0 1 3.5 9A4.5 4.5 0 0 1 9 4.5A4.5 4.5 0 0 1 16.5 5A4 4 0 0 1 20.5 11A3.7 3.7 0 0 1 17.5 16.5C14.5 16.5 14 18 14 21.5M10 17.5C12.5 16.5 11 13 15 11.5" />
    </svg>
  );
}

export const neurology: KitModule = {
  scene: neuroScene,
  Icon: NeuroIcon,
  Figure: BrainFigure,
  kindOf: neuroKind,
  Mark,
  figureLayouts: ['neurology-02', 'neurology-04', 'neurology-06'],
};
