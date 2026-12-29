import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { AuthGuard, Ctx, Me, audit, db, fail, parse } from './core';
import { parseCsv } from './csv';
import { patientsLike } from './find';
import { forgetMedicines } from './spoken-medicines';

const fields = {
  name: z.string().trim().min(1).max(100),
  phone: z.string().max(30),
  email: z.union([z.literal(''), z.email().max(200)]),
  age: z.number().int().min(0).max(130).nullable(),
  gender: z.string().max(20),
  weightKg: z.number().positive().max(500).nullable(),
  allergies: z.string().max(1000),
  conditions: z.string().max(1000),
  medications: z.string().max(1000),
};

@Controller() @UseGuards(AuthGuard)
export class RecordsController {
  @Get('patients')
  async patients(@Me() c: Ctx, @Query('q') q = '') {
    return db.patient.findMany({
      where: { doctorId: c.doctorId, ...(await patientsLike(c.doctorId, q, 50)) },
      orderBy: { createdAt: 'desc' }, take: 50,
    });
  }

  @Post('patients')
  async create(@Me() c: Ctx, @Body() body: unknown) {
    const data = parse(z.object({ ...fields }).partial().required({ name: true }), body);
    const p = await db.patient.create({ data: { ...data, name: data.name!, doctorId: c.doctorId } });
    await audit(c, 'patient.create', p.id);
    return p;
  }

  @Patch('patients/:id')
  async update(@Me() c: Ctx, @Param('id') id: string, @Body() body: unknown) {
    await this.own(c, id);
    const p = await db.patient.update({ where: { id }, data: parse(z.object(fields).partial(), body) });
    await audit(c, 'patient.update', id);
    return p;
  }

  @Get('patients/:id/history')
  async history(@Me() c: Ctx, @Param('id') id: string) {
    await this.own(c, id);
    await audit(c, 'patient.history', id);
    return db.prescription.findMany({ where: { status: 'FINALIZED', session: { patientId: id, doctorId: c.doctorId } }, orderBy: { finalizedAt: 'desc' }, take: 20 });
  }

  @Post('medicines/import')
  async import(@Me() c: Ctx, @Body() body: unknown) {
    const { csv } = parse(z.object({ csv: z.string().max(5_000_000) }), body);
    const [header = [], ...rows] = parseCsv(csv);
    const col = Object.fromEntries(header.map((h, i) => [h.trim().toLowerCase(), i]));
    if (col.brand === undefined) throw fail(400, 'CSV needs a header row with: brand,generic,strength,form,manufacturer');
    const key = (m: { brand: string; strength: string; form: string }) => `${m.brand}|${m.strength}|${m.form}`.toLowerCase();
    const seen = new Set((await db.medicine.findMany({ where: { doctorId: c.doctorId } })).map(key));
    const add = [];
    let skipped = 0;
    for (const r of rows) {
      const get = (n: string) => (r[col[n]] ?? '').trim();
      const m = { brand: get('brand'), generic: get('generic'), strength: get('strength'), form: get('form'), manufacturer: get('manufacturer'), doctorId: c.doctorId };
      if (!m.brand || seen.has(key(m))) { skipped++; continue; }
      seen.add(key(m));
      add.push(m);
    }
    await db.medicine.createMany({ data: add });
    forgetMedicines(c.doctorId);
    await audit(c, 'medicine.import', String(add.length));
    return { added: add.length, skipped };
  }

  private async own(c: Ctx, id: string) {
    if (!(await db.patient.findFirst({ where: { id, doctorId: c.doctorId } }))) throw fail(404, 'Patient not found');
  }
}
