'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingBlock } from '@/components/empty-state';
import { formatDate, formatDateTime, formatMoney } from '@/lib/format';
import { errorMessage, useFeedback } from '@/components/feedback';
import { ServicePicker } from '@/components/service-picker';
import {
  MAINTENANCE_CODE,
  clearSelection,
  loadSelection,
  orderSummary,
  priceLabel,
  type Selection,
  type ServiceOffering,
} from '@/lib/services';

type PaymentRow = {
  id: string;
  amount: string;
  currency: string;
  provider: string;
  status: string;
  reference: string | null;
  createdAt: string;
  items: { serviceId: string; name: string; quantity: number }[];
};

const PAYMENT_STATUS_STYLES: Record<string, string> = {
  SUCCESS: 'bg-teal-50 text-teal-800',
  PENDING: 'bg-amber-50 text-amber-800',
  FAILED: 'bg-red-50 text-red-700',
  REFUNDED: 'bg-slate-100 text-slate-600',
};

type SubscriptionResponse = {
  canPublish: boolean;
  subscription: {
    status: string;
    currentPeriodEnd: string;
  } | null;
};

export default function BillingPage() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <BillingPageContent />
    </Suspense>
  );
}

function BillingPageContent() {
  const params = useSearchParams();
  const qc = useQueryClient();
  const feedback = useFeedback();
  const status = params.get('status');

  // null = untouched
  const [chosen, setChosen] = useState<Selection | null>(() => loadSelection());

  const servicesQuery = useQuery({
    queryKey: ['service-offerings'],
    queryFn: () => apiFetch<ServiceOffering[]>('/service-offerings'),
  });
  const subscriptionQuery = useQuery({
    queryKey: ['billing-subscription'],
    queryFn: () => apiFetch<SubscriptionResponse>('/billing/subscription'),
  });

  const paymentsQuery = useQuery({
    queryKey: ['billing-payments'],
    queryFn: () => apiFetch<PaymentRow[]>('/billing/payments'),
  });

  const checkoutMutation = useMutation({
    mutationFn: (order: { items: { serviceId: string; quantity: number }[]; expectedTotal: number }) =>
      apiFetch<{ paymentUrl: string | null }>('/billing/checkout', {
        method: 'POST',
        body: JSON.stringify(order),
      }),
    onSuccess: (data) => {
      clearSelection();
      setChosen({});
      if (data.paymentUrl) {
        window.location.href = data.paymentUrl;
        return;
      }
      feedback.success('Done. Your free services are confirmed.');
      qc.invalidateQueries({ queryKey: ['billing-subscription'] });
      qc.invalidateQueries({ queryKey: ['billing-payments'] });
    },
    onError: (e) => {
      feedback.error(`Could not start payment: ${errorMessage(e)}`);
      // The usual cause is a price change, so show the current ones.
      qc.invalidateQueries({ queryKey: ['service-offerings'] });
    },
  });

  if (servicesQuery.isLoading || subscriptionQuery.isLoading) return <LoadingBlock />;
  if (servicesQuery.isError || subscriptionQuery.isError) {
    return <ErrorState message="Could not load billing details." />;
  }

  const services = servicesQuery.data || [];
  const current = subscriptionQuery.data;
  const periodEnd = current?.canPublish && current.subscription?.currentPeriodEnd
    ? new Date(current.subscription.currentPeriodEnd)
    : null;
  const maintenance = services.find((s) => s.code === MAINTENANCE_CODE);
  const selection: Selection =
    chosen ?? (maintenance && !periodEnd ? { [maintenance.id]: 1 } : {});
  const summary = orderSummary(services, selection);
  const renewing = !!(periodEnd && maintenance && selection[maintenance.id]);
  const renewedUntil = periodEnd ? new Date(periodEnd) : null;
  renewedUntil?.setMonth(renewedUntil.getMonth() + 1);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Services and billing
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Buy any service, any time. Website maintenance keeps your website published and includes every website feature.
        </p>
      </div>

      {status === 'success' ? (
        <p className="rounded-lg bg-teal-50 px-4 py-3 text-sm text-teal-800">
          Payment confirmed. Your services are listed in the payment history below.
        </p>
      ) : null}
      {status === 'failed' ? (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          Payment was not completed. You can try again.
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Website maintenance</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-600">
          {current?.canPublish ? (
            <p>
              Active until{' '}
              {current.subscription?.currentPeriodEnd
                ? formatDate(current.subscription.currentPeriodEnd)
                : 'the current period ends'}
              .
            </p>
          ) : (
            <p>Not active. Buy website maintenance to publish your website.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Choose services</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ServicePicker
            services={services}
            selection={selection}
            onChange={setChosen}
            disabled={checkoutMutation.isPending}
          />
          <div className="border-t border-slate-200 pt-4" aria-live="polite">
            <p className="flex items-baseline justify-between text-slate-900">
              <span className="text-sm">Total today</span>
              <span className="text-2xl font-semibold">
                {summary.items.length ? priceLabel(summary.total) : '৳0'}
              </span>
            </p>
            {summary.monthly > 0 ? (
              <p className="text-right text-xs text-slate-500">
                Includes {priceLabel(summary.monthly)} of monthly services, paid one month at a time.
              </p>
            ) : null}
          </div>
          {renewing && renewedUntil ? (
            <p className="text-sm text-slate-600">
              Maintenance is paid until {formatDate(periodEnd)}. Buying it again extends it to{' '}
              {formatDate(renewedUntil)}.
            </p>
          ) : null}
          <Button
            disabled={checkoutMutation.isPending || !summary.items.length}
            onClick={() =>
              checkoutMutation.mutate({ items: summary.items, expectedTotal: summary.total })
            }
          >
            {checkoutMutation.isPending
              ? 'Please wait…'
              : summary.items.length && summary.total === 0
                ? 'Get for free'
                : 'Pay with bKash'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payment history</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {paymentsQuery.isLoading ? (
            <p className="p-5 text-sm text-slate-500">Loading payments…</p>
          ) : paymentsQuery.isError ? (
            <p className="p-5 text-sm text-red-600">Could not load payment history.</p>
          ) : !paymentsQuery.data?.length ? (
            <p className="p-5 text-sm text-slate-600">No payments yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Date</th>
                    <th className="px-5 py-3 font-medium">Services</th>
                    <th className="px-5 py-3 font-medium">Amount</th>
                    <th className="px-5 py-3 font-medium">Method</th>
                    <th className="px-5 py-3 font-medium">Reference</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paymentsQuery.data.map((p) => (
                    <tr key={p.id}>
                      <td className="px-5 py-3">{formatDateTime(p.createdAt)}</td>
                      <td className="px-5 py-3">
                        {p.items.map((i) => (i.quantity > 1 ? `${i.name} × ${i.quantity}` : i.name)).join(', ') ||
                          'Website plan'}
                      </td>
                      <td className="px-5 py-3">{formatMoney(p.amount)}</td>
                      <td className="px-5 py-3 capitalize">{p.provider.toLowerCase()}</td>
                      <td className="px-5 py-3 text-slate-500">{p.reference || '—'}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                            PAYMENT_STATUS_STYLES[p.status] || 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {p.status.toLowerCase()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
