'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { APP_NAME, displayPlanName } from '@/lib/brand';

type Plan = {
  id: string;
  name: string;
  priceMonthly: string;
  features: string[];
};

export function MarketingPlans() {
  const plansQuery = useQuery({
    queryKey: ['plans'],
    queryFn: () => apiFetch<Plan[]>('/plans'),
  });
  const plan = plansQuery.data?.[0];
  const features = plan?.features?.length
    ? plan.features
    : ['All templates', 'Custom domain', 'Unlimited chambers', 'Bilingual content'];

  return (
    <section id="plans" className="mx-auto w-full max-w-7xl px-4 md:px-6">
      <div className="band-soft grid gap-12 px-6 py-14 md:px-14 md:py-20 lg:grid-cols-[1fr_1fr] lg:items-center">
        <div>
          <div className="eyebrow">Pricing</div>
          <h2 className="display mt-5 text-[clamp(2.2rem,4.4vw,3.4rem)]">
            One plan. <em>Everything</em> included.
          </h2>
          <p className="mt-5 max-w-md text-[16px] leading-relaxed" style={{ color: 'var(--color-ink-soft)' }}>
            Create and edit your website for free. When you are ready to publish, purchase the plan with bKash. Every
            Doctor Pages feature comes with it.
          </p>
        </div>
        <article
          className="relative overflow-hidden rounded-[22px] p-8 md:p-10"
          style={{ background: 'var(--color-night)', color: '#e7efe9', boxShadow: 'var(--shadow-lift)' }}
        >
          <div className="flex items-center justify-between">
            <div className="typed-label" style={{ color: '#9fd3c4' }}>
              {displayPlanName(plan?.name) || APP_NAME}
            </div>
            <span className="rounded-full px-3 py-1 text-[11px] font-semibold" style={{ background: 'var(--color-secondary)', color: '#fff' }}>
              Pay with bKash
            </span>
          </div>
          <div className="mt-6 flex items-baseline gap-2">
            <span className="display text-[3.4rem]" style={{ color: '#fff' }}>
              ৳{plan ? Number(plan.priceMonthly).toLocaleString() : '1,499'}
            </span>
            <span style={{ color: 'rgba(231,239,233,0.65)' }}>/ month</span>
          </div>
          <ul className="mt-8 grid gap-3 text-[15px] sm:grid-cols-2">
            {features.map((feature) => (
              <li key={feature} className="flex items-start gap-2.5">
                <span aria-hidden style={{ color: '#9fd3c4' }}>
                  ✓
                </span>
                {feature}
              </li>
            ))}
          </ul>
          <Link href="/login?next=/dashboard/billing" className="btn-accent mt-10 w-full justify-center">
            Sign in to purchase the plan
          </Link>
        </article>
      </div>
    </section>
  );
}
