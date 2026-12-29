import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, UseGuards } from '@nestjs/common';
import type { Chamber as Row } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Chamber, Chambers, Schedule, bdDay, chamberTitle, defaultSchedule, isDay } from '@docpress/shared';
import { checkOtp, issueOtp } from './codes';
import { AuthGuard, Ctx, Me, audit, db, fail, limiter, parse, serial, signAssistant } from './core';
import { bdMobile, sendCodeSms, smsAvailable } from './messaging';
import { SyncGateway } from './sync';

const MAX_CHAMBERS = 20;
const MAX_ASSISTANTS = 30;
const attempts = limiter(10, 5 * 60_000);
const password = z.string().min(8, 'at least 8 characters').max(72);
const mobileNumber = z.string().max(20).transform((v, ctx) => {
  const m = bdMobile(v);
  if (!m) ctx.addIssue({ code: 'custom', message: 'Enter a Bangladesh mobile number, 01XXXXXXXXX' });
  return m ?? '';
});
const schedule = z.object({
  start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), minutes: z.number().int().min(1).max(120), limit: z.number().int().min(0).max(500),
  weekdays: z.array(z.number().int().min(0).max(6)).max(7), closed: z.array(z.string().refine(isDay, 'Choose a date')).max(200),
});
const chamber = { name: z.string().trim().min(1).max(150), address: z.string().trim().max(300), phone: z.string().trim().max(30), schedule };

export const scheduleOf = (c: Row): Schedule => ({ ...defaultSchedule(), ...(c.schedule as Partial<Schedule> | null) });
const view = (c: Row): Chamber => ({ id: c.id, name: c.name, address: c.address, phone: c.phone, schedule: scheduleOf(c) });

export const chambersOf = (doctorId: string, only?: string[]) => db.chamber.findMany({ where: { doctorId, archived: false, id: only && { in: only } }, orderBy: { createdAt: 'asc' } });

/** Where the doctor is working: the one last chosen, on any device. */
export async function currentChamber(doctorId: string, all?: Row[]): Promise<Row> {
  const [{ chamberId }, rows] = await Promise.all([db.doctor.findUniqueOrThrow({ where: { id: doctorId }, select: { chamberId: true } }), all ?? chambersOf(doctorId)]);
  return rows.find((c) => c.id === chamberId) ?? rows[0] ?? db.chamber.create({ data: { doctorId } });
}
export async function chamberList(doctorId: string): Promise<Chambers> {
  const selected = await currentChamber(doctorId);
  return { items: (await chambersOf(doctorId)).map(view), selected: selected.id };
}
export async function ownChamber(doctorId: string, id: string) {
  const c = await db.chamber.findFirst({ where: { id, doctorId, archived: false } });
  if (!c) throw fail(404, 'Chamber not found');
  return c;
}
export const printedChamber = (d: { phone: string }, c: Row) => ({ chamberName: c.name, chamberAddress: c.address, phone: c.phone || d.phone });
export const chamberViews = (rows: Row[]) => rows.map(view);

/** The doctor's chambers, and the people who take bookings there. */
@Controller()
export class ChambersController {
  constructor(private sync: SyncGateway) {}

  @Get('chambers') @UseGuards(AuthGuard)
  list(@Me() c: Ctx) { return chamberList(c.doctorId); }

  @Post('chambers') @UseGuards(AuthGuard)
  async add(@Me() c: Ctx, @Body() body: unknown) {
    const b = parse(z.object(chamber), body);
    const row = await serial(`chambers:${c.doctorId}`, async () => {
      if ((await chambersOf(c.doctorId)).length >= MAX_CHAMBERS) throw fail(400, `Up to ${MAX_CHAMBERS} chambers can be added`);
      return db.chamber.create({ data: { ...b, doctorId: c.doctorId } });
    });
    await audit(c, 'chamber.create', row.id);
    this.sync.deskChanged(c.doctorId);
    return view(row);
  }

  @Post('chambers/:id/choose') @UseGuards(AuthGuard)
  async choose(@Me() c: Ctx, @Param('id') id: string) {
    await ownChamber(c.doctorId, id);
    await db.doctor.update({ where: { id: c.doctorId }, data: { chamberId: id } });
    await audit(c, 'chamber.choose', id);
    this.sync.deskChanged(c.doctorId);
    return chamberList(c.doctorId);
  }

  @Patch('chambers/:id') @UseGuards(AuthGuard)
  async edit(@Me() c: Ctx, @Param('id') id: string, @Body() body: unknown) {
    const b = parse(z.object(chamber).partial(), body);
    await ownChamber(c.doctorId, id);
    const row = await db.chamber.update({ where: { id }, data: b });
    await audit(c, 'chamber.edit', id);
    this.sync.deskChanged(c.doctorId, id);
    return view(row);
  }

  /** Hidden rather than erased, because visits and bookings point at it. */
  @Delete('chambers/:id') @UseGuards(AuthGuard)
  async remove(@Me() c: Ctx, @Param('id') id: string) {
    const row = await ownChamber(c.doctorId, id);
    await serial(`chambers:${c.doctorId}`, async () => {
      if ((await chambersOf(c.doctorId)).length < 2) throw fail(409, 'You need at least one chamber');
      const booked = await db.appointment.count({ where: { chamberId: id, day: { gte: bdDay() }, status: { in: ['BOOKED', 'ARRIVED', 'IN'] } } });
      if (booked) throw fail(409, `${chamberTitle(row)} still has ${booked} booking${booked > 1 ? 's' : ''}. Cancel or finish them first.`);
      await db.chamber.update({ where: { id }, data: { archived: true } });
    });
    await audit(c, 'chamber.delete', id);
    this.sync.deskChanged(c.doctorId, id);
    return chamberList(c.doctorId);
  }

