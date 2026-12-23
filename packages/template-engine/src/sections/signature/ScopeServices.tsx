'use client';

import { useEffect, useRef, useState } from 'react';
import { localDigits } from '../../visits';
import type { SiteLocale } from '../../i18n';

type View = 'tunnel' | 'folds' | 'band' | 'snare' | 'fluid' | 'pulse';
export type ScopeItem = { name: string; description?: string; duration?: string; fee?: string };

/** Which drawing suits a service, from its own name in either language. */
function viewFor(name: string): View {
  if (/ligation|band|varic|evl|লাইগেশন/i.test(name)) return 'band';
  if (/polyp|পলিপ/i.test(name)) return 'snare';
  if (/colon|sigmoid|কোলন/i.test(name)) return 'folds';
  if (/scop|স্কোপি/i.test(name)) return 'tunnel';
  if (/fluid|ascit|aspirat|tap|ফ্লুইড|অ্যাসপিরেশন/i.test(name)) return 'fluid';
  return 'pulse';
}

const RINGS = [0, 1, 2, 3, 4];

function Drawing({ view }: { view: View }) {
  switch (view) {
    case 'tunnel':
      return (
        <g className="sig-v-tunnel">
          {RINGS.map((i) => (
            <path key={i} style={{ ['--i' as string]: i }} d="M100 22c30-4 62 18 72 46 10 30 2 66-24 88-28 22-72 24-98-2-26-24-30-66-12-96 12-20 38-34 62-36Z" />
          ))}
        </g>
      );
    case 'folds':
      return (
        <g className="sig-v-folds">
          {RINGS.map((i) => (
            <path key={i} style={{ ['--i' as string]: i }} d="M100 18c22 0 28 26 46 58s36 54 24 72-42 10-70 10-58 8-70-10 6-40 24-72 24-58 46-58Z" />
          ))}
        </g>
      );
    case 'band':
      return (
        <g className="sig-v-band">
          <path d="M-10 70c40-30 60 24 100 4s60-44 120-10M-10 128c40-24 66 22 106 2s60-34 114-4" />
          <path className="hot" d="M66 168c-6-40 6-56 14-72-14-18-8-46 20-46s34 28 20 46c8 16 20 32 14 72" />
          <ellipse className="ring" cx="100" cy="98" rx="24" ry="7" />
        </g>
      );
    case 'snare':
      return (
        <g className="sig-v-snare">
          <path d="M-10 150c40-16 66-12 88-14 4-10 6-18 4-28-20-8-26-46 18-48s38 40 18 48c-2 10 0 18 4 28 22 2 48-2 88 14" />
          <path className="hot" d="M200 40 128 104c-8 14-56 14-56 0s48-14 56 0" />
        </g>
      );
    case 'fluid':
      return (
        <g className="sig-v-fluid">
          <path className="wave" d="M-100 116q25-14 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0V220H-100Z" />
          <path className="wave two" d="M-100 128q25 12 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0V220H-100Z" />
          <path className="hot" d="m168 20-58 92m52-98 12 8" />
          <circle className="drop" cx="110" cy="112" r="4" />
        </g>
      );
    default:
      return (
        <g className="sig-v-pulse">
          <path className="hot" pathLength={1} d="M-4 100h54l14-34 26 74 22-60 12 20h80" />
        </g>
      );
  }
}

function Lens({ view }: { view: View }) {
  return (
    <svg className="sig-lens" viewBox="0 0 200 200" aria-hidden focusable="false">
      <defs>
        <clipPath id="sig-lens-clip">
          <circle cx="100" cy="100" r="88" />
        </clipPath>
        <radialGradient id="sig-lens-light">
          <stop offset="0" stopColor="#1f5d53" />
          <stop offset="0.7" stopColor="#0f3a33" />
          <stop offset="1" stopColor="#071a17" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="88" fill="url(#sig-lens-light)" />
      <g clipPath="url(#sig-lens-clip)" key={view} className="sig-lens-view">
        <Drawing view={view} />
      </g>
      <circle className="sig-lens-rim" cx="100" cy="100" r="88" />
      <circle className="sig-lens-ticks" cx="100" cy="100" r="95" pathLength={120} />
    </svg>
  );
}

/** Procedures read through a scope: the lens follows whichever one is being read. */
export function ScopeServices({ items, locale }: { items: ScopeItem[]; locale: SiteLocale }) {
  const list = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const rows = Array.from(list.current?.children ?? []);
    if (!rows.length || typeof IntersectionObserver === 'undefined') return;
    // A thin band across the middle of the screen: whatever crosses it is being read.
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(rows.indexOf(e.target))),
      { rootMargin: '-48% 0px -48% 0px' },
    );
    rows.forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, [items.length]);

  return (
    <div className="sig-scope">
      <div className="sig-scope-stage">
        <Lens view={viewFor(items[active]?.name ?? '')} />
      </div>
      <ol ref={list}>
        {items.map((item, i) => (
          <li key={`${item.name}-${i}`} data-active={i === active || undefined} onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}>
            <span className="sig-scope-no" aria-hidden>
              {localDigits(i + 1, locale)}
            </span>
            <div>
              <h3>{item.name}</h3>
              {item.description ? <p>{item.description}</p> : null}
              {item.duration || item.fee ? <p className="sig-scope-meta">{[item.duration, item.fee].filter(Boolean).join(' · ')}</p> : null}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
