'use client';
import { Chambers, chamberTitle } from '@docpress/shared';
import Link from 'next/link';

/** Where the doctor is working. It stays until changed, on every device. */
export function ChamberSelect({ chambers, choose, label = 'Working at' }: { chambers?: Chambers; choose: (id: string) => void; label?: string }) {
  if (!chambers) return null;
  if (chambers.items.length < 2) return <Link className="muted" href="/settings/appointments" title="Add or change chambers">{label} <b>{chamberTitle(chambers.items[0])}</b></Link>;
  return (
    <label className="chamber"><span>{label}</span>
      <select value={chambers.selected} onChange={(e) => choose(e.target.value)}>{chambers.items.map((c) => <option key={c.id} value={c.id}>{chamberTitle(c)}</option>)}</select>
    </label>
  );
}
