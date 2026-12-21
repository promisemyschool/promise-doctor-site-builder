import Link from 'next/link';

export function BrandMark({ className = '' }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <span
        aria-hidden
        className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] text-[15px] font-bold text-white"
        style={{ background: 'var(--color-primary)' }}
      >
        ✚
      </span>
      <span className="display whitespace-nowrap text-[1.25rem] leading-none sm:text-[1.45rem]">
        Doctor <em>Pages</em>
      </span>
    </span>
  );
}

export function MarketingHeader() {
  return (
    <header className="glass-nav sticky top-0 z-50">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 py-3.5">
        <Link href="/" aria-label="Doctor Pages home">
          <BrandMark />
        </Link>
        <nav className="hidden gap-8 md:flex">
          {[
            ['Examples', '/#reference-builds'],
            ['How it works', '/#process'],
            ['Templates', '/#catalogue'],
            ['Pricing', '/#plans'],
            ['Services', '/#services'],
          ].map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="text-[14px] font-medium transition-colors hover:text-[var(--color-foreground)]"
              style={{ color: 'var(--color-ink-soft)' }}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4">
          <Link href="/login" className="hidden text-[14px] font-medium md:inline" style={{ color: 'var(--color-ink-soft)' }}>
            Sign in
          </Link>
          <Link href="/register" className="btn-primary whitespace-nowrap" style={{ padding: '0.6rem 1.15rem', fontSize: '13px' }}>
            Create website
          </Link>
        </div>
      </div>
    </header>
  );
}
