import type { RevealAnimation, RevealStyle } from './types';

export const REVEAL_STYLES: RevealStyle[] = [
  'none',
  'fade',
  'fade-up',
  'fade-down',
  'slide-left',
  'slide-right',
  'zoom',
  'blur',
];

export function isRevealStyle(value: unknown): value is RevealStyle {
  return typeof value === 'string' && REVEAL_STYLES.includes(value as RevealStyle);
}

export const defaultReveal: RevealAnimation = {
  style: 'none',
  duration: 'normal',
  stagger: true,
  once: true,
  easing: 'ease-out',
};

export function resolveReveal(raw?: Partial<RevealAnimation> | null): RevealAnimation {
  const r = raw && typeof raw === 'object' ? raw : {};
  return {
    style: isRevealStyle(r.style) ? r.style : defaultReveal.style,
    duration: ['fast', 'normal', 'slow'].includes(r.duration as string)
      ? (r.duration as RevealAnimation['duration'])
      : defaultReveal.duration,
    stagger: typeof r.stagger === 'boolean' ? r.stagger : defaultReveal.stagger,
    once: typeof r.once === 'boolean' ? r.once : defaultReveal.once,
    easing: r.easing === 'spring' ? 'spring' : 'ease-out',
  };
}
