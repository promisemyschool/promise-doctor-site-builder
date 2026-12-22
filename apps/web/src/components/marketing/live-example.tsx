import Image from 'next/image';

const EXAMPLE_URL = 'https://mazhar-hpb.vercel.app/en/profile';

export function LiveExample() {
  return (
    <section id="live-example" className="mx-auto w-full max-w-7xl scroll-mt-24 px-6 pt-4">
      <div className="grid items-center gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
        <div>
          <div className="eyebrow">Live example</div>
          <h2 className="display mt-4 text-[clamp(1.8rem,3.4vw,2.6rem)]">
            A real site, <em>running live</em>.
          </h2>
          <p className="mt-5 text-lg font-semibold">Dr. Kazi Mazharul Islam</p>
          <p className="mt-1 max-w-sm text-[15px]" style={{ color: 'var(--color-ink-soft)' }}>
            HPB surgeon in Dhaka, with a full website in Bengali and English.
          </p>
          <a href={EXAMPLE_URL} target="_blank" rel="noopener noreferrer" className="btn-primary mt-7">
            Visit the live site <span aria-hidden>↗</span>
          </a>
        </div>
        {/* A screenshot, because the live site does not allow being embedded in a frame. */}
        <a
          href={EXAMPLE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="live-example lift-card"
          aria-label="Open Dr. Kazi Mazharul Islam's live website in a new tab"
        >
          <span className="ref-chrome">
            <span className="ref-dot" style={{ background: '#ef4444' }} />
            <span className="ref-dot" style={{ background: '#f59e0b' }} />
            <span className="ref-dot" style={{ background: '#10b981' }} />
            <span className="ref-host">mazhar-hpb.vercel.app/en/profile</span>
          </span>
          <Image
            src="/marketing/mazhar-profile.webp"
            alt="Profile page of Dr. Kazi Mazharul Islam's website"
            width={1600}
            height={1066}
            sizes="(min-width: 1024px) 720px, 100vw"
            className="h-auto w-full"
          />
        </a>
      </div>
    </section>
  );
}
