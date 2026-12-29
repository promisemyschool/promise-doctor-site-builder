import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { Medication, OwnItems, PrescriptionContent, QuickMedicine, QuickPicks, QuickText, lines } from '@docpress/shared';
import { catalogState, moreTests, searchMedicines } from './catalog';
import { AuthGuard, Ctx, Me, audit, db, fail, parse } from './core';
import { forgetMedicines } from './spoken-medicines';

const LIMIT = 1000;
const LOOK_BACK = 500;
const text = z.string().trim().min(1).max(300).refine((s) => !s.includes('\n'), 'one line only');
const kind = z.enum(['test', 'advice']);
const part = z.string().trim().max(200);
const medicine = { brand: part.min(1), generic: part, strength: part, form: part };
const medication = z.object({ ...medicine, dose: part, frequency: part, duration: part, instructions: part });
const keyOf = (m: { brand: string; strength: string; form: string }) => `${m.brand}|${m.strength}|${m.form}`.toLowerCase();
const DOSING = ['dose', 'frequency', 'duration', 'instructions'] as const;

/** What a doctor added or pinned, and what they use most. Nobody else sees any of it. */
@Controller() @UseGuards(AuthGuard)
export class ItemsController {
  @Get('medicines')
  medicines(@Me() c: Ctx, @Query('q') q = '') { return searchMedicines(c.doctorId, String(q)); }

  @Get('catalog')
  catalog() { return catalogState(); }

