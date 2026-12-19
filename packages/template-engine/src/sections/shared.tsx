import type { CSSProperties, ReactNode } from 'react';

export const sectionPad: CSSProperties = {
  padding: '0',
  maxWidth: '1160px',
  margin: '0 auto',
  width: 'min(1160px, 90%)',
};

export const sectionPadWide: CSSProperties = {
  padding: '4.5rem clamp(1.25rem, 4vw, 3.5rem)',
  width: '100%',
};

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
  const backgrounds: Record<string, string> = {
    default: 'transparent',
    surface: 'var(--ds-surface)',
    band: 'var(--ds-primary)',
    muted: 'color-mix(in srgb, var(--ds-primary) 6%, var(--ds-bg))',
  };

  return (
    <section
      id={id}
      className="ds-section"
      style={{
        background: backgrounds[tone],
        color: tone === 'band' ? '#fff' : 'inherit',
        padding: '0.4rem 0',
        ...style,
      }}
    >
      <div style={sectionPad}>{children}</div>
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
    <div style={{ marginBottom: '2rem', maxWidth: '40rem' }}>
      <h2
        style={{
          fontFamily: 'var(--ds-heading-font)',
          fontSize: 'clamp(1.6rem, 2.4vw, 2.15rem)',
          fontWeight: 600,
          letterSpacing: '-0.02em',
          margin: 0,
          color: light ? '#fff' : 'var(--ds-text)',
        }}
      >
        {title}
      </h2>
      {description ? (
        <p
          style={{
            margin: '0.65rem 0 0',
            color: light
              ? 'rgba(255,255,255,0.82)'
              : 'var(--ds-muted)',
            lineHeight: 1.6,
            fontSize: '1.02rem',
          }}
        >
          {description}
        </p>
      ) : null}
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
    <a
      href={href}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.5rem',
        padding: '0.85rem 1.35rem',
        borderRadius: '12px',
        background: inverted ? '#fff' : 'var(--ds-primary)',
        color: inverted ? 'var(--ds-primary)' : '#fff',
        fontWeight: 600,
        fontSize: '0.95rem',
        textDecoration: 'none',
        boxShadow: '0 10px 30px rgba(15, 118, 110, 0.18)',
      }}
    >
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
