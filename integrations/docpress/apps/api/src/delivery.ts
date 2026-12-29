import { Body, Controller, Get, Param, Post, Put, Query, Res, UseGuards } from '@nestjs/common';
import { DeliverySettings, LAYOUT_NUMBERS, PRINT_FIELDS, Prescription, PrintLayout, layoutProblem, prescriptionHtml, rxDate, samplePrescription } from '@docpress/shared';
import type { Response } from 'express';
import { z } from 'zod';
import { StoredDelivery, checkEmail, checkWhatsapp, hide, sendEmail, sendWhatsapp, whatsappNumber } from './channels';
import { putHandoff, sha256 } from './codes';
import { AuthGuard, Ctx, Me, audit, db, fail, limiter, parse } from './core';
import { currentChamber, printedChamber } from './chambers';
import { mailLive } from './messaging';
import { prescriptionsLike } from './find';
import { isLocked } from './locked';
import { htmlToPdf } from './pdf';
import { printLayout, rxPdf } from './rx-files';
import { SyncGateway } from './sync';

const LINK_DAYS = 7;
const sends = limiter(Number(process.env.SEND_LIMIT ?? 100), 60 * 60_000);
const checks = limiter(10, 5 * 60_000);

const layoutSchema = z.object({
  mode: z.enum(['plain', 'pad']), paper: z.enum(['A4', 'A5', 'Letter', 'custom']), tests: z.enum(['column', 'below']),
  ...(Object.fromEntries(Object.keys(LAYOUT_NUMBERS).map((k) => [k, z.number()])) as Record<keyof typeof LAYOUT_NUMBERS, z.ZodNumber>),
  show: z.object(Object.fromEntries(PRINT_FIELDS.map(([k]) => [k, z.boolean()])) as Record<keyof PrintLayout['show'], z.ZodBoolean>),
});
const short = z.string().trim().max(200);
const deliverySchema = z.object({
  email: z.object({ mode: z.enum(['off', 'server', 'smtp']), host: short, port: z.number().int().min(1).max(65535), user: short, from: z.union([z.literal(''), z.email()]), password: z.string().max(200).optional() }),
  whatsapp: z.object({ mode: z.enum(['off', 'link', 'cloud']), phoneNumberId: z.string().trim().regex(/^\d{0,30}$/, 'digits only'), template: z.string().trim().regex(/^[a-z0-9_]{0,512}$/, 'use the exact template name'), language: z.string().trim().regex(/^[a-zA-Z_]{2,10}$/), token: z.string().trim().max(1000).optional() }),
});

async function stored(doctorId: string): Promise<StoredDelivery> {
  const saved = (await db.settings.findUnique({ where: { doctorId } }))?.delivery as unknown as StoredDelivery | null | undefined;
  return saved ?? {
    email: { mode: mailLive() ? 'server' : 'off', host: 'smtp.gmail.com', port: 587, user: '', from: '', secret: '' },
    // Works without any account: the doctor presses send in WhatsApp.
    whatsapp: { mode: 'link', phoneNumberId: '', template: '', language: 'en', secret: '' },
  };
}
const publicSettings = ({ email: { secret: a, ...email }, whatsapp: { secret: b, ...whatsapp } }: StoredDelivery): DeliverySettings =>
  ({ email: { ...email, hasPassword: !!a }, whatsapp: { ...whatsapp, hasToken: !!b }, serverEmail: mailLive() });

function sendPdf(res: Response, pdf: Buffer, name: string) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${name}"`);
  res.end(pdf);
}
const fileName = (rx: { finalizedAt: Date | null; version: number }) => `prescription-${rxDate(rx.finalizedAt?.toISOString()).replace(/\//g, '-')}-v${rx.version}.pdf`;

@Controller() @UseGuards(AuthGuard)
export class DeliveryController {
  constructor(private sync: SyncGateway) {}

  @Get('me/print')
  layout(@Me() c: Ctx) { return printLayout(c.doctorId); }

  @Put('me/print')
  async saveLayout(@Me() c: Ctx, @Body() body: unknown) {
    const print = parse(layoutSchema, body);
    const problem = layoutProblem(print);
    if (problem) throw fail(400, problem);
    await db.settings.upsert({ where: { doctorId: c.doctorId }, create: { doctorId: c.doctorId, print }, update: { print } });
    await audit(c, 'settings.print', c.doctorId);
    return print;
  }

