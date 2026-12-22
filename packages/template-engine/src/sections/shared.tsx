import type { CSSProperties, ReactNode } from 'react';

export function SectionShell({
  id,
  children,
  tone = 'default',
  style,
}: {
  id?: string;
  children: ReactNode;
  tone?: 'default' | 'surface' | 'band' | 'muted';
  style?: CSSProperties;
}) {
  // Layouts recolour or re-space sections through these variables.
  const backgrounds: Record<string, string> = {
    default: 'var(--ds-tone-default, transparent)',
    surface: 'var(--ds-tone-surface, var(--ds-surface))',
    band: 'var(--ds-tone-band, var(--ds-primary))',
    muted: 'var(--ds-tone-muted, color-mix(in srgb, var(--ds-primary) 6%, var(--ds-bg)))',
  };

  return (
    <section
      id={id}
      className="ds-section"
      data-section={id}
      style={{
        background: backgrounds[tone],
        color: tone === 'band' ? '#fff' : 'inherit',
        padding: 'var(--ds-section-pad, 0.4rem 0)',
        ...style,
      }}
    >
      <div className="ds-wrap ds-section-inner">{children}</div>
    </section>
  );
}

export function SectionHeading({
  title,
  description,
  light,
}: {
  title: string;
  description?: string;
  light?: boolean;
}) {
  return (
    <div className="ds-heading" data-light={light ? '' : undefined}>
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
    </div>
  );
}

export function PrimaryButton({
  href,
  children,
  inverted,
}: {
  href: string;
  children: ReactNode;
  inverted?: boolean;
}) {
  return (
    <a className={inverted ? 'ds-btn ds-btn-invert' : 'ds-btn'} href={href}>
      {children}
    </a>
  );
}

export function GhostButton({
  href,
  children,
  light,
}: {
  href: string;
  children: ReactNode;
  light?: boolean;
}) {
  return (
    <a
      href={href}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0.85rem 1.2rem',
        borderRadius: '12px',
        border: light
          ? '1px solid rgba(255,255,255,0.45)'
          : '1px solid color-mix(in srgb, var(--ds-primary) 28%, transparent)',
        color: light ? '#fff' : 'var(--ds-secondary)',
        fontWeight: 600,
        fontSize: '0.95rem',
        textDecoration: 'none',
        background: 'transparent',
      }}
    >
      {children}
    </a>
  );
}

export function EmptyHint({ label }: { label: string }) {
  return (
    <p style={{ color: 'var(--ds-muted)', fontSize: '0.95rem', margin: 0 }}>
      {label}
    </p>
  );
}
