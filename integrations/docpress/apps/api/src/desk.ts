import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import type { Appointment as Row } from '@prisma/client';
import { z } from 'zod';
import { APPOINTMENT_KINDS, APPOINTMENT_STATUSES, Appointment, AppointmentKind, AppointmentStatus, bdDay, dayName, isClosed, isDay } from '@docpress/shared';
import { AuthGuard, Ctx, DeskCtx, DeskGuard, Me, audit, db, fail, parse, serial } from './core';
import { chamberViews, chambersOf, currentChamber, scheduleOf } from './chambers';
import { bookings, knownPatient, matches } from './find';
import { isLocked } from './locked';
import { bdMobile } from './messaging';
import { SyncGateway } from './sync';

const FAR = 60;
const PAGE = 50;
const kinds = APPOINTMENT_KINDS.map(([k]) => k) as [AppointmentKind, ...AppointmentKind[]];
const statuses = APPOINTMENT_STATUSES.map(([k]) => k) as [AppointmentStatus, ...AppointmentStatus[]];
const person = {
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(30),
  age: z.number().int().min(0).max(130).nullable(),
  gender: z.string().max(20),
  kind: z.enum(kinds),
  note: z.string().trim().max(200),
};
const day = z.string().refine(isDay, 'Choose a date');
const tidyPhone = (p: string) => bdMobile(p) ?? p;
/** The desk never learns more than the booking itself, so records are not attached. */
const view = ({ doctorId, createdAt, updatedAt, ...a }: Row, c: DeskCtx) => ({ ...a, sessionId: c.assistantId ? null : a.sessionId }) as Appointment;

@Controller()
export class DeskController {
  constructor(private sync: SyncGateway) {}

  @Get('desk/me') @UseGuards(DeskGuard)
  async me(@Me() c: DeskCtx) {
    const [d, rows] = await Promise.all([db.doctor.findUniqueOrThrow({ where: { id: c.doctorId }, select: { name: true } }), chambersOf(c.doctorId, c.chamberIds)]);
    return { role: c.assistantId ? 'assistant' : 'doctor', mobile: c.mobile ?? '', doctorName: d.name, items: chamberViews(rows), selected: c.assistantId ? rows[0]?.id ?? '' : (await currentChamber(c.doctorId, rows)).id };
  }

  @Get('desk/appointments') @UseGuards(DeskGuard)
  async list(@Me() c: DeskCtx, @Query('day') d: string, @Query('chamber') chamberId = '') {
    const which = parse(day, d);
    const chamber = await this.chamber(c, chamberId);
    const items = await db.appointment.findMany({ where: { chamberId: chamber.id, day: which }, orderBy: { serial: 'asc' } });
    return { chamberId: chamber.id, day: which, items: items.map((a) => view(a, c)), schedule: scheduleOf(chamber) };
  }

