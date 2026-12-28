'use client';

import {
  Children,
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { ArrowLeftIcon, ArrowRightIcon } from '../icons';

/** How many slides fit at once is decided per kind in site.css (`.ds-slider[data-kind]`). */
export type SliderKind = 'focus' | 'stories' | 'videos' | 'guides' | 'gallery' | 'posts' | 'services' | 'chambers' | 'qualifications';

/**
 * Horizontal slider built on native scroll-snap, so touch swipe, trackpads and
 * no-JS visitors all work without help. JS adds the arrows, the progress line
 * and dragging with a mouse. The controls hide when every slide already fits.
 */
export function Slider({
  kind,
  label,
  heading,
  labels,
  onActive,
  children,
}: {
  kind: SliderKind;
  /** Accessible name of the slider, normally the section title. */
  label: string;
  heading?: ReactNode;
  labels: { prev: string; next: string };
  /** Called with the slide being read: the first at the start of the row, the last at its end. */
  onActive?: (index: number) => void;
  children: ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const swallowClick = useRef(false);
  const [edges, setEdges] = useState({ overflow: false, start: true, end: false });
  const count = Children.count(children);
  const active = useRef(0);

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const overflow = max > 4;
    const next = {
      overflow,
      start: el.scrollLeft <= 4,
      end: el.scrollLeft >= max - 4,
    };
    setEdges((prev) =>
      prev.overflow === next.overflow && prev.start === next.start && prev.end === next.end
        ? prev
        : next,
    );
    if (line.current && overflow) {
      const size = el.clientWidth / el.scrollWidth;
      const at = Math.min(1, Math.max(0, el.scrollLeft / max));
      line.current.style.width = `${size * 100}%`;
      line.current.style.left = `${at * (1 - size) * 100}%`;
    }
    const index = overflow ? Math.round((el.scrollLeft / max) * (el.children.length - 1)) : 0;
    if (index !== active.current) {
      active.current = index;
      onActive?.(index);
    }
  }, [onActive]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      el.removeEventListener('scroll', measure);
      observer.disconnect();
    };
  }, [measure, count]);

  /** Scroll position that puts each slide at the start of the track. */
  function stops(el: HTMLElement) {
    const first = el.children[0] as HTMLElement | undefined;
    const max = el.scrollWidth - el.clientWidth;
    return Array.from(el.children).map((child) =>
      Math.min(max, (child as HTMLElement).offsetLeft - (first?.offsetLeft ?? 0)),
    );
  }

  function scrollTo(left: number) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.current?.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' });
  }

  function step(direction: 1 | -1) {
    const el = track.current;
    if (!el) return;
    const at = el.scrollLeft;
    const target =
      direction > 0
        ? stops(el).find((stop) => stop > at + 8)
        : stops(el)
            .reverse()
            .find((stop) => stop < at - 8);
    if (target !== undefined) scrollTo(target);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.target !== track.current) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key === 'ArrowRight' ? 1 : -1);
  }

  // Touch and pen already swipe natively; this only adds the same for a mouse.
  function onPointerDown(event: PointerEvent) {
    swallowClick.current = false;
    if (event.pointerType !== 'mouse' || event.button !== 0 || !edges.overflow) return;
    drag.current = { x: event.clientX, left: track.current?.scrollLeft ?? 0, moved: false };
  }
  function onPointerMove(event: PointerEvent) {
    const el = track.current;
    const start = drag.current;
    if (!el || !start) return;
    const delta = event.clientX - start.x;
    if (!start.moved) {
      if (Math.abs(delta) < 6) return;
      start.moved = true;
      el.setPointerCapture(event.pointerId);
      el.dataset.dragging = '';
    }
    el.scrollLeft = start.left - delta;
  }
  function onPointerEnd(event: PointerEvent) {
    const el = track.current;
    const start = drag.current;
    drag.current = null;
    if (!el || !start?.moved) return;
    swallowClick.current = event.type === 'pointerup';
    const all = stops(el);
    const delta = el.scrollLeft - start.left;
    const nearest = all.reduce(
      (best, stop) =>
        Math.abs(stop - el.scrollLeft) < Math.abs(best - el.scrollLeft) ? stop : best,
      all[0] ?? 0,
    );
    // A short flick still moves one slide in the direction of the drag.
    const flick =
      Math.abs(delta) > 40 && Math.abs(nearest - start.left) < 8
        ? delta > 0
          ? all.find((stop) => stop > start.left + 8)
          : [...all].reverse().find((stop) => stop < start.left - 8)
        : undefined;
    scrollTo(flick ?? nearest);
    // Snapping comes back once the glide has finished, or it would cut it short.
    window.setTimeout(() => {
      if (!drag.current?.moved) delete el.dataset.dragging;
    }, 450);
  }
  function onClickCapture(event: MouseEvent) {
    if (!swallowClick.current) return;
    swallowClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  }

  return (
    <div className="ds-slider" data-kind={kind} data-overflow={edges.overflow ? '' : undefined}>
      <div className="ds-slider-head">
        {heading}
        <div className="ds-slider-nav">
          <button
            type="button"
            className="ds-slider-arrow"
            aria-label={`${labels.prev}: ${label}`}
            disabled={edges.start}
            onClick={() => step(-1)}
          >
            <ArrowLeftIcon />
          </button>
          <button
            type="button"
            className="ds-slider-arrow"
            aria-label={`${labels.next}: ${label}`}
            disabled={edges.end}
            onClick={() => step(1)}
          >
            <ArrowRightIcon />
          </button>
        </div>
      </div>
      <div
        ref={track}
        className="ds-slider-track"
        role="group"
        aria-roledescription="carousel"
        aria-label={label}
        tabIndex={edges.overflow ? 0 : undefined}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={onClickCapture}
        onDragStart={(event) => event.preventDefault()}
      >
        {Children.map(children, (child, i) => (
          <div
            className="ds-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} / ${count}`}
          >
            {child}
          </div>
        ))}
      </div>
      <div className="ds-slider-line" aria-hidden>
        <span ref={line} />
      </div>
    </div>
  );
}
