import { FONT_OPTIONS } from '../fonts';
import type { ThemeConfig } from '../types';

export const font = (id: string) => FONT_OPTIONS.find((f) => f.id === id)!.stack;

/** One speciality's gallery entries and demo content. */
export interface SpecialityPack {
  /** Six, in slug order. */
  templates: Array<{ name: string; description: string; theme: Omit<ThemeConfig, 'layoutStyle' | 'revealAnimation'> }>;
  services: Array<{ name: string; description: string; duration: string; fee: string }>;
  /** Bangla for every English string above that visitors see. */
  bn: Record<string, string>;
}