  @Post('auth/assistant') @HttpCode(200)
  async login(@Body() body: unknown) {
    const b = parse(z.object({ mobile: mobileNumber, password: z.string().max(200) }), body);
    if (!attempts(b.mobile)) throw fail(429, 'Too many attempts. Try again in a few minutes.');
    const a = await db.assistant.findUnique({ where: { mobile: b.mobile } });
    if (!a || !a.active || !(await bcrypt.compare(b.password, a.passwordHash))) throw fail(401, 'Wrong mobile number or password');
    return { token: signAssistant(a) };
  }

  /** Gives the same answer whether or not the number is known. */
  @Post('auth/assistant/forgot') @HttpCode(200)
  async forgot(@Body() body: unknown) {
    const { mobile } = parse(z.object({ mobile: mobileNumber }), body);
    if (!smsAvailable()) throw fail(503, 'Codes by SMS are not set up. Ask the doctor to set a new password for you.');
    const code = await issueOtp(`assistant:${mobile}`);
    const a = await db.assistant.findUnique({ where: { mobile } });
    if (a?.active) void sendCodeSms(mobile, code).catch((e) => console.error('assistant code not sent', (e as Error).message));
    return { ok: true };
  }

  @Post('auth/assistant/reset') @HttpCode(200)
  async reset(@Body() body: unknown) {
    const b = parse(z.object({ mobile: mobileNumber, code: z.string().regex(/^\d{6}$/), password }), body);
    await checkOtp(`assistant:${b.mobile}`, b.code);
    const a = await db.assistant.findUnique({ where: { mobile: b.mobile } });
    if (!a?.active) throw fail(400, 'Wrong or expired code');
    const saved = await db.assistant.update({ where: { id: a.id }, data: { passwordHash: await bcrypt.hash(b.password, 12), tokenVersion: { increment: 1 } } });
    this.sync.dropAssistant(a.id);
    await audit({ doctorId: a.doctorId, deviceId: `assistant:${a.id}` }, 'assistant.reset', a.id);
    return { token: signAssistant(saved) };
  }

  @Get('assistants') @UseGuards(AuthGuard)
  async assistants(@Me() c: Ctx) {
    return (await db.assistant.findMany({ where: { doctorId: c.doctorId }, orderBy: { createdAt: 'asc' }, include: withChambers })).map(person);
  }

  @Post('assistants') @UseGuards(AuthGuard)
  async addAssistant(@Me() c: Ctx, @Body() body: unknown) {
    const b = parse(z.object({ mobile: mobileNumber, password, chamberIds }), body);
    const chambers = await this.mine(c, b.chamberIds);
    if ((await db.assistant.count({ where: { doctorId: c.doctorId } })) >= MAX_ASSISTANTS) throw fail(400, `Up to ${MAX_ASSISTANTS} assistants can be added`);
    const old = await db.assistant.findUnique({ where: { mobile: b.mobile } });
    if (old) throw fail(409, old.doctorId === c.doctorId ? 'This number is already an assistant. Change their chambers instead.' : 'This number cannot be used. Try another one.');
    const a = await db.assistant.create({ data: { doctorId: c.doctorId, mobile: b.mobile, passwordHash: await bcrypt.hash(b.password, 12), chambers: { connect: chambers } }, include: withChambers });
    await audit(c, 'assistant.create', a.id);
    return person(a);
  }

  /** A new password or switching someone off signs them out at once. */
  @Patch('assistants/:id') @UseGuards(AuthGuard)
  async editAssistant(@Me() c: Ctx, @Param('id') id: string, @Body() body: unknown) {
    const b = parse(z.object({ password: password.optional(), active: z.boolean().optional(), chamberIds: chamberIds.optional() }), body);
    const before = person(await this.assistant(c, id));
    const chambers = b.chamberIds && await this.mine(c, b.chamberIds);
    const out = b.password !== undefined || b.active !== undefined;
    const a = await db.assistant.update({
      where: { id }, include: withChambers,
      data: { active: b.active, ...(b.password ? { passwordHash: await bcrypt.hash(b.password, 12) } : {}), ...(out ? { tokenVersion: { increment: 1 } } : {}), ...(chambers ? { chambers: { set: chambers } } : {}) },
    });
    if (out) this.sync.dropAssistant(id);
    else this.sync.moveAssistant(id, before.chamberIds, person(a).chamberIds);
    await audit(c, 'assistant.edit', id);
    return person(a);
  }

  @Delete('assistants/:id') @UseGuards(AuthGuard)
  async removeAssistant(@Me() c: Ctx, @Param('id') id: string) {
    await this.assistant(c, id);
    await db.assistant.delete({ where: { id } });
    this.sync.dropAssistant(id);
    await audit(c, 'assistant.delete', id);
    return { ok: true };
  }

  private async assistant(c: Ctx, id: string) {
    const a = await db.assistant.findFirst({ where: { id, doctorId: c.doctorId }, include: withChambers });
    if (!a) throw fail(404, 'Assistant not found');
    return a;
  }
  /** Only this doctor's chambers can be handed out. */
  private async mine(c: Ctx, ids: string[]) {
    const found = await chambersOf(c.doctorId, ids);
    if (found.length !== new Set(ids).size) throw fail(404, 'Chamber not found');
    return found.map(({ id }) => ({ id }));
  }
}
const chamberIds = z.array(z.string()).min(1, 'Choose at least one chamber').max(MAX_CHAMBERS);
const withChambers = { chambers: { where: { archived: false }, select: { id: true } } } as const;
const person = (a: { id: string; mobile: string; active: boolean; chambers: { id: string }[] }) => ({ id: a.id, mobile: a.mobile, active: a.active, chamberIds: a.chambers.map((x) => x.id) });
