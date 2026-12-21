'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingBlock } from '@/components/empty-state';
import { displayPlanName } from '@/lib/brand';
import { formatDate, formatDateTime, formatMoney } from '@/lib/format';
import { errorMessage, useFeedback } from '@/components/feedback';

type PaymentRow = {
  id: string;
  amount: string;
  currency: string;
  provider: string;
  status: string;
  reference: string | null;
  createdAt: string;
};

const PAYMENT_STATUS_STYLES: Record<string, string> = {
  SUCCESS: 'bg-teal-50 text-teal-800',
  PENDING: 'bg-amber-50 text-amber-800',
  FAILED: 'bg-red-50 text-red-700',
  REFUNDED: 'bg-slate-100 text-slate-600',
};

/** No staff feature exists yet, so don't advertise it (plan rows in the DB still list it). */
const HIDDEN_FEATURES = /^staff seats$/i;

type Plan = {
  id: string;
  code: string;
  name: string;
  priceMonthly: string;
  priceYearly: string;
  features: string[];
};

type SubscriptionResponse = {
  canPublish: boolean;
  subscription: {
    status: string;
    currentPeriodEnd: string;
    plan?: Plan | null;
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

  const plansQuery = useQuery({
    queryKey: ['plans'],
    queryFn: () => apiFetch<Plan[]>('/plans'),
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
    mutationFn: (planId: string) =>
      apiFetch<{ paymentUrl: string }>('/billing/checkout', {
        method: 'POST',
        body: JSON.stringify({ planId, interval: 'monthly' }),
      }),
    onSuccess: (data) => {
      window.location.href = data.paymentUrl;
    },
    onError: (e) => feedback.error(`Could not start payment: ${errorMessage(e)}`),
    onSettled: () => qc.invalidateQueries({ queryKey: ['billing-subscription'] }),
  });

  if (plansQuery.isLoading || subscriptionQuery.isLoading) return <LoadingBlock />;
  if (plansQuery.isError || subscriptionQuery.isError) {
    return <ErrorState message="Could not load billing details." />;
  }

  const paidPlans = (plansQuery.data || []).filter(
    (plan) => Number(plan.priceMonthly) > 0,
  );
  const current = subscriptionQuery.data;
  const periodEnd = current?.canPublish && current.subscription?.currentPeriodEnd
    ? new Date(current.subscription.currentPeriodEnd)
    : null;
  const renewedUntil = periodEnd ? new Date(periodEnd) : null;
  renewedUntil?.setMonth(renewedUntil.getMonth() + 1);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Plans and billing
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Create and edit your website anytime. Publishing requires the active plan purchased with bKash. That plan includes every feature.
        </p>
      </div>

      {status === 'success' ? (
        <p className="rounded-lg bg-teal-50 px-4 py-3 text-sm text-teal-800">
          Payment confirmed. You can publish your website now.
        </p>
      ) : null}
      {status === 'failed' ? (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          Payment was not completed. You can try again.
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Current plan</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-600">
          {current?.canPublish ? (
            <p>
              {displayPlanName(current.subscription?.plan?.name) || 'Paid plan'} is active until{' '}
              {current.subscription?.currentPeriodEnd
                ? formatDate(current.subscription.currentPeriodEnd)
                : 'the current period ends'}
              .
            </p>
          ) : (
            <p>No paid plan yet. Purchase a plan to publish your website.</p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-1 max-w-xl">
        {paidPlans.map((plan) => (
          <Card key={plan.id}>
            <CardHeader>
              <CardTitle>{displayPlanName(plan.name)}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-2xl font-semibold text-slate-900">
                {formatMoney(plan.priceMonthly)} / month
              </p>
              <ul className="space-y-1 text-sm text-slate-600">
                {(plan.features || []).filter((f) => !HIDDEN_FEATURES.test(f.trim())).map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
              {renewedUntil && periodEnd ? (
                <p className="text-sm text-slate-600">
                  Your plan is paid until {formatDate(periodEnd)}. Renewing now adds
                  one month, so it runs until {formatDate(renewedUntil)}.
                </p>
              ) : null}
              <Button
                variant={renewedUntil ? 'outline' : undefined}
                disabled={checkoutMutation.isPending}
                onClick={() => {
                  if (
                    renewedUntil &&
                    !window.confirm(
                      `Your plan is already active. Pay ${formatMoney(plan.priceMonthly)} with bKash to extend it until ${formatDate(renewedUntil)}?`,
                    )
                  ) {
                    return;
                  }
                  checkoutMutation.mutate(plan.id);
                }}
              >
                {checkoutMutation.isPending
                  ? 'Starting bKash…'
                  : renewedUntil
                    ? 'Renew early with bKash'
                    : 'Pay with bKash'}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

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
