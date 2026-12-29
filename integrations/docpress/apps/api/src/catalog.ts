import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import type { Prisma, Medicine as Row } from '@prisma/client';
import { z } from 'zod';
import { extraTests, isBangla, soundsLike } from '@docpress/shared';
import { db, serial } from './core';
import { PartnerMedicine, pagePartner, partnerOn, searchPartner, testsPartner } from './partner';

const ID = 'medireviewz';
const DAY = 24 * 3_600_000;
const RETRY = 3_600_000;
const REST = 30_000;
const KEEP = 10 * 60_000;

const short = (n: number) => z.string().trim().transform((s) => s.slice(0, n));
const medicine = z.object({ id: z.string().min(1).max(60), brand: short(200).pipe(z.string().min(1)), generic: short(500), strength: short(200), form: short(100), manufacturer: short(200) });
const test = z.object({ id: z.string().min(1).max(60), name: short(200).pipe(z.string().min(1)) });
/** One bad row must not stop the rest. */
const good = <T>(schema: z.ZodType<T>, rows: unknown): T[] => (Array.isArray(rows) ? rows : []).flatMap((r) => { const x = schema.safeParse(r); return x.success ? [x.data] : []; });

/** What a doctor may pick from: the shared list and their own. Made-up samples only matter until there is a real list. */
export async function visible(doctorId: string): Promise<Prisma.MedicineWhereInput> {
  const real = await db.catalogSync.findUnique({ where: { id: ID }, select: { medicines: true } });
  return { OR: [real?.medicines ? { doctorId: null, isSample: false } : { doctorId: null }, { doctorId }] };
}

const recent = new Map<string, { at: number; items: PartnerMedicine[] }>();
let restUntil = 0;
/** Asks Medireviewz itself. Null when it cannot answer now, so the daily copy is used instead. */
async function live(q: string): Promise<PartnerMedicine[] | null> {
  if (!partnerOn() || Date.now() < restUntil) return null;
  const key = q.toLowerCase();
  const old = recent.get(key);
  if (old && Date.now() - old.at < KEEP) return old.items;
  try {
    const items = good(medicine, (await searchPartner(q)).items);
    if (recent.size > 2000) recent.clear();
    recent.set(key, { at: Date.now(), items });
    return items;
  } catch (e) {
    // The word searched for is not logged.
    console.error('medireviewz search failed', (e as Error).name, (e as Error).message);
    restUntil = Date.now() + REST;
    return null;
  }
}

const label = (m: { brand: string; strength: string; form: string }) => `${m.brand}|${m.strength}|${m.form}`.toLowerCase();

export async function searchMedicines(doctorId: string, text: string, take = 20): Promise<Row[]> {
  const q = text.trim().slice(0, 60);
  if (q.length < 2) return [];
  const seen = await visible(doctorId);
  // A name spoken in free mode arrives in Bangla letters, so it is matched by sound against the copy.
  if (isBangla(q)) return soundsLike(q, await db.medicine.findMany({ where: seen, take: 60_000 }), 12);
  const has = (how: 'startsWith' | 'contains', where: Prisma.MedicineWhereInput) => db.medicine.findMany({ where: { AND: [where, { OR: [{ brand: { [how]: q, mode: 'insensitive' } }, { generic: { [how]: q, mode: 'insensitive' } }] }] }, orderBy: [{ brand: 'asc' }, { strength: 'asc' }], take });
  const both = async (where: Prisma.MedicineWhereInput) => [...(await has('startsWith', where)), ...(await has('contains', where))];
  const [own, remote] = await Promise.all([both({ doctorId }), live(q)]);
  const shared: Row[] = remote ? remote.map((m) => ({ ...m, isSample: false, doctorId: null, sourceId: m.id })) : await both(seen);
  const first = (m: Row) => (m.brand.toLowerCase().startsWith(q.toLowerCase()) ? 0 : 1);
  const out = new Map<string, Row>();
  for (const m of [...own, ...shared.sort((a, b) => first(a) - first(b))]) if (!out.has(label(m))) out.set(label(m), m);
  return [...out.values()].slice(0, take);
}