  /** Bookings after today, or before it, across all days. */
  @Get('desk/bookings') @UseGuards(DeskGuard)
  async bookings(@Me() c: DeskCtx, @Query() query: unknown) {
    const q = parse(z.object({ when: z.enum(['upcoming', 'past']), chamber: z.string().default(''), q: z.string().trim().max(100).default(''), page: z.coerce.number().int().min(0).max(1000).default(0) }), query);
    const { id: chamberId } = await this.chamber(c, q.chamber);
    const past = q.when === 'past';
    const digits = q.q.replace(/[\s-]/g, '');
    const phone = bdMobile(digits) ?? digits;
    const where = { chamberId, day: past ? { lt: bdDay() } : { gt: bdDay() } };
    const orderBy = [{ day: past ? 'desc' as const : 'asc' as const }, { serial: 'asc' as const }];
    const page = { skip: q.page * PAGE, take: PAGE + 1 };
    // Encrypted names are matched here, not in the database.
    const rows = q.q && isLocked ? await db.appointment.findMany({ where: { id: { in: (await bookings(c.doctorId))
      .filter((a) => a.chamberId === chamberId && (past ? a.day < bdDay() : a.day > bdDay()) && matches(a, q.q, phone))
      .sort((a, b) => (past ? b.day.localeCompare(a.day) : a.day.localeCompare(b.day)) || a.serial - b.serial)
      .slice(page.skip, page.skip + page.take).map((a) => a.id) } }, orderBy })
      : await db.appointment.findMany({ where: { ...where, ...(q.q ? { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { phone: { contains: phone } }] } : {}) }, orderBy, ...page });
    return { items: rows.slice(0, PAGE).map((a) => view(a, c)), more: rows.length > PAGE };
  }

  /** Fills in someone who has booked before. Looks at earlier bookings only, never at patient records. */
  @Get('desk/callers') @UseGuards(DeskGuard)
  async callers(@Me() c: DeskCtx, @Query('phone') phone = '') {
    const p = tidyPhone(phone.trim());
    if (p.length < 6) return [];
    const where = { doctorId: c.doctorId, chamberId: c.chamberIds && { in: c.chamberIds } }, orderBy = { createdAt: 'desc' as const };
    const rows = isLocked ? await db.appointment.findMany({ where: { ...where, id: { in: (await bookings(c.doctorId)).filter((a) => a.phone === p && (!c.chamberIds || c.chamberIds.includes(a.chamberId))).sort((a, b) => +b.createdAt - +a.createdAt).slice(0, 20).map((a) => a.id) } }, orderBy }) : await db.appointment.findMany({ where: { ...where, phone: p }, orderBy, take: 20 });
    const seen = new Set<string>();
    return rows.filter((r) => !seen.has(r.name.toLowerCase()) && seen.add(r.name.toLowerCase())).slice(0, 5).map(({ name, phone, age, gender }) => ({ name, phone, age, gender, kind: 'FOLLOWUP', note: '' }));
  }

  @Post('desk/appointments') @UseGuards(DeskGuard)
  async book(@Me() c: DeskCtx, @Body() body: unknown) {
    const { extra, chamberId: wanted, ...b } = parse(z.object({ ...person, phone: person.phone.default(''), age: person.age.default(null), gender: person.gender.default(''), kind: person.kind.default('NEW'), note: person.note.default(''), day, chamberId: z.string().default(''), extra: z.boolean().optional() }), body);
    if (b.day < bdDay()) throw fail(400, 'This day has passed');
    if (b.day > bdDay(FAR)) throw fail(400, `Bookings open ${FAR} days ahead`);
    b.phone = tidyPhone(b.phone);
    const chamber = await this.chamber(c, wanted);
    const s = scheduleOf(chamber);
    const a = await serial(`desk:${chamber.id}:${b.day}`, async () => {
      const all = await db.appointment.findMany({ where: { chamberId: chamber.id, day: b.day }, select: { serial: true, status: true, name: true, phone: true } });
      const active = all.filter((x) => x.status !== 'CANCELLED');
      const twin = b.phone && active.find((x) => x.phone === b.phone && x.name.toLowerCase() === b.name.toLowerCase());
      if (twin) throw fail(409, `${b.name} already has serial ${twin.serial} on this day`);
      // The desk can still add someone, but has to say so.
      if (!extra && isClosed(s, b.day)) throw fail(422, `The chamber is closed on ${dayName(b.day)}`);
      if (!extra && s.limit && active.length >= s.limit) throw fail(422, `All ${s.limit} serials for this day are taken`);
      // A cancelled serial is not given to someone else: the first patient may still hold the number.
      return db.appointment.create({ data: { ...b, doctorId: c.doctorId, chamberId: chamber.id, serial: Math.max(0, ...all.map((x) => x.serial)) + 1, bookedBy: c.mobile ?? 'Doctor' } });
    });
    await audit(c, 'appointment.create', a.id);
    this.sync.deskChanged(c.doctorId, a.chamberId);
    return view(a, c);
  }

  @Patch('desk/appointments/:id') @UseGuards(DeskGuard)
  async edit(@Me() c: DeskCtx, @Param('id') id: string, @Body() body: unknown) {
    const b = parse(z.object({ ...person, status: z.enum(statuses) }).partial(), body);
    const a = await this.own(c, id);
    if (a.sessionId && c.assistantId) throw fail(409, 'The doctor has already started this visit');
    if (b.phone !== undefined) b.phone = tidyPhone(b.phone);
    const r = await db.appointment.update({ where: { id }, data: b });
    await audit(c, b.status ? `appointment.${b.status.toLowerCase()}` : 'appointment.edit', id);
    this.sync.deskChanged(c.doctorId, r.chamberId);
    return view(r, c);
  }

  /** Opens the visit for a booking, once. A returning patient is recognised by the same phone and name. */
  @Post('appointments/:id/start') @UseGuards(AuthGuard)
  async start(@Me() c: Ctx, @Param('id') id: string) {
    const touched = new Set<string>();
    const sessionId = await serial(`appt:${id}`, async () => {
      const a = await this.own(c, id);
      if (a.sessionId) return a.sessionId;
      if (a.status === 'CANCELLED') throw fail(409, 'This booking was cancelled');
      const known = a.phone ? await knownPatient(c.doctorId, a.name, [a.phone, `+88${a.phone}`, `88${a.phone}`]) : null;
      return db.$transaction(async (tx) => {
        const patient = known ?? await tx.patient.create({ data: { doctorId: c.doctorId, name: a.name, phone: a.phone, age: a.age, gender: a.gender } });
        const s = await tx.session.create({ data: { doctorId: c.doctorId, patientId: patient.id, chamberId: a.chamberId } });
        // Calling the next patient means the one before has left, even if that visit is still open.
        for (const x of await tx.appointment.findMany({ where: { doctorId: c.doctorId, status: 'IN' }, select: { chamberId: true } })) touched.add(x.chamberId);
        await tx.appointment.updateMany({ where: { doctorId: c.doctorId, status: 'IN' }, data: { status: 'DONE' } });
        touched.add(a.chamberId);
        await tx.appointment.update({ where: { id }, data: { sessionId: s.id, status: 'IN' } });
        return s.id;
      });
    });
    await audit(c, 'appointment.start', id);
    this.sync.changed(c.doctorId, sessionId);
    if (touched.size) this.sync.deskChanged(c.doctorId, ...touched);
    return { sessionId };
  }

  /** An assistant reaches only the chambers they work in. No choice means the usual one. */
  private async chamber(c: DeskCtx, id: string) {
    const rows = await chambersOf(c.doctorId, c.chamberIds);
    const found = id ? rows.find((x) => x.id === id) : c.assistantId ? rows[0] : await currentChamber(c.doctorId, rows);
    if (!found) throw fail(404, c.chamberIds?.length === 0 ? 'You are not assigned to a chamber. Ask the doctor.' : 'Chamber not found');
    return found;
  }
  private async own(c: DeskCtx, id: string) {
    const a = await db.appointment.findFirst({ where: { id, doctorId: c.doctorId, chamberId: c.chamberIds && { in: c.chamberIds } } });
    if (!a) throw fail(404, 'Booking not found');
    return a;
  }
}
