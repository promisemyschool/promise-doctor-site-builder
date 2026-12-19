import Link from 'next/link';

export function MarketingHeader() {
  return (
    <header className="glass-nav sticky top-0 z-50">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-4">
        <Link href="/" className="flex items-baseline gap-3">
          <span className="display text-2xl leading-none">
            doctor<span className="gradient-text">pages</span>
          </span>
          <span className="typed-label hidden sm:inline">Promise Lab</span>
        </Link>
        <nav className="hidden gap-7 md:flex">
          {[
            ['Services', '/#services'],
            ['Catalogue', '/#catalogue'],
            ['Plans', '/#plans'],
            ['Process', '/#process'],
          ].map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="text-[13px] font-medium"
              style={{ color: 'var(--color-ink-soft)' }}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="hidden text-[13px] font-medium md:inline"
            style={{ color: 'var(--color-muted)' }}
          >
            Sign in
          </Link>
          <Link href="/register" className="btn-primary text-[12px]" style={{ padding: '0.55rem 1.1rem' }}>
            Create website
          </Link>
        </div>
      </div>
    </header>
  );
}
