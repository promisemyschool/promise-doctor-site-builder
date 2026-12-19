'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ErrorState, LoadingBlock } from '@/components/empty-state';
import { displayPlanName } from '@/lib/brand';

type Plan = {
  id: string;
  code: string;
  name: string;
  priceMonthly: string;
  priceYearly: string;
  features: string[];
  isActive: boolean;
};

export default function AdminPlansPage() {
  const qc = useQueryClient();
  const plansQuery = useQuery({
    queryKey: ['admin-plans'],
    queryFn: () => apiFetch<Plan[]>('/admin/subscription-plans'),
  });

  const plan =
    plansQuery.data?.find((item) => item.isActive && Number(item.priceMonthly) > 0) ||
    plansQuery.data?.find((item) => item.code === 'PROFESSIONAL') ||
    null;

  const [name, setName] = useState('');
  const [priceMonthly, setPriceMonthly] = useState('');
  const [priceYearly, setPriceYearly] = useState('');
  const [features, setFeatures] = useState('');

  useEffect(() => {
    if (!plan) return;
    setName(displayPlanName(plan.name));
    setPriceMonthly(String(Number(plan.priceMonthly)));
    setPriceYearly(String(Number(plan.priceYearly)));
    setFeatures((plan.features || []).join('\n'));
  }, [plan]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiFetch<Plan>(`/admin/subscription-plans/${plan?.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          priceMonthly,
          priceYearly,
          features: features
            .split('\n')
            .map((item) => item.trim())
            .filter(Boolean),
          limits: {
            websites: -1,
            customDomains: -1,
            blogPosts: -1,
            chambers: -1,
            staffSeats: -1,
            removeBranding: true,
          },
          isActive: true,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-plans'] });
      qc.invalidateQueries({ queryKey: ['plans'] });
    },
  });

  if (plansQuery.isLoading) return <LoadingBlock />;
  if (plansQuery.isError || !plan) {
    return <ErrorState message="Could not load the subscription plan." />;
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    saveMutation.mutate();
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Subscription plan
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          One paid plan is active. Doctors who purchase it get every platform feature.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{displayPlanName(plan.name)}</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="max-w-xl space-y-4" onSubmit={onSubmit}>
            <div>
              <Label htmlFor="plan-name">Plan name</Label>
              <Input
                id="plan-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="plan-monthly">Monthly price (BDT)</Label>
                <Input
                  id="plan-monthly"
                  value={priceMonthly}
                  onChange={(event) => setPriceMonthly(event.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="plan-yearly">Yearly price (BDT)</Label>
                <Input
                  id="plan-yearly"
                  value={priceYearly}
                  onChange={(event) => setPriceYearly(event.target.value)}
                  required
                />
              </div>
            </div>
            <div>
              <Label htmlFor="plan-features">Features, one per line</Label>
              <Textarea
                id="plan-features"
                value={features}
                onChange={(event) => setFeatures(event.target.value)}
              />
            </div>
            <Button type="submit" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? 'Saving…' : 'Save plan'}
            </Button>
            {saveMutation.isSuccess ? (
              <p className="text-sm text-teal-700">Plan updated.</p>
            ) : null}
            {saveMutation.isError ? (
              <p className="text-sm text-red-600">
                {(saveMutation.error as Error).message}
              </p>
            ) : null}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
