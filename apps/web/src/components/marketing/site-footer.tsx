import Link from 'next/link';

export function MarketingFooter() {
  return (
    <footer className="mt-24 border-t border-[var(--color-rule)]" style={{ background: 'var(--color-surface)' }}>
      <div className="mx-auto max-w-6xl px-6 py-14">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <div className="display text-3xl leading-none">
              doctor<span className="gradient-text">site</span>
            </div>
            <p className="mt-3 max-w-sm text-sm" style={{ color: 'var(--color-ink-soft)' }}>
              Promise Lab builds digital presence for doctors: websites, search visibility, social profiles, and ongoing care.
            </p>
          </div>
          <div>
            <div className="eyebrow mb-3">Product</div>
            <Link href="/#catalogue" className="block py-1 text-sm">All templates</Link>
            <Link href="/#plans" className="block py-1 text-sm">Plans</Link>
            <Link href="/#services" className="block py-1 text-sm">Services</Link>
            <Link href="/login" className="block py-1 text-sm">Sign in</Link>
          </div>
          <div>
            <div className="eyebrow mb-3">Promise Lab</div>
            <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
              Md. Mahmudul Hasan
              <br />
              01977276758
              <br />
              mahmudul@promiselab.net
            </p>
          </div>
        </div>
        <div className="mt-12 border-t border-[var(--color-rule)] pt-5 text-xs" style={{ color: 'var(--color-muted)' }}>
          © 2026 DoctorSite · Promise Lab
        </div>
      </div>
    </footer>
  );
}
