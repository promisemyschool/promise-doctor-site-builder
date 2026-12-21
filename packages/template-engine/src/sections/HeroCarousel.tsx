'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

export type HeroSlide = {
  imageUrl: string;
  mobileImageUrl?: string;
  alt: string;
  position: 'left' | 'center' | 'right';
  focal?: { x: number; y: number };
  /** Text + buttons for this slide (rendered on the server). */
  content: ReactNode;
};

export type HeroCarouselSettings = {
  autoplay: boolean;
  interval: number;
  transition: 'fade' | 'slide' | 'zoom' | 'kenburns';
  showArrows: boolean;
  showDots: boolean;
  pauseOnHover: boolean;
  loop: boolean;
  height: 'medium' | 'large' | 'full';
  overlayStyle: string;
  tone: 'dark' | 'light';
};

export function HeroCarousel({
  slides,
  settings,
  preview = false,
  labels,
}: {
  slides: HeroSlide[];
  settings: HeroCarouselSettings;
  /** Builder preview: never autoplay so the slide being edited stays put. */
  preview?: boolean;
  labels: { region: string; prev: string; next: string; pause: string; play: string };
}) {
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reduced, setReduced] = useState(false);
  const touch = useRef<{ x: number } | null>(null);
  const count = slides.length;

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(media.matches);
    const onMedia = () => setReduced(media.matches);
    const onVisible = () => setHidden(document.hidden);
    media.addEventListener('change', onMedia);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      media.removeEventListener('change', onMedia);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const go = useCallback(
    (next: number) => {
      if (count < 2) return;
      if (next < 0) setIndex(settings.loop ? count - 1 : 0);
      else if (next >= count) setIndex(settings.loop ? 0 : count - 1);
      else setIndex(next);
    },
    [count, settings.loop],
  );

  const autoplay = settings.autoplay && !preview && !reduced && count > 1;
  const running =
    autoplay && !userPaused && !hidden && !(settings.pauseOnHover && hovered);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(
      () => go(index + 1),
      Math.max(3, settings.interval) * 1000,
    );
    return () => window.clearTimeout(timer);
  }, [running, index, go, settings.interval]);

  if (!count) return null;

  return (
    <section
      className="ds-hero ds-hero-media ds-hero-slider"
      id="home"
      role="region"
      aria-roledescription="carousel"
      aria-label={labels.region}
      tabIndex={0}
      data-tone={settings.tone}
      data-height={settings.height}
      data-transition={settings.transition}
      data-overlay={settings.overlayStyle}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') go(index - 1);
        if (event.key === 'ArrowRight') go(index + 1);
      }}
      onPointerDown={(event) => {
        touch.current = { x: event.clientX };
      }}
      onPointerUp={(event) => {
        const start = touch.current;
        touch.current = null;
        if (!start) return;
        const delta = event.clientX - start.x;
        if (Math.abs(delta) > 50) go(index + (delta < 0 ? 1 : -1));
      }}
    >
      <div className="ds-hero-track" aria-live={running ? 'off' : 'polite'}>
        {slides.map((slide, i) => {
          const active = i === index;
          const state = active ? 'is-active' : i < index ? 'is-before' : 'is-after';
          return (
            <div
              key={i}
              className={`ds-hero-slide ${state}`}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${count}`}
              aria-hidden={!active}
              inert={!active}
              data-position={slide.position}
            >
              {slide.imageUrl ? (
                <picture>
                  {slide.mobileImageUrl ? (
                    <source media="(max-width: 640px)" srcSet={slide.mobileImageUrl} />
                  ) : null}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    className="ds-hero-bg"
                    src={slide.imageUrl}
                    alt={slide.alt}
                    width={1600}
                    height={900}
                    loading={i === 0 ? 'eager' : 'lazy'}
                    fetchPriority={i === 0 ? 'high' : 'auto'}
                    style={
                      slide.focal
                        ? { objectPosition: `${slide.focal.x}% ${slide.focal.y}%` }
                        : undefined
                    }
                  />
                </picture>
              ) : null}
              <div className="ds-hero-shade" aria-hidden />
              <div className="ds-wrap ds-hero-media-inner">
                <div className="ds-hero-media-copy">{slide.content}</div>
              </div>
            </div>
          );
        })}
      </div>

      {count > 1 && settings.showArrows ? (
        <>
          <button
            type="button"
            className="ds-hero-arrow ds-hero-prev"
            aria-label={labels.prev}
            onClick={() => go(index - 1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="ds-hero-arrow ds-hero-next"
            aria-label={labels.next}
            onClick={() => go(index + 1)}
          >
            ›
          </button>
        </>
      ) : null}

      {count > 1 ? (
        <div className="ds-hero-controls">
          {autoplay ? (
            <button
              type="button"
              className="ds-hero-pause"
              aria-label={userPaused ? labels.play : labels.pause}
              onClick={() => setUserPaused((v) => !v)}
            >
              {userPaused ? '▶' : '❚❚'}
            </button>
          ) : null}
          {settings.showDots ? (
            <div className="ds-hero-dots">
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`${i + 1} / ${count}`}
                  aria-current={i === index}
                  className={i === index ? 'is-active' : ''}
                  onClick={() => go(i)}
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
