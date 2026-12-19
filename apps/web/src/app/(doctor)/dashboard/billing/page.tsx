'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingBlock } from '@/components/empty-state';
import { displayPlanName } from '@/lib/brand';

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
  const status = params.get('status');

  const plansQuery = useQuery({
    queryKey: ['plans'],
    queryFn: () => apiFetch<Plan[]>('/plans'),
  });
  const subscriptionQuery = useQuery({
    queryKey: ['billing-subscription'],
    queryFn: () => apiFetch<SubscriptionResponse>('/billing/subscription'),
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
                ? new Date(current.subscription.currentPeriodEnd).toLocaleDateString()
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
                BDT {Number(plan.priceMonthly).toLocaleString()} / month
              </p>
              <ul className="space-y-1 text-sm text-slate-600">
                {(plan.features || []).map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
              <Button
                disabled={checkoutMutation.isPending}
                onClick={() => checkoutMutation.mutate(plan.id)}
              >
                {checkoutMutation.isPending ? 'Starting bKash…' : 'Pay with bKash'}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
      {checkoutMutation.isError ? (
        <p className="text-sm text-red-600">
          {(checkoutMutation.error as Error).message}
        </p>
      ) : null}
    </div>
  );
}
