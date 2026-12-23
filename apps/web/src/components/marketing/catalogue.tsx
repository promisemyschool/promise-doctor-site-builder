'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { templates } from '@doctorsite/template-engine';
import { SnapRow } from './snap-row';

const LABELS: Record<string, string> = {
  cardiology: 'Cardiology',
  dermatology: 'Dermatology',
  pediatrics: 'Pediatrics',
  gynecology: 'Gynecology',
  orthopedic: 'Orthopedics',
  medicine: 'Medicine',
  general: 'General',
  dental: 'Dental',
  surgery: 'Surgery',
  ophthalmology: 'Ophthalmology',
  psychiatry: 'Psychiatry',
  ent: 'ENT',
  neurology: 'Neurology',
};

type Template = (typeof templates)[number];
type Device = 'desktop' | 'tablet' | 'mobile';
const DEVICE_WIDTH: Record<Device, string> = { desktop: '100%', tablet: '820px', mobile: '390px' };

/** Columns of the grid at the current width (matches md:2 / lg:3). */
function useColumns() {
  const [cols, setCols] = useState(3);
  useEffect(() => {
    const lg = window.matchMedia('(min-width: 1024px)');
    const md = window.matchMedia('(min-width: 768px)');
    const update = () => setCols(lg.matches ? 3 : md.matches ? 2 : 1);
    update();
    lg.addEventListener('change', update);
    md.addEventListener('change', update);
    return () => {
      lg.removeEventListener('change', update);
      md.removeEventListener('change', update);
    };
  }, []);
  return cols;
}

const FRAME_W = 1440;
const FRAME_H = 900;

/**
 * Live, auto-scrolling preview shown inside a card while it is hovered.
 * The demo page is rendered at desktop size, scaled down to the thumbnail,
 * and scrolled from top to bottom.
 */
function HoverScrollPreview({ slug, active }: { slug: string; active: boolean }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [scale, setScale] = useState(0.2);

  // Mount shortly after hover starts, so quick mouse passes load nothing.
  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => setMounted(true), 180);
    return () => clearTimeout(t);
  }, [active]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / FRAME_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Scroll the page inside the frame while hovered; back to top otherwise.
  useEffect(() => {
    const win = frameRef.current?.contentWindow;
    if (!ready || !win) return;
    if (!active) {
      win.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    let raf = 0;
    let start = 0;
    const from = win.scrollY;
    const run = (t: number) => {
      const doc = win.document.documentElement;
      const max = Math.max(0, doc.scrollHeight - FRAME_H);
      const duration = Math.min(14000, Math.max(4000, (max - from) * 2.2));
      if (!start) start = t;
      const p = Math.min(1, (t - start) / duration);
      const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      win.scrollTo(0, from + (max - from) * eased);
      if (p < 1) raf = requestAnimationFrame(run);
    };
    const delay = setTimeout(() => (raf = requestAnimationFrame(run)), 250);
    return () => {
      clearTimeout(delay);
      cancelAnimationFrame(raf);
    };
  }, [active, ready]);

  return (
    <div ref={boxRef} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {mounted ? (
        <iframe
          ref={frameRef}
          src={`/site-demo/${slug}?thumb=1&lang=en`}
          title=""
          tabIndex={-1}
          scrolling="no"
          onLoad={() => setReady(true)}
          className="origin-top-left border-0 bg-white transition-opacity duration-300"
          style={{
            width: FRAME_W,
            height: FRAME_H,
            transform: `scale(${scale})`,
            opacity: ready && active ? 1 : 0,
          }}
        />
      ) : null}
    </div>
  );
}

function TemplateCard({ template, onOpen }: { template: Template; onOpen: () => void }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      type="button"
      onClick={onOpen}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      className="card-clean lift-card tpl-card group flex flex-col overflow-hidden text-left"
      aria-label={`Preview ${template.name}`}
    >
      <div className="flex w-full items-center justify-between border-b border-[var(--color-rule)] px-4 py-2.5">
        <span
          className="rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em]"
          style={{ borderColor: template.theme.primaryColor, color: template.theme.primaryColor }}
        >
          {LABELS[template.specialty] || template.specialty}
        </span>
        <span className="typed-label opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
          Preview ↗
        </span>
      </div>
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-neutral-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={template.previewImage}
          alt={`${template.name} preview`}
          className="h-full w-full object-cover object-top"
          loading="lazy"
        />
        <HoverScrollPreview slug={template.slug} active={hover} />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center pb-3 opacity-0 transition duration-300 group-hover:opacity-100">
          <span className="rounded-full bg-[rgba(11,36,32,0.82)] px-3 py-1 text-xs font-medium text-white backdrop-blur">
            Click to preview
          </span>
        </span>
      </div>
      <div className="p-4">
        <h3 className="display text-xl">{template.name}</h3>
        <p className="mt-2 text-sm" style={{ color: 'var(--color-ink-soft)' }}>
          {template.description}
        </p>
      </div>
    </button>
  );
}

