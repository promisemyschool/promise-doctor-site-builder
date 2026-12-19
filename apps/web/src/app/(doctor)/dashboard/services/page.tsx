'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/empty-state';

type Service = {
  id: string;
  title: string;
  description?: string | null;
  price?: string | null;
};

export default function ServicesPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    title: '',
    description: '',
    price: '',
  });

  const listQuery = useQuery({
    queryKey: ['services'],
    queryFn: () => apiFetch<Service[]>('/services'),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch('/services', {
        method: 'POST',
        body: JSON.stringify(form),
      }),
    onSuccess: () => {
      setForm({ title: '', description: '', price: '' });
      qc.invalidateQueries({ queryKey: ['services'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/services/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['services'] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Services
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          List consultation types shown on your website.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add service</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <div className="md:col-span-2">
            <Label className="mb-1 block">Title</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          </div>
          <div className="md:col-span-2">
            <Label className="mb-1 block">Description</Label>
            <Textarea
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
            />
          </div>
          <div>
            <Label className="mb-1 block">Fee</Label>
            <Input
              placeholder="1500"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
            />
          </div>
          <div className="md:col-span-2">
            <Button
              disabled={!form.title || createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              Save service
            </Button>
            {createMutation.isError ? (
              <p className="mt-2 text-sm text-red-600">
                {(createMutation.error as Error).message}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {listQuery.isLoading ? (
        <LoadingBlock />
      ) : listQuery.isError ? (
        <ErrorState message="Could not load services." />
      ) : !listQuery.data?.length ? (
        <EmptyState title="No services yet" />
      ) : (
        <div className="space-y-3">
          {listQuery.data.map((s) => (
            <Card key={s.id}>
              <CardContent className="flex items-start justify-between gap-3 py-5">
                <div>
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{s.description}</p>
                  <p className="mt-2 text-sm text-teal-800">{s.price}</p>
                </div>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => deleteMutation.mutate(s.id)}
                >
                  Delete
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
