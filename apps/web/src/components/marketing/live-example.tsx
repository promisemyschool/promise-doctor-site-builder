import Image from 'next/image';
import { SnapRow } from './snap-row';

/** Real, published doctor sites. Add an entry and a 1600×1066 screenshot to show another one. */
const LIVE_SITES = [
  {
    name: 'Dr. Md. Shahidur Rahman Milon',
    summary: 'Medicine specialist in Gazipur, with chamber days, procedures and booking on one page.',
    url: 'https://milon.doctorpages.site',
    image: '/marketing/milon-home.webp',
    alt: "Home page of Dr. Md. Shahidur Rahman Milon's website",
  },
  {
    name: 'Dr. Kazi Mazharul Islam',
    summary: 'HPB surgeon in Dhaka, with a full website in Bengali and English.',
    url: 'https://mazhar-hpb.vercel.app/en/profile',
    image: '/marketing/mazhar-profile.webp',
    alt: "Profile page of Dr. Kazi Mazharul Islam's website",
  },
] as const;

export function LiveExample() {
  return (
    <section id="live-example" className="mx-auto w-full max-w-7xl scroll-mt-24 px-6 pt-10 md:pt-16">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="eyebrow">Live examples</div>
          <h2 className="display mt-5 text-[clamp(2.2rem,4.4vw,3.6rem)]">
            Real doctors, <em>running live</em>.
          </h2>
        </div>
        <p className="max-w-sm text-[15px]" style={{ color: 'var(--color-ink-soft)' }}>
          These are real doctors’ websites, online now. Open one and look around.
        </p>
      </div>
      <div className="mt-8 md:mt-10">
        <SnapRow as="ul" label="Live examples" className="md:grid md:grid-cols-2 md:gap-6 lg:gap-8">
          {LIVE_SITES.map((site) => (
            <li key={site.url}>
              <a href={site.url} target="_blank" rel="noopener noreferrer" className="live-example lift-card group">
                <span className="ref-chrome">
                  <span className="ref-dot" style={{ background: '#ef4444' }} />
                  <span className="ref-dot" style={{ background: '#f59e0b' }} />
                  <span className="ref-dot" style={{ background: '#10b981' }} />
                  <span className="ref-host">{site.url.replace('https://', '')}</span>
                </span>
                {/* A screenshot, because live sites do not allow being embedded in a frame. */}
                <span className="live-shot">
                  <Image src={site.image} alt={site.alt} width={1600} height={1066} sizes="(min-width: 768px) 600px, 100vw" />
                </span>
                <span className="flex flex-1 flex-col p-6 md:p-7">
                  <span className="display text-[1.5rem]">{site.name}</span>
                  <span className="mt-2 max-w-md text-[14.5px] leading-relaxed" style={{ color: 'var(--color-ink-soft)' }}>
                    {site.summary}
                  </span>
                  <span className="mt-auto pt-5 text-[13px] font-semibold" style={{ color: 'var(--color-primary)' }}>
                    Visit the live site <span aria-hidden>↗</span>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </span>
                </span>
              </a>
            </li>
          ))}
        </SnapRow>
      </div>
    </section>
  );
}
