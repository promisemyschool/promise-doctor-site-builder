'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

export type ReferenceBuild = {
  slug: string;
  host: string;
  name: string;
  meta: string;
};

function ReferenceCard({ build }: { build: ReferenceBuild }) {
  const frameRef = useRef<HTMLAnchorElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = frameRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setVisible(true);
      },
      { rootMargin: '240px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Link
      ref={frameRef}
      href={`/site-demo/${build.slug}`}
      className="ref-card group"
      aria-label={`Open ${build.name} live site`}
    >
      <div className="ref-chrome">
        <span className="ref-dot" style={{ background: '#ef4444' }} />
        <span className="ref-dot" style={{ background: '#f59e0b' }} />
        <span className="ref-dot" style={{ background: '#10b981' }} />
        <span className="ref-host">{build.host}</span>
        <span className="ref-live">live</span>
      </div>
      <div className="ref-preview">
        {visible ? (
          <iframe
            src={`/site-demo/${build.slug}?thumb=1&lang=en`}
            title={`${build.name} live preview`}
            loading="lazy"
            tabIndex={-1}
            aria-hidden="true"
          />
        ) : null}
        <span className="ref-open">Open live ↗</span>
      </div>
      <div className="ref-caption">
        <div className="ref-name">{build.name}</div>
        <div className="ref-meta">{build.meta}</div>
      </div>
    </Link>
  );
}

export function ReferenceBuilds({ builds }: { builds: ReferenceBuild[] }) {
  const scroller = useRef<HTMLDivElement>(null);

  function scrollByCard(direction: number) {
    scroller.current?.scrollBy({ left: direction * 376, behavior: 'smooth' });
  }

  return (
    <section id="reference-builds" className="mx-auto w-full max-w-7xl px-6 pb-16 pt-4 md:pb-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">Live examples</div>
          <h2 className="display mt-4 text-[clamp(1.8rem,3.4vw,2.6rem)]">Real sites, <em>running live</em>.</h2>
          <p className="mt-2 max-w-xl text-sm" style={{ color: 'var(--color-ink-soft)' }}>
            Scroll through the reference builds. Each card is a live preview — open it to walk the full site.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="ref-nav" onClick={() => scrollByCard(-1)} aria-label="Previous reference builds">
            ←
          </button>
          <button type="button" className="ref-nav" onClick={() => scrollByCard(1)} aria-label="Next reference builds">
            →
          </button>
        </div>
      </div>
      <div ref={scroller} className="ref-scroll mt-5">
        {builds.map((build) => (
          <ReferenceCard key={build.slug} build={build} />
        ))}
      </div>
    </section>
  );
}