  /** Invented patient, with outlines, to line the printer up with a pad. */
  @Get('me/print/test')
  async testPage(@Me() c: Ctx, @Res() res: Response) {
    const doctor = await db.doctor.findUniqueOrThrow({ where: { id: c.doctorId } });
    const { name, qualifications, specialty, bmdc } = doctor;
    const rx = samplePrescription({ name, qualifications, specialty, bmdc, ...printedChamber(doctor, await currentChamber(c.doctorId)) });
    sendPdf(res, await htmlToPdf(prescriptionHtml(rx, await printLayout(c.doctorId), true)), 'test-page.pdf');
  }

  @Get('me/delivery')
  async settings(@Me() c: Ctx) { return publicSettings(await stored(c.doctorId)); }

  @Put('me/delivery')
  async saveSettings(@Me() c: Ctx, @Body() body: unknown) {
    const { email: { password, ...email }, whatsapp: { token, ...whatsapp } } = parse(deliverySchema, body);
    const old = await stored(c.doctorId);
    // A saved secret only ever goes to the server it was entered for.
    const samePlace = old.email.host === email.host && old.email.user === email.user;
    const next: StoredDelivery = {
      email: { ...email, secret: password ? hide(password) : samePlace ? old.email.secret : '' },
      whatsapp: { ...whatsapp, secret: token ? hide(token) : old.whatsapp.secret },
    };
    if (email.mode === 'smtp') {
      if (!email.host || !email.user || !next.email.secret) throw fail(400, 'Enter the mail server, user name and password');
      if (!email.from && !z.email().safeParse(email.user).success) throw fail(400, 'Enter the address to send from');
    }
    if (email.mode === 'server' && !mailLive()) throw fail(400, 'This server has no mailbox. Use your own mail account.');
    if (whatsapp.mode === 'cloud' && (!whatsapp.phoneNumberId || !whatsapp.template || !next.whatsapp.secret)) throw fail(400, 'Enter the phone number ID, access token and template name');
    const delivery = next as unknown as object;
    await db.settings.upsert({ where: { doctorId: c.doctorId }, create: { doctorId: c.doctorId, delivery }, update: { delivery } });
    await audit(c, 'settings.delivery', c.doctorId);
    return publicSettings(next);
  }

  /** Signs in to the mail server or WhatsApp without sending anything. */
  @Post('me/delivery/check')
  async check(@Me() c: Ctx, @Body() body: unknown) {
    const { channel } = parse(z.object({ channel: z.enum(['email', 'whatsapp']) }), body);
    if (!checks(c.doctorId)) throw fail(429, 'Too many attempts. Try again in a few minutes.');
    const s = await stored(c.doctorId);
    if (channel === 'email') await checkEmail(s.email);
    else await checkWhatsapp(s.whatsapp);
    return { ok: true };
  }

  @Get('prescriptions')
  async history(@Me() c: Ctx, @Query('q') q = '', @Query('after') after = '') {
    const text = String(q).trim();
    const cursor = after ? await db.prescription.findFirst({ where: { id: String(after), session: { doctorId: c.doctorId } }, select: { id: true } }) : null;
    if (after && !cursor) throw fail(404, 'Prescription not found');
    const ids = text && isLocked ? await prescriptionsLike(c.doctorId, text, cursor?.id ?? '', 30) : null;
    const rows = await db.prescription.findMany({
      where: {
        status: 'FINALIZED',
        session: { doctorId: c.doctorId, ...(text && !isLocked ? { patient: { OR: [{ name: { contains: text, mode: 'insensitive' } }, { phone: { contains: text } }] } } : {}) },
        ...(ids ? { id: { in: ids } } : {}),
      },
      include: {
        deliveries: { orderBy: { createdAt: 'desc' }, omit: { doctorId: true, prescriptionId: true } },
        session: { select: { patient: true, prescriptions: { where: { status: 'FINALIZED' }, orderBy: { version: 'desc' }, take: 1, select: { version: true } } } },
      },
      orderBy: [{ finalizedAt: 'desc' }, { id: 'desc' }], take: 30, ...(cursor && !ids ? { cursor, skip: 1 } : {}),
    });
    await audit(c, 'prescription.history', c.doctorId);
    return rows.map(({ session, ...rx }) => ({ ...rx, patient: session.patient, superseded: session.prescriptions[0].version > rx.version }));
  }

