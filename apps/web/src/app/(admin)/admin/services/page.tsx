'use client';

import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ErrorState, LoadingBlock } from '@/components/empty-state';
import { formatDateTime, formatMoney } from '@/lib/format';
import {
  MAINTENANCE_CODE,
  billingSuffix,
  priceLabel,
  type BillingType,
  type ServiceOffering,
} from '@/lib/services';

type Order = {
  id: string;
  customer: string;
  amount: string;
  createdAt: string;
  items: { serviceId: string; name: string; quantity: number }[];
};

export default function AdminServicesPage() {
  const [editing, setEditing] = useState<ServiceOffering | 'new' | null>(null);
  const servicesQuery = useQuery({
    queryKey: ['admin-service-offerings'],
    queryFn: () => apiFetch<ServiceOffering[]>('/admin/service-offerings'),
  });
  const ordersQuery = useQuery({
    queryKey: ['admin-service-orders'],
    queryFn: () => apiFetch<Order[]>('/admin/service-orders'),
  });

  if (servicesQuery.isLoading) return <LoadingBlock />;
  if (servicesQuery.isError) return <ErrorState message="Could not load services." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
            Services and pricing
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            What doctors can buy. Website maintenance is the plan needed to publish.
          </p>
        </div>
        <Button onClick={() => setEditing('new')}>Add service</Button>
      </div>

      {editing ? (
        <ServiceForm
          key={editing === 'new' ? 'new' : editing.id}
          service={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}

      <Card>
        <CardContent className="p-0">
          <ul className="divide-y divide-slate-100">
            {servicesQuery.data!.map((service) => (
              <li key={service.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                <div className="min-w-0 flex-1 basis-60">
                  <p className="font-medium text-slate-900">
                    {service.name}
                    {!service.isActive ? <span className="ml-2 text-xs text-slate-400">Hidden</span> : null}
                  </p>
                  <p className="text-slate-500">
                    {service.effectivePrice === null
                      ? service.priceNote || 'Price on request'
                      : `${priceLabel(service.effectivePrice)} ${billingSuffix(service)}`}
                    {!service.isFree && service.offerPrice !== null && service.price !== null
                      ? ` (regular ${formatMoney(service.price)})`
                      : ''}
                  </p>
                </div>
                <Button variant="outline" onClick={() => setEditing(service)}>
                  Edit
                </Button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent orders</CardTitle>
        </CardHeader>
        <CardContent className="text-sm">
          {ordersQuery.isError ? (
            <p className="text-red-600">Could not load orders.</p>
          ) : !ordersQuery.data?.length ? (
            <p className="text-slate-600">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {ordersQuery.data.map((order) => (
                <li key={order.id} className="py-3">
                  <p className="font-medium text-slate-900">
                    {order.customer} · {formatMoney(order.amount)}
                  </p>
                  <p className="text-slate-600">
                    {order.items
                      .map((i) => (i.quantity > 1 ? `${i.name} × ${i.quantity}` : i.name))
                      .join(', ')}
                  </p>
                  <p className="text-xs text-slate-400">{formatDateTime(order.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

const amount = (value: string) => (value.trim() === '' ? null : Number(value));

function ServiceForm({ service, onClose }: { service: ServiceOffering | null; onClose: () => void }) {
  const qc = useQueryClient();
  const isMaintenance = service?.code === MAINTENANCE_CODE;
  const [form, setForm] = useState({
    name: service?.name ?? '',
    description: service?.description ?? '',
    billingType: (service?.billingType ?? 'ONE_TIME') as BillingType,
    price: service?.price != null ? String(Number(service.price)) : '',
    offerPrice: service?.offerPrice != null ? String(Number(service.offerPrice)) : '',
    isFree: service?.isFree ?? false,
    isActive: service?.isActive ?? true,
    unitLabel: service?.unitLabel ?? '',
    priceNote: service?.priceNote ?? '',
    exclusiveGroup: service?.exclusiveGroup ?? '',
    features: (service?.features ?? []).join('\n'),
    sortOrder: String(service?.sortOrder ?? 200),
  });
  const set = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }));

  const save = useMutation({
    mutationFn: () =>
      apiFetch(`/admin/service-offerings${service ? `/${service.id}` : ''}`, {
        method: service ? 'PATCH' : 'POST',
        body: JSON.stringify({
          ...form,
          price: amount(form.price),
          offerPrice: amount(form.offerPrice),
          sortOrder: Math.floor(Number(form.sortOrder)) || 0,
          features: form.features.split('\n').map((f) => f.trim()).filter(Boolean),
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-service-offerings'] });
      qc.invalidateQueries({ queryKey: ['service-offerings'] });
      onClose();
    },
  });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    save.mutate();
  }

  const text = (key: 'name' | 'description' | 'unitLabel' | 'priceNote' | 'exclusiveGroup', label: string, required = false) => (
    <div>
      <Label htmlFor={`service-${key}`}>{label}</Label>
      <Input id={`service-${key}`} value={form[key]} required={required} onChange={(e) => set({ [key]: e.target.value })} />
    </div>
  );
  const number = (key: 'price' | 'offerPrice' | 'sortOrder', label: string) => (
    <div>
      <Label htmlFor={`service-${key}`}>{label}</Label>
      <Input id={`service-${key}`} type="number" min={0} step="any" value={form[key]} onChange={(e) => set({ [key]: e.target.value })} />
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{service ? `Edit ${service.name}` : 'New service'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="max-w-xl space-y-4" onSubmit={onSubmit}>
          {text('name', 'Name', true)}
          {text('description', 'Short description')}
          <div>
            <Label htmlFor="service-type">Billing</Label>
            <select
              id="service-type"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              value={form.billingType}
              disabled={isMaintenance}
              onChange={(e) => set({ billingType: e.target.value as BillingType })}
            >
              <option value="ONE_TIME">One-time</option>
              <option value="MONTHLY">Monthly</option>
              <option value="PER_UNIT">Per unit (minute, session…)</option>
            </select>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {number('price', 'Regular price (BDT, blank = on request)')}
            {number('offerPrice', 'Offer price (charged if set)')}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isFree} onChange={(e) => set({ isFree: e.target.checked })} />
            Free (customers pay nothing)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.isActive}
              disabled={isMaintenance}
              onChange={(e) => set({ isActive: e.target.checked })}
            />
            Visible to customers
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            {text('unitLabel', 'Unit (for per-unit billing)')}
            {text('priceNote', 'Price note')}
            {text('exclusiveGroup', 'Choose-one group (optional)')}
            {number('sortOrder', 'Display order')}
          </div>
          {isMaintenance ? (
            <div>
              <Label htmlFor="service-features">Plan features, one per line</Label>
              <Textarea id="service-features" value={form.features} onChange={(e) => set({ features: e.target.value })} />
            </div>
          ) : null}
          <div className="flex gap-2">
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? 'Saving…' : 'Save'}
            </Button>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
          </div>
          {save.isError ? <p className="text-sm text-red-600">{(save.error as Error).message}</p> : null}
        </form>
      </CardContent>
    </Card>
  );
}
