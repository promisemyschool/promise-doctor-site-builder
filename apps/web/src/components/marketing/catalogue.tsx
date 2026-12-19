'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { templates } from '@doctorsite/template-engine';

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

export function TemplateCatalogue() {
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(templates.map((t) => t.specialty)))],
    [],
  );
  const [active, setActive] = useState('All');
  const visible =
    active === 'All' ? templates : templates.filter((t) => t.specialty === active);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="typed-label mr-2">Filter —</span>
        {categories.map((category) => {
          const on = active === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setActive(category)}
              className="rounded-sm border px-3 py-1.5"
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
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((template, index) => (
          <Link
            key={template.slug}
            href={`/site-demo/${template.slug}`}
            className="card-clean lift-card group flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[var(--color-rule)] px-4 py-2.5">
              <span className="typed-label">
                REC. {String(index + 1).padStart(3, '0')} / {template.slug.toUpperCase()}
              </span>
              <span
                className="rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em]"
                style={{
                  borderColor: template.theme.primaryColor,
                  color: template.theme.primaryColor,
                }}
              >
                {LABELS[template.specialty] || template.specialty}
              </span>
            </div>
            <div className="relative aspect-[16/10] overflow-hidden bg-neutral-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={template.previewImage}
                alt={`${template.name} preview`}
                className="h-full w-full object-cover object-top"
                loading="lazy"
              />
            </div>
            <div className="p-4">
              <h3 className="display text-xl">{template.name}</h3>
              <p className="mt-2 text-sm" style={{ color: 'var(--color-ink-soft)' }}>
                {template.description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
