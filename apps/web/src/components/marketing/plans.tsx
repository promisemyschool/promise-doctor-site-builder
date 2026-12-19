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

  return (
    <section id="plans" className="mx-auto w-full max-w-6xl px-6 py-10">
      <div className="border-t border-[var(--color-rule)] pt-6">
        <div className="eyebrow">Website plan</div>
        <h2 className="display mt-4 text-[clamp(2rem,4vw,3rem)]">
          Create the site now. Publish after payment.
        </h2>
        <p className="mt-4 max-w-2xl text-[15px]" style={{ color: 'var(--color-ink-soft)' }}>
          After sign-in you can create and edit a website. Publishing requires the active plan, purchased with bKash. That plan includes every Doctor Pages feature.
        </p>
        <article className="card-clean mt-8 max-w-xl p-6">
          <div className="typed-label">{displayPlanName(plan?.name) || APP_NAME}</div>
          <div className="display mt-3 text-3xl">
            BDT {plan ? Number(plan.priceMonthly).toLocaleString() : '1,499'} / month
          </div>
          <ul className="mt-4 space-y-1 text-sm" style={{ color: 'var(--color-ink-soft)' }}>
            {(plan?.features?.length
              ? plan.features
              : ['All templates', 'Custom domain', 'Unlimited chambers', 'Bilingual content']
            ).map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </article>
        <div className="mt-6">
          <Link href="/login?next=/dashboard/billing" className="btn-primary">
            Sign in to purchase the plan
          </Link>
        </div>
      </div>
    </section>
  );
}
