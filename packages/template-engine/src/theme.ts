import type { CSSProperties } from 'react';
import {
  DEFAULT_BODY_FONT,
  DEFAULT_HEADING_FONT,
  sanitizeFontStack,
} from './fonts';
import type { ThemeConfig } from './types';

export const defaultTheme: ThemeConfig = {
  primaryColor: '#0f766e',
  secondaryColor: '#134e4a',
  accentColor: '#0d9488',
  backgroundColor: '#f4faf8',
  surfaceColor: '#ffffff',
  textColor: '#0f172a',
  mutedTextColor: '#64748b',
  fontHeading: DEFAULT_HEADING_FONT,
  fontBody: DEFAULT_BODY_FONT,
  borderRadius: '16px',
  layoutStyle: 'split-hero',
};

export function themeToCssVars(theme: ThemeConfig): CSSProperties {
  return {
    ['--ds-primary' as string]: theme.primaryColor,
    ['--ds-secondary' as string]: theme.secondaryColor,
    ['--ds-accent' as string]: theme.accentColor,
    ['--ds-bg' as string]: theme.backgroundColor,
    ['--ds-surface' as string]: theme.surfaceColor,
    ['--ds-text' as string]: theme.textColor,
    ['--ds-muted' as string]: theme.mutedTextColor,
    ['--ds-muted-base' as string]: theme.mutedTextColor,
    ['--ds-text-base' as string]: theme.textColor,
    ['--ds-heading-font' as string]: sanitizeFontStack(
      theme.fontHeading,
      defaultTheme.fontHeading || DEFAULT_HEADING_FONT,
    ),
    ['--ds-body-font' as string]: sanitizeFontStack(
      theme.fontBody,
      defaultTheme.fontBody || DEFAULT_BODY_FONT,
    ),
    ['--ds-radius' as string]: theme.borderRadius || '12px',
    backgroundColor: theme.backgroundColor,
    color: theme.textColor,
    fontFamily: sanitizeFontStack(
      theme.fontBody,
      defaultTheme.fontBody || DEFAULT_BODY_FONT,
    ),
  };
}

export function mergeTheme(partial?: Partial<ThemeConfig>): ThemeConfig {
  const merged = { ...defaultTheme, ...partial };
  return {
    ...merged,
    fontHeading: sanitizeFontStack(
      merged.fontHeading,
      defaultTheme.fontHeading || DEFAULT_HEADING_FONT,
    ),
    fontBody: sanitizeFontStack(
      merged.fontBody,
      defaultTheme.fontBody || DEFAULT_BODY_FONT,
    ),
  };
}
