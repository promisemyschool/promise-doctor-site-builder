'use client';

import { useEffect, useState } from 'react';

export type HeroSlide = { url: string; alt: string };

export function HeroCarousel({
  slides,
  variant = 'portrait',
}: {
  slides: HeroSlide[];
  variant?: 'portrait' | 'banner';
}) {
  const [index, setIndex] = useState(0);
  const safe = slides.filter((slide) => slide.url);
  const current = safe[index] || safe[0];

  useEffect(() => {
    if (safe.length < 2) return;
    const timer = window.setInterval(() => {
      setIndex((value) => (value + 1) % safe.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [safe.length]);

  if (!current) return null;

  return (
    <div className={variant === 'banner' ? 'ds-hero-carousel ds-hero-carousel-banner' : 'ds-hero-carousel'}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={current.url} alt={current.alt} width={640} height={610} fetchPriority="high" />
      {safe.length > 1 ? (
        <div className="ds-hero-dots" role="tablist" aria-label="Hero images">
          {safe.map((slide, slideIndex) => (
            <button
              key={`${slide.url}-${slideIndex}`}
              type="button"
              aria-label={`Show image ${slideIndex + 1}`}
              aria-selected={slideIndex === index}
              className={slideIndex === index ? 'is-active' : ''}
              onClick={() => setIndex(slideIndex)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
