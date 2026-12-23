import Link from 'next/link';
import { BrandMark } from './site-header';
import { WhatsAppChat } from './whatsapp-chat';

export function MarketingFooter() {
  return (
    <footer className="mt-20 border-t border-[var(--color-rule)]" style={{ background: 'var(--color-surface)' }}>
      <div className="mx-auto max-w-7xl px-6 py-14">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <BrandMark />
            <p className="mt-4 max-w-sm text-sm leading-relaxed" style={{ color: 'var(--color-ink-soft)' }}>
              Promise Lab builds digital presence for doctors: websites, search visibility, social profiles, and ongoing care.
            </p>
          </div>
          <div>
            <div className="typed-label mb-4">Product</div>
            <Link href="/#catalogue" className="block py-1 text-sm">Templates</Link>
            <Link href="/#plans" className="block py-1 text-sm">Pricing</Link>
            <Link href="/#services" className="block py-1 text-sm">Services</Link>
            <Link href="/login" className="block py-1 text-sm">Sign in</Link>
          </div>
          <div id="contact" className="scroll-mt-24">
            <div className="typed-label mb-4">Contact Promise Lab</div>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--color-ink-soft)' }}>
              Md. Mahmudul Hasan
              <br />
              <a href="tel:+8801977276758" className="font-semibold underline">01977276758</a>
              <br />
              <a href="mailto:mahmudul@promiselab.net" className="font-semibold underline">mahmudul@promiselab.net</a>
            </p>
          </div>
        </div>
        <div className="mt-12 flex flex-wrap justify-between gap-2 border-t border-[var(--color-rule)] pt-6 text-xs" style={{ color: 'var(--color-muted)' }}>
          <span>© 2026 Doctor Pages · Promise Lab</span>
          <span className="flex gap-4">
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/data-processing">Patient data</Link>
          </span>
        </div>
      </div>
      <WhatsAppChat />
    </footer>
  );
}
