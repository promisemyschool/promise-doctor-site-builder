import type { CSSProperties } from 'react';

/** CSS custom properties as a style object. */
export const vars = (v: Record<string, string | number>) => v as CSSProperties;
