'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

/**
 * Below 768px the children become a swipeable row with arrow buttons and a
 * progress line. From 768px up, `className` lays them out as a normal grid.
 */
export function SnapRow({
  as: Track = 'div',
  label,
  className = '',
  children,
}: {
  as?: 'div' | 'ol' | 'ul';
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  /** Where an arrow tap is heading, so quick taps add up instead of restarting. */
  const target = useRef<number | null>(null);
  const [view, setView] = useState({ start: true, end: false, offset: 0, size: 1 });

  const track = () => rootRef.current?.firstElementChild as HTMLElement | null;

  useEffect(() => {
    const el = track();
    if (!el) return;
    const release = () => {
      target.current = null;
    };
    const measure = () => {
      if (target.current !== null && Math.abs(el.scrollLeft - target.current) < 4) release();
      const max = el.scrollWidth - el.clientWidth;
      setView({
        start: el.scrollLeft <= 4,
        end: el.scrollLeft >= max - 4,
        offset: Math.max(0, el.scrollLeft) / el.scrollWidth,
        size: el.clientWidth / el.scrollWidth,
      });
    };
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    // A swipe or trackpad scroll takes over from the arrows.
    el.addEventListener('pointerdown', release);
    el.addEventListener('wheel', release, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      el.removeEventListener('scroll', measure);
      el.removeEventListener('pointerdown', release);
      el.removeEventListener('wheel', release);
      observer.disconnect();
    };
  }, [children]);

  const move = (direction: 1 | -1) => {
    const el = track();
    if (!el) return;
    const items = (Array.from(el.children) as HTMLElement[]).filter((c) => !c.ariaHidden);
    const step = items.length > 1 ? items[1].offsetLeft - items[0].offsetLeft : el.clientWidth;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const max = el.scrollWidth - el.clientWidth;
    const index = Math.round((target.current ?? el.scrollLeft) / step + direction * 0.51);
    const left = Math.min(max, Math.max(0, index * step));
    target.current = Math.abs(left - el.scrollLeft) < 4 ? null : left;
    el.scrollTo({ left, behavior: still ? 'auto' : 'smooth' });
  };

  return (
    <div ref={rootRef} className="snap-row" role="group" aria-label={label}>
      <Track className={`snap-track ${className}`}>{children}</Track>
      {view.start && view.end ? null : (
        <div className="snap-controls">
          <span className="snap-progress" aria-hidden>
            <span style={{ width: `${view.size * 100}%`, left: `${view.offset * 100}%` }} />
          </span>
          {/* aria-disabled rather than disabled, so focus is not lost at either end. */}
          <button type="button" aria-label="Previous" aria-disabled={view.start} onClick={() => move(-1)}>
            <ArrowLeft size={18} aria-hidden />
          </button>
          <button type="button" aria-label="Next" aria-disabled={view.end} onClick={() => move(1)}>
            <ArrowRight size={18} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