  @Get('prescriptions/:id/pdf')
  async pdf(@Me() c: Ctx, @Param('id') id: string, @Query('copy') copy: string, @Res() res: Response) {
    const rx = await this.finalized(c, id);
    const pdf = await rxPdf(rx, c.doctorId, copy === 'print' ? await printLayout(c.doctorId) : undefined);
    await audit(c, copy === 'print' ? 'prescription.print' : 'prescription.download', id);
    sendPdf(res, pdf, fileName(rx));
  }

  @Post('prescriptions/:id/send')
  async send(@Me() c: Ctx, @Param('id') id: string, @Body() body: unknown) {
    const b = parse(z.object({ channel: z.enum(['email', 'whatsapp']), to: z.string().trim().max(200) }), body);
    const rx = await this.finalized(c, id);
    const to = b.channel === 'email' ? z.email().safeParse(b.to).data : whatsappNumber(b.to);
    if (!to) throw fail(400, b.channel === 'email' ? 'Enter a valid email address' : 'Enter a mobile number like 01712345678, or +country code and number');
    const s = await stored(c.doctorId);
    if (s[b.channel].mode === 'off') throw fail(400, `Turn on ${b.channel === 'email' ? 'email' : 'WhatsApp'} in Settings, Sending first`);
    if (!sends(c.doctorId)) throw fail(429, 'Too many prescriptions sent this hour. Try again later.');

    const { doctor, patient } = rx.snapshot as unknown as NonNullable<Prescription['snapshot']>;
    // Made first, so that a link never points at a file that cannot be produced.
    const pdf = await rxPdf(rx, c.doctorId);
    const message = { to, patient: patient.name, filename: fileName(rx), pdf };
    let status = 'SENT';
    let openUrl: string | undefined;
    let error: unknown;
    try {
      if (b.channel === 'email') await sendEmail(s.email, { ...message, doctor });
      else if (s.whatsapp.mode === 'cloud') await sendWhatsapp(s.whatsapp, { ...message, doctor: doctor.name });
      else {
        const token = await putHandoff('rxlink', { id, doctorId: c.doctorId }, LINK_DAYS * 86_400_000);
        const link = `${process.env.API_PUBLIC_URL || `http://localhost:${process.env.PORT || 4000}`}/p/${token}`;
        openUrl = `https://wa.me/${to}?text=${encodeURIComponent(`Dear ${patient.name}, your prescription from ${doctor.name}: ${link}\nThe link works for ${LINK_DAYS} days.`)}`;
        status = 'LINK';
      }
    } catch (e) {
      error = e;
      status = 'FAILED';
    }
    const delivery = await db.delivery.create({
      data: { doctorId: c.doctorId, prescriptionId: id, channel: b.channel, recipient: to, status, error: error ? (error as Error).message : '' },
      omit: { doctorId: true, prescriptionId: true },
    });
    await audit(c, `prescription.send.${b.channel}`, id);
    this.sync.changed(c.doctorId, rx.sessionId);
    if (error) throw error;
    return { delivery, openUrl };
  }

  private async finalized(c: Ctx, id: string) {
    const rx = await db.prescription.findFirst({ where: { id, status: 'FINALIZED', session: { doctorId: c.doctorId } } });
    if (!rx) throw fail(404, 'Finalized prescription not found');
    return rx;
  }
}

/** The link a patient gets in WhatsApp. Its long random token is the only key, and it expires. */
@Controller('p')
export class PublicController {
  @Get(':token')
  async open(@Param('token') token: string, @Res() res: Response) {
    const row = await db.code.findUnique({ where: { key: `rxlink:${sha256(token)}` } });
    const { id, doctorId } = (row?.data ?? {}) as { id?: string; doctorId?: string };
    const rx = row && id && row.expiresAt > new Date() ? await db.prescription.findFirst({ where: { id, session: { doctorId } } }) : null;
    if (!rx || !doctorId) throw fail(404, 'This link has expired. Ask your doctor for a new one.');
    res.setHeader('X-Robots-Tag', 'noindex');
    res.setHeader('Referrer-Policy', 'no-referrer');
    sendPdf(res, await rxPdf(rx, doctorId), fileName(rx));
  }
}
