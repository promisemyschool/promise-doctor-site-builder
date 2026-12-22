'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { ServicePicker } from '@/components/service-picker';
import {
  MAINTENANCE_CODE,
  orderSummary,
  priceLabel,
  saveSelection,
  type Selection,
  type ServiceOffering,
} from '@/lib/services';

export function MarketingPlans() {
  const servicesQuery = useQuery({
    queryKey: ['service-offerings'],
    queryFn: () => apiFetch<ServiceOffering[]>('/service-offerings'),
  });
  const services = servicesQuery.data ?? [];
  const maintenance = services.find((s) => s.code === MAINTENANCE_CODE);
  const extras = services.filter((s) => s.code !== MAINTENANCE_CODE);

  const [showExtras, setShowExtras] = useState(false);
  // null = untouched, which means website maintenance only.
  const [chosen, setChosen] = useState<Selection | null>(null);
  const selection: Selection = chosen ?? (maintenance ? { [maintenance.id]: 1 } : {});
  const summary = orderSummary(services, selection);

  return (
    <section id="plans" className="mx-auto w-full max-w-7xl px-4 md:px-6">
      <div className="band-soft grid gap-12 px-6 py-14 md:px-14 md:py-20 lg:grid-cols-[1fr_1.15fr] lg:items-start">
        <div>
          <div className="eyebrow">Pricing</div>
          <h2 className="display mt-5 text-[clamp(2.2rem,4.4vw,3.4rem)]">
            Start simple. <em>Add</em> what you need.
          </h2>
          <p className="mt-5 max-w-md text-[16px] leading-relaxed" style={{ color: 'var(--color-ink-soft)' }}>
            Create and edit your website for free. Website maintenance keeps it published, with every Doctor Pages
            feature. Add setup, SEO, social media or video services whenever you like.
          </p>
          {maintenance?.features.length ? (
            <ul className="mt-8 grid gap-3 text-[15px] sm:grid-cols-2">
              {maintenance.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5">
                  <span aria-hidden>✓</span>
                  {feature}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <article className="rounded-[22px] bg-white p-6 md:p-8" style={{ boxShadow: 'var(--shadow-lift)' }}>
          {servicesQuery.isLoading ? (
            <p className="text-sm text-slate-500">Loading prices…</p>
          ) : !maintenance ? (
            <p className="text-sm text-slate-600">
              Prices are unavailable right now. <Link href="/#contact" className="underline">Contact us</Link>.
            </p>
          ) : (
            <>
              <ServicePicker services={[maintenance]} selection={selection} onChange={(next) => setChosen(next)} />
              <button
                type="button"
                className="mt-2 text-sm font-semibold text-teal-700 underline"
                aria-expanded={showExtras}
                onClick={() => setShowExtras((v) => !v)}
              >
                {showExtras ? 'Hide other services' : '+ Add more services'}
              </button>
              {showExtras ? (
                <div className="mt-2 border-t border-slate-200">
                  <ServicePicker
                    services={extras}
                    selection={selection}
                    onChange={(next) => setChosen(next)}
                  />
                </div>
              ) : null}
              <div className="mt-5 border-t border-slate-200 pt-4" aria-live="polite">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-sm text-slate-600">Total today</span>
                  <span className="display text-[2.6rem] text-slate-900">
                    {summary.items.length ? priceLabel(summary.total) : '৳0'}
                  </span>
                </div>
                {summary.monthly > 0 ? (
                  <p className="text-right text-xs text-slate-500">
                    Includes {priceLabel(summary.monthly)} of monthly services, paid one month at a time.
                  </p>
                ) : null}
              </div>
              <Link
                href="/login?next=/dashboard/billing"
                className="btn-accent mt-6 w-full justify-center"
                onClick={() => saveSelection(selection)}
              >
                Sign in to buy · pay with bKash
              </Link>
            </>
          )}
        </article>
      </div>
    </section>
  );
}