  /** One-tap entries: pinned first, then by how often they were on this doctor's finished prescriptions. */
  @Get('quick')
  async quick(@Me() c: Ctx): Promise<QuickPicks> {
    const [recent, items, tests] = await Promise.all([
      db.prescription.findMany({ where: { status: 'FINALIZED', session: { doctorId: c.doctorId } }, orderBy: { finalizedAt: 'desc' }, take: LOOK_BACK, select: { content: true, sessionId: true } }),
      db.doctorItem.findMany({ where: { doctorId: c.doctorId }, orderBy: { text: 'asc' } }), moreTests(),
    ]);
    const meds = new Map<string, { m: QuickMedicine; ways: Map<string, { n: number; m: Medication }> }>();
    const count = { test: new Map<string, QuickText>(), advice: new Map<string, QuickText>() };
    const seen = new Set<string>();
    for (const rx of recent) {
      // A corrected prescription replaces the earlier one, so it counts once.
      if (seen.has(rx.sessionId)) continue;
      seen.add(rx.sessionId);
      const content = rx.content as unknown as PrescriptionContent;
      for (const m of content.medications) {
        const e = meds.get(keyOf(m)) ?? { m: { ...m, count: 0, pinned: false }, ways: new Map() };
        meds.set(keyOf(m), e);
        e.m.count++;
        const way = DOSING.map((k) => m[k]).join('|');
        const w = e.ways.get(way) ?? { n: 0, m };
        w.n++;
        e.ways.set(way, w);
      }
      for (const [k, list] of [['test', content.investigations], ['advice', content.advice]] as const) for (const t of new Set(lines(list ?? ''))) {
        const e = count[k].get(t.toLowerCase()) ?? { text: t, count: 0, pinned: false };
        e.count++;
        count[k].set(t.toLowerCase(), e);
      }
    }
    // The dose is the one written most often; between equals, the latest.
    for (const e of meds.values()) { const best = [...e.ways.values()].sort((a, b) => b.n - a.n)[0]; for (const k of DOSING) e.m[k] = best.m[k]; }
    for (const i of items.filter((x) => x.pinned)) {
      if (i.kind === 'medicine') {
        const m = i.data as unknown as Medication;
        meds.set(i.text, { m: { ...m, count: meds.get(i.text)?.m.count ?? 0, pinned: true }, ways: new Map() });
      } else { const list = count[i.kind as 'test' | 'advice']; const k = i.text.toLowerCase(); list.set(k, { text: i.text, count: list.get(k)?.count ?? 0, pinned: true }); }
    }
    const top = <T extends { count: number; pinned: boolean }>(list: T[], n: number) => list.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.count - a.count).slice(0, n);
    const own = (k: string) => items.filter((i) => i.own && i.kind === k).map((i) => i.text);
    return { medicines: top([...meds.values()].map((e) => e.m), 30), tests: top([...count.test.values()], 24), advice: top([...count.advice.values()], 24), own: { tests: own('test'), advice: own('advice') }, moreTests: tests };
  }

  @Get('items')
  async list(@Me() c: Ctx, @Query('q') q = ''): Promise<OwnItems> {
    const like = { contains: String(q).trim().slice(0, 60), mode: 'insensitive' as const };
    const [medicines, total, items] = await Promise.all([
      db.medicine.findMany({ where: { doctorId: c.doctorId, OR: [{ brand: like }, { generic: like }] }, orderBy: [{ brand: 'asc' }, { strength: 'asc' }], take: 100 }),
      db.medicine.count({ where: { doctorId: c.doctorId } }),
      db.doctorItem.findMany({ where: { doctorId: c.doctorId, own: true, text: like }, orderBy: { text: 'asc' }, select: { id: true, kind: true, text: true } }),
    ]);
    return { medicines, medicineTotal: total, tests: items.filter((i) => i.kind === 'test'), advice: items.filter((i) => i.kind === 'advice') };
  }

  /** Adding what is already there changes nothing. */
  @Post('items')
  async add(@Me() c: Ctx, @Body() body: unknown) {
    const b = parse(z.object({ kind, text }), body);
    const old = await db.doctorItem.findFirst({ where: { doctorId: c.doctorId, kind: b.kind, text: { equals: b.text, mode: 'insensitive' } } });
    if (!old && (await db.doctorItem.count({ where: { doctorId: c.doctorId } })) >= LIMIT) throw fail(400, `Up to ${LIMIT} items can be kept`);
    const i = old ? await db.doctorItem.update({ where: { id: old.id }, data: { own: true } }) : await db.doctorItem.create({ data: { ...b, doctorId: c.doctorId, own: true } });
    await audit(c, `item.add.${b.kind}`, i.id);
    return { id: i.id, kind: i.kind, text: i.text };
  }

  @Patch('items/:id')
  async edit(@Me() c: Ctx, @Param('id') id: string, @Body() body: unknown) {
    const b = parse(z.object({ text }), body);
    const i = await this.own(c, id);
    if (await db.doctorItem.findFirst({ where: { doctorId: c.doctorId, kind: i.kind, id: { not: id }, text: { equals: b.text, mode: 'insensitive' } } })) throw fail(409, `“${b.text}” is already in your list`);
    const r = await db.doctorItem.update({ where: { id }, data: b });
    await audit(c, `item.edit.${i.kind}`, id);
    return { id, kind: r.kind, text: r.text };
  }

  @Delete('items/:id')
  async remove(@Me() c: Ctx, @Param('id') id: string) {
    const i = await this.own(c, id);
    await db.doctorItem.delete({ where: { id } });
    await audit(c, `item.delete.${i.kind}`, id);
    return { ok: true };
  }

  /** Keeps something in front of the quick buttons, or lets it go back to its place. */
  @Post('quick/pin')
  async pin(@Me() c: Ctx, @Body() body: unknown) {
    const b = parse(z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('medicine'), medicine: medication, pinned: z.boolean() }), z.object({ kind: z.literal('test'), text, pinned: z.boolean() }), z.object({ kind: z.literal('advice'), text, pinned: z.boolean() }),
    ]), body);
    const name = b.kind === 'medicine' ? keyOf(b.medicine) : b.text;
    const data = b.kind === 'medicine' ? { data: b.medicine } : {};
    const old = await db.doctorItem.findFirst({ where: { doctorId: c.doctorId, kind: b.kind, text: { equals: name, mode: 'insensitive' } } });
    if (b.pinned) {
      if (old) await db.doctorItem.update({ where: { id: old.id }, data: { pinned: true, ...data } });
      else if ((await db.doctorItem.count({ where: { doctorId: c.doctorId } })) >= LIMIT) throw fail(400, `Up to ${LIMIT} items can be kept`);
      else await db.doctorItem.create({ data: { doctorId: c.doctorId, kind: b.kind, text: name, pinned: true, ...data } });
    } else if (old) await (old.own ? db.doctorItem.update({ where: { id: old.id }, data: { pinned: false } }) : db.doctorItem.delete({ where: { id: old.id } }));
    return this.quick(c);
  }

  @Post('medicines')
  async addMedicine(@Me() c: Ctx, @Body() body: unknown) {
    const b = parse(z.object(medicine), body);
    const old = await this.same(c, b);
    if (old) return old;
    const m = await db.medicine.create({ data: { ...b, doctorId: c.doctorId } });
    forgetMedicines(c.doctorId);
    await audit(c, 'medicine.add', m.id);
    return m;
  }

  @Patch('medicines/:id')
  async editMedicine(@Me() c: Ctx, @Param('id') id: string, @Body() body: unknown) {
    const b = parse(z.object(medicine), body);
    await this.ownMedicine(c, id);
    const twin = await this.same(c, b);
    if (twin && twin.id !== id) throw fail(409, 'This medicine is already in your list');
    const m = await db.medicine.update({ where: { id }, data: b });
    forgetMedicines(c.doctorId);
    await audit(c, 'medicine.edit', id);
    return m;
  }

  @Delete('medicines/:id')
  async removeMedicine(@Me() c: Ctx, @Param('id') id: string) {
    await this.ownMedicine(c, id);
    await db.medicine.delete({ where: { id } });
    forgetMedicines(c.doctorId);
    await audit(c, 'medicine.delete', id);
    return { ok: true };
  }

  private same(c: Ctx, b: { brand: string; strength: string; form: string }) {
    const is = (v: string) => ({ equals: v, mode: 'insensitive' as const });
    return db.medicine.findFirst({ where: { doctorId: c.doctorId, brand: is(b.brand), strength: is(b.strength), form: is(b.form) } });
  }
  private async own(c: Ctx, id: string) {
    const i = await db.doctorItem.findFirst({ where: { id, doctorId: c.doctorId, own: true } });
    if (!i) throw fail(404, 'Not found in your list');
    return i;
  }
  private async ownMedicine(c: Ctx, id: string) {
    if (!(await db.medicine.findFirst({ where: { id, doctorId: c.doctorId } }))) throw fail(404, 'Not found in your list');
  }
}
