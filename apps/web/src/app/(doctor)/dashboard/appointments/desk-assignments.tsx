'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';

type Chamber = { id: string; name: string };
type Assignment = { memberId: string; chamberId: string };

export function DeskAssignments({ chambers }: { chambers: Chamber[] }) {
  const cache = useQueryClient();
  const [member, setMember] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const staff = useQuery({
    queryKey: ['appointment-desk-staff'],
    queryFn: () => apiFetch<{ id: string; fullName: string }[]>('/staff'),
  });
  const assignments = useQuery({
    queryKey: ['appointment-desk-assignments'],
    queryFn: () => apiFetch<Assignment[]>('/prescriptions/desk/assignments'),
  });
  const save = useMutation({
    mutationFn: () => apiFetch('/prescriptions/desk/assignments/' + member, {
      method: 'POST',
      body: JSON.stringify({ chamberIds: selected }),
    }),
    onSuccess: () => cache.invalidateQueries({ queryKey: ['appointment-desk-assignments'] }),
  });
  return (
    <section className="space-y-3 rounded-xl border bg-white p-4">
      <h3 className="font-semibold">Desk staff chamber access</h3>
      {staff.isPending || assignments.isPending ? <p>Loading desk assignments…</p> : null}
      {staff.isError || assignments.isError ? <p role="alert">Could not load desk assignments.</p> : null}
      {staff.data?.length === 0 && <p>Add a staff account in Settings to assign chambers.</p>}
      {!!staff.data?.length && assignments.data && (
        <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
          <label className="block">
            Staff member
            <select className="ml-3 rounded-md border p-1" value={member} disabled={save.isPending}
              onChange={(event) => {
                const id = event.target.value;
                setMember(id);
                setSelected(assignments.data.filter((row) => row.memberId === id).map((row) => row.chamberId));
                save.reset();
              }}>
              <option value="">Choose staff member</option>
              {staff.data.map((row) => <option key={row.id} value={row.id}>{row.fullName}</option>)}
            </select>
          </label>
          {member && (
            <fieldset className="space-y-2" disabled={save.isPending}>
              <legend className="text-sm">Chambers</legend>
              {chambers.map((chamber) => (
                <label key={chamber.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={selected.includes(chamber.id)}
                    onChange={(event) => {
                      setSelected(event.target.checked
                        ? [...selected, chamber.id]
                        : selected.filter((id) => id !== chamber.id));
                      save.reset();
                    }} />
                  {chamber.name}
                </label>
              ))}
              <Button type="submit" size="sm">Save chamber access</Button>
            </fieldset>
          )}
          {save.isSuccess && <p role="status">Chamber access saved.</p>}
          {save.isError && <p role="alert">{save.error.message}</p>}
        </form>
      )}
    </section>
  );
}