function TemplateModal({ template, onClose }: { template: Template; onClose: () => void }) {
  const [device, setDevice] = useState<Device>('desktop');
  const [loaded, setLoaded] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const label = LABELS[template.specialty] || template.specialty;
  const demoUrl = `/site-demo/${template.slug}`;

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-stretch justify-center bg-[rgba(11,36,32,0.62)] backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${template.name} template preview`}
        className="tpl-modal flex h-dvh w-full flex-col overflow-hidden bg-[var(--color-paper)] shadow-2xl sm:h-[min(92dvh,960px)] sm:max-w-[1280px] sm:rounded-2xl"
      >
        <header className="flex flex-wrap items-center gap-3 border-b border-[var(--color-rule)] px-4 py-3 sm:px-5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span
                className="rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em]"
                style={{ borderColor: template.theme.primaryColor, color: template.theme.primaryColor }}
              >
                {label}
              </span>
            </div>
            <h3 className="display mt-1 truncate text-xl sm:text-2xl">{template.name}</h3>
          </div>
          <div
            className="hidden items-center rounded-lg border border-[var(--color-rule)] bg-[var(--color-surface)] p-0.5 md:flex"
            role="tablist"
            aria-label="Preview size"
          >
            {(['desktop', 'tablet', 'mobile'] as Device[]).map((d) => (
              <button
                key={d}
                type="button"
                role="tab"
                aria-selected={device === d}
                onClick={() => setDevice(d)}
                className={`h-8 rounded-md px-3 text-xs font-medium capitalize transition ${
                  device === d
                    ? 'bg-white text-[var(--color-foreground)] shadow-sm'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-foreground)]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <a
              href={demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-9 items-center rounded-lg border border-[var(--color-rule)] px-3 text-sm font-medium !text-[var(--color-ink-soft)] hover:border-[var(--color-primary)] sm:inline-flex"
            >
              Open full page ↗
            </a>
            <Link
              href={`/register?template=${encodeURIComponent(template.slug)}`}
              className="inline-flex h-9 items-center rounded-lg px-3.5 text-sm font-semibold !text-white"
              style={{ background: 'var(--color-primary)' }}
            >
              Use this template
            </Link>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-xl text-[var(--color-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-foreground)]"
            >
              ×
            </button>
          </div>
        </header>
        <div className="relative flex-1 overflow-hidden bg-[#e9e6de]">
          {!loaded ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--color-rule)] border-t-[var(--color-primary)]" />
            </div>
          ) : null}
          <div className="flex h-full justify-center">
            <iframe
              key={template.slug}
              src={`${demoUrl}?thumb=1&lang=en`}
              title={`${template.name} live preview`}
              onLoad={() => setLoaded(true)}
              className="h-full border-0 bg-white transition-[width] duration-300"
              style={{
                width: DEVICE_WIDTH[device],
                maxWidth: '100%',
                opacity: loaded ? 1 : 0,
                boxShadow: device === 'desktop' ? 'none' : '0 0 0 1px rgba(0,0,0,0.08), 0 20px 50px -20px rgba(0,0,0,0.35)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function TemplateCatalogue() {
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(templates.map((t) => t.specialty)))],
    [],
  );
  const [active, setActive] = useState('All');
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState<Template | null>(null);
  const cols = useColumns();
  const close = useCallback(() => setOpen(null), []);

  const filtered = active === 'All' ? templates : templates.filter((t) => t.specialty === active);
  // On phones the cards are a swipeable row, so nothing needs hiding.
  const limit = cols === 1 ? filtered.length : cols * 2;
  const visible = expanded ? filtered : filtered.slice(0, limit);
  const hidden = filtered.length - visible.length;

  return (
    <div>
      <div className="-mx-6 flex items-center gap-2 overflow-x-auto px-6 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        <span className="typed-label mr-2 flex-none">Filter —</span>
        {categories.map((category) => {
          const on = active === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => {
                setActive(category);
                setExpanded(false);
              }}
              className="flex-none rounded-sm border px-3 py-1.5"
              style={{
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontSize: 11,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                borderColor: on ? 'var(--color-foreground)' : 'var(--color-rule)',
                background: on ? 'var(--color-foreground)' : 'transparent',
                color: on ? 'var(--color-background)' : 'var(--color-ink-soft)',
              }}
            >
              {category === 'All' ? 'All' : LABELS[category] || category}
            </button>
          );
        })}
      </div>
      <div className="mt-8 md:mt-10">
        {/* Keyed by filter so a new filter starts from the first card. */}
        <SnapRow key={active} label="Templates" className="md:grid md:grid-cols-2 md:gap-6 lg:grid-cols-3">
          {visible.map((template) => (
            <TemplateCard key={template.slug} template={template} onOpen={() => setOpen(template)} />
          ))}
        </SnapRow>
      </div>
      {filtered.length > limit ? (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--color-foreground)] px-6 text-sm font-semibold text-[var(--color-foreground)] transition hover:bg-[var(--color-foreground)] hover:text-[var(--color-background)]"
            aria-expanded={expanded}
          >
            {expanded ? 'Show less' : `Show more (${hidden})`}
          </button>
        </div>
      ) : null}
      {open ? <TemplateModal template={open} onClose={close} /> : null}
    </div>
  );
}