let tests: { at: number; names: string[] } | null = null;
/** Tests known to Medireviewz that are not already in the built-in list. */
export async function moreTests(): Promise<string[]> {
  if (tests && Date.now() - tests.at < KEEP) return tests.names;
  let names: string[] | undefined;
  if (partnerOn() && Date.now() >= restUntil) {
    try { names = good(test, (await testsPartner()).items).map((t) => t.name); } catch (e) { console.error('medireviewz tests failed', (e as Error).message); restUntil = Date.now() + REST; }
  }
  names ??= (await db.catalogTest.findMany({ orderBy: { name: 'asc' } })).map((t) => t.name);
  tests = { at: Date.now(), names: extraTests(names) };
  return tests.names;
}

/** Keeps a copy, so that search still works when Medireviewz cannot be reached and spoken names can be recognised. */
@Injectable()
export class CatalogCopy implements OnApplicationBootstrap {
  onApplicationBootstrap() {
    if (!partnerOn()) return;
    setTimeout(() => void this.tick(), 5000).unref();
    setInterval(() => void this.tick(), 15 * 60_000).unref();
  }

  async tick() {
    const s = await db.catalogSync.findUnique({ where: { id: ID } }).catch(() => null);
    if (s?.okAt && Date.now() - s.okAt.getTime() < DAY) return;
    if (s?.triedAt && s.error && Date.now() - s.triedAt.getTime() < RETRY) return;
    await this.copy();
  }

  copy() {
    return serial('catalog', async () => {
      const triedAt = new Date();
      const note = (data: { okAt?: Date; error: string; medicines?: number; tests?: number }) =>
        db.catalogSync.upsert({ where: { id: ID }, create: { id: ID, triedAt, ...data }, update: { triedAt, ...data } });
      try {
        const all = new Map<string, PartnerMedicine>();
        for (let after = '', page = 0; ; page++) {
          if (page > 200) throw new Error('the list does not end');
          const r = await pagePartner(after);
          for (const m of good(medicine, r.items)) all.set(m.id, m);
          if (!r.next) break;
          if (r.next === after) throw new Error('the list repeats itself');
          after = r.next;
        }
        const listed = good(test, (await testsPartner()).items);
        const old = new Map((await db.medicine.findMany({ where: { sourceId: { not: null } } })).map((m) => [m.sourceId!, m]));
        // A list that suddenly lost half its entries is more likely broken than true.
        if (!all.size || all.size < old.size / 2) throw new Error(`only ${all.size} medicines came, ${old.size} are known`);
        const row = ({ id, ...m }: PartnerMedicine) => ({ ...m, sourceId: id, doctorId: null });
        const added = [...all.values()].filter((m) => !old.has(m.id));
        const changed = [...all.values()].filter((m) => { const o = old.get(m.id); return o && (['brand', 'generic', 'strength', 'form', 'manufacturer'] as const).some((k) => o[k] !== m[k]); });
        const gone = [...old.keys()].filter((id) => !all.has(id));
        await db.$transaction(async (tx) => {
          for (let i = 0; i < added.length; i += 2000) await tx.medicine.createMany({ data: added.slice(i, i + 2000).map(row) });
          for (const m of changed) await tx.medicine.update({ where: { sourceId: m.id }, data: row(m) });
          for (let i = 0; i < gone.length; i += 5000) await tx.medicine.deleteMany({ where: { sourceId: { in: gone.slice(i, i + 5000) } } });
          if (listed.length) {
            await tx.catalogTest.deleteMany();
            await tx.catalogTest.createMany({ data: listed.map((t) => ({ sourceId: t.id, name: t.name })), skipDuplicates: true });
          }
        }, { timeout: 120_000, maxWait: 10_000 });
        await note({ okAt: new Date(), error: '', medicines: all.size, tests: listed.length });
        console.log(`medireviewz copy: ${all.size} medicines (${added.length} new, ${changed.length} changed, ${gone.length} removed), ${listed.length} tests`);
      } catch (e) {
        console.error('medireviewz copy failed', (e as Error).message);
        await note({ error: (e as Error).message.slice(0, 200) }).catch(() => {});
      }
    });
  }
}
export const catalogState = async () => {
  const s = await db.catalogSync.findUnique({ where: { id: ID } });
  return { connected: partnerOn(), medicines: s?.medicines ?? 0, tests: s?.tests ?? 0, updatedAt: s?.okAt ?? null, failed: !!s?.error };
};
