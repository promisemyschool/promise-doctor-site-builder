import { MarketingHeader } from '@/components/marketing/site-header';
import { MarketingFooter } from '@/components/marketing/site-footer';
import { MARKETING_METADATA } from '@/lib/marketing-metadata';
import '../marketing.css';

export const metadata = MARKETING_METADATA;

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="ds-marketing">
      <MarketingHeader />
      <main className="mx-auto w-full max-w-3xl px-6 py-14">
        <article className="legal-doc space-y-5 text-[15px] leading-relaxed text-slate-700 [&_h1]:font-[family-name:var(--font-display)] [&_h1]:text-3xl [&_h1]:text-slate-900 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-slate-900 [&_li]:ml-5 [&_li]:list-disc [&_li]:py-0.5 [&_a]:text-teal-700 [&_a]:underline">
          {children}
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}
