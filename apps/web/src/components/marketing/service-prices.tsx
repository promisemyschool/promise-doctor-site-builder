'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { billingSuffix, priceLabel, type ServiceOffering } from '@/lib/services';

/** Current prices for a service, or a "quoted" note when none are available. */
export function ServicePrices({ codes }: { codes: string[] }) {
  const { data } = useQuery({
    queryKey: ['service-offerings'],
    queryFn: () => apiFetch<ServiceOffering[]>('/service-offerings'),
  });
  const offerings = (data ?? []).filter((s) => codes.includes(s.code));

  if (!offerings.some((s) => s.effectivePrice !== null)) {
    return (
      <p className="text-[15px] leading-relaxed" style={{ color: 'var(--color-ink-soft)' }}>
        The fee is quoted for the scope we agree with you.
      </p>
    );
  }

  return (
    <>
      <ul className="grid gap-4">
        {offerings.map((s) => (
          <li key={s.id}>
            <div className="text-sm font-medium">{s.name}</div>
            {s.effectivePrice === null ? (
              <div className="text-sm" style={{ color: 'var(--color-muted)' }}>
                {s.priceNote || 'Quoted for the agreed scope'}
              </div>
            ) : (
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                <span className="display text-[1.6rem]">{priceLabel(s.effectivePrice)}</span>
                {s.price !== null && Number(s.price) > s.effectivePrice ? (
                  <s className="text-sm" style={{ color: 'var(--color-muted)' }}>
                    {priceLabel(Number(s.price))}
                  </s>
                ) : null}
                <span className="text-sm" style={{ color: 'var(--color-muted)' }}>
                  {[billingSuffix(s), s.priceNote].filter(Boolean).join(' ')}
                </span>
              </div>
            )}
          </li>
        ))}
      </ul>
      <Link href="/#plans" className="mt-4 inline-block text-sm font-semibold underline">
        See all pricing
      </Link>
    </>
  );
}
