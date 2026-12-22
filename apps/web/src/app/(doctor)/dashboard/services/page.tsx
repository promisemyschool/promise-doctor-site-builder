'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useUnsavedWarning } from '@/lib/use-unsaved-warning';
import { formatMoney } from '@/lib/format';
import { errorMessage, useFeedback } from '@/components/feedback';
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
  sortOrder: number;
  isActive?: boolean;
};

type Draft = { title: string; description: string; price: string };
const emptyDraft: Draft = { title: '', description: '', price: '' };

/** Fee must be a plain non-negative number (or blank). */
function feeError(price: string): string | null {
  if (!price.trim()) return null;
  return /^\d+(\.\d{1,2})?$/.test(price.trim())
    ? null
    : 'Enter the fee as a number, e.g. 1500';
}

function ServiceForm({
  draft,
  onChange,
}: {
  draft: Draft;
  onChange: (d: Draft) => void;
}) {
  const err = feeError(draft.price);
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className="md:col-span-2">
        <Label className="mb-1 block">Title *</Label>
        <Input
          value={draft.title}
          onChange={(e) => onChange({ ...draft, title: e.target.value })}
        />
      </div>
      <div className="md:col-span-2">
        <Label className="mb-1 block">Description</Label>
        <Textarea
          rows={3}
          value={draft.description}
          onChange={(e) => onChange({ ...draft, description: e.target.value })}
        />
      </div>
      <div>
        <Label className="mb-1 block">Fee (৳)</Label>
        <Input
          inputMode="decimal"
          placeholder="1500"
          value={draft.price}
          onChange={(e) => onChange({ ...draft, price: e.target.value })}
        />
        {err ? <p className="mt-1 text-xs text-red-600">{err}</p> : null}
      </div>
    </div>
  );
}

export default function ServicesPage() {
  const qc = useQueryClient();
  const feedback = useFeedback();
  const [form, setForm] = useState<Draft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Draft>(emptyDraft);

  const listQuery = useQuery({
    queryKey: ['services'],
    queryFn: () => apiFetch<Service[]>('/services'),
  });
  const services = listQuery.data ?? [];

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch('/services', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title.trim(),
          ...(form.description.trim() ? { description: form.description.trim() } : {}),
          ...(form.price.trim() ? { price: form.price.trim() } : {}),
          sortOrder: services.length,
        }),
      }),
    onSuccess: () => {
      setForm(emptyDraft);
      qc.invalidateQueries({ queryKey: ['services'] });
      feedback.success('Service added.');
    },
    onError: (e) => feedback.error(`Could not add service: ${errorMessage(e)}`),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Record<string, unknown> }) =>
      apiFetch(`/services/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
    onError: (e) => feedback.error(`Could not update service: ${errorMessage(e)}`),
    onSettled: () => qc.invalidateQueries({ queryKey: ['services'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/services/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['services'] });
      feedback.success('Service deleted.');
    },
    onError: (e) => feedback.error(`Could not delete service: ${errorMessage(e)}`),
  });

  function startEdit(s: Service) {
    setEditingId(s.id);
    setEditDraft({
      title: s.title,
      description: s.description ?? '',
      price: s.price ? String(Number(s.price)) : '',
    });
  }

  function saveEdit(id: string) {
    updateMutation.mutate(
      {
        id,
        patch: {
          title: editDraft.title.trim(),
          description: editDraft.description.trim(),
          price: editDraft.price.trim(),
        },
      },
      {
        onSuccess: () => {
          setEditingId(null);
          feedback.success('Service updated.');
        },
      },
    );
  }

  useUnsavedWarning(!!(form.title || form.description || form.price) || !!editingId);

  async function remove(s: Service) {
    const ok = await feedback.confirm({
      title: `Delete “${s.title}”?`,
      message: 'This service will be removed from your website. This cannot be undone.',
    });
    if (ok) deleteMutation.mutate(s.id);
  }

  /** Swap sort order with the neighbour; renumber so the order is unambiguous. */
  function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= services.length) return;
    const next = [...services];
    [next[index], next[target]] = [next[target], next[index]];
    next.forEach((s, i) => {
      if (s.sortOrder !== i) {
        updateMutation.mutate({ id: s.id, patch: { sortOrder: i } });
      }
    });
  }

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
        <CardContent className="space-y-3">
          <ServiceForm draft={form} onChange={setForm} />
          <Button
            disabled={
              !form.title.trim() || !!feeError(form.price) || createMutation.isPending
            }
            onClick={() => createMutation.mutate()}
          >
            {createMutation.isPending ? 'Saving…' : 'Save service'}
          </Button>
        </CardContent>
      </Card>

      {listQuery.isLoading ? (
        <LoadingBlock />
      ) : listQuery.isError ? (
        <ErrorState message="Could not load services." />
      ) : !services.length ? (
        <EmptyState title="No services yet" />
      ) : (
        <div className="space-y-3">
          {services.map((s, index) => (
            <Card key={s.id}>
              <CardContent className="py-5">
                {editingId === s.id ? (
                  <div className="space-y-3">
                    <ServiceForm draft={editDraft} onChange={setEditDraft} />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        disabled={
                          !editDraft.title.trim() ||
                          !!feeError(editDraft.price) ||
                          updateMutation.isPending
                        }
                        onClick={() => saveEdit(s.id)}
                      >
                        {updateMutation.isPending ? 'Saving…' : 'Save changes'}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">
                        {s.title}
                        {s.isActive === false ? (
                          <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-normal text-slate-600">
                            Hidden from website
                          </span>
                        ) : null}
                      </h3>
                      {s.description ? (
                        <p className="mt-1 text-sm text-slate-600">{s.description}</p>
                      ) : null}
                      <p className="mt-2 text-sm text-teal-800">
                        {formatMoney(s.price, 'No fee set')}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Move up"
                        disabled={index === 0 || updateMutation.isPending}
                        onClick={() => move(index, -1)}
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Move down"
                        disabled={index === services.length - 1 || updateMutation.isPending}
                        onClick={() => move(index, 1)}
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutate({
                            id: s.id,
                            patch: { isActive: s.isActive === false },
                          })
                        }
                      >
                        {s.isActive === false ? 'Show' : 'Hide'}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => startEdit(s)}>
                        Edit
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => remove(s)}>
                        Delete
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
