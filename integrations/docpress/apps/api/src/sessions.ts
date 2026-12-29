import { Body, Controller, Get, Param, Patch, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { z } from 'zod';
import { SUMMARY_FIELDS, Summary, SummaryKey, emptyContent, newParts, saidFrom, speakerOf, understand, withSpeaker } from '@docpress/shared';
import { track } from './analytics';
import { saveAudio } from './audio-store';
import { AuthGuard, Ctx, Me, audit, db, fail, limiter, parse, serial } from './core';
import { Scribe } from './scribe';
import { SyncGateway } from './sync';
import { currentChamber, ownChamber } from './chambers';
import { newPrescriptionData } from './rx-data';
import { readPrescription } from './reader';
import { fillDraft } from './summary';
import { medicineLookup } from './spoken-medicines';
import { doctorVoice } from './voice-id';

/** The recording device must heartbeat within this window or others may take over. */
export const LEASE_MS = 45_000;
export const AUDIO_TYPES = ['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/m4a', 'audio/x-m4a', 'audio/aac', 'audio/wav', 'audio/mpeg'];
export const AUDIO_LIMIT = { limits: { fileSize: 8 * 1024 * 1024 } };

export function audioMime(file?: Express.Multer.File) {
  const mime = file?.mimetype.split(';')[0];
  if (!file || !mime || !AUDIO_TYPES.includes(mime)) throw fail(400, 'An audio file is required');
  return mime === 'audio/x-m4a' || mime === 'audio/mp4' ? 'audio/m4a' : mime;
}

const reads = limiter(20, 5 * 60_000);

@Controller('sessions') @UseGuards(AuthGuard)
export class SessionsController {
  constructor(private sync: SyncGateway, private scribe: Scribe) {}

  @Get()
  list(@Me() c: Ctx) {
    return db.session.findMany({ where: { doctorId: c.doctorId }, include: { patient: true }, orderBy: { createdAt: 'desc' }, take: 50 });
  }

  @Get('stats')
  async stats(@Me() c: Ctx) {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    const [today, open, patients, prescriptions] = await Promise.all([
      db.session.count({ where: { doctorId: c.doctorId, createdAt: { gte: day } } }),
      db.session.count({ where: { doctorId: c.doctorId, status: 'OPEN' } }),
      db.patient.count({ where: { doctorId: c.doctorId } }),
      db.prescription.count({ where: { session: { doctorId: c.doctorId }, finalizedAt: { gte: day } } }),
    ]);
    return { today, open, patients, prescriptions };
  }

  @Post()
  async create(@Me() c: Ctx, @Body() body: unknown) {
    const { patientId } = parse(z.object({ patientId: z.string().optional() }), body ?? {});
    if (patientId) await this.patient(c, patientId);
    const s = await db.session.create({ data: { doctorId: c.doctorId, patientId, chamberId: (await currentChamber(c.doctorId)).id } });
    await audit(c, 'session.create', s.id);
    track(c.doctorId, 'consultation_started', { platform: c.deviceId.startsWith('android') ? 'android' : 'web' });
    return this.notify(c, s.id);
  }

  @Get(':id')
  get(@Me() c: Ctx, @Param('id') id: string) {
    return this.view(c, id);
  }

  @Post(':id/patient')
  async setPatient(@Me() c: Ctx, @Param('id') id: string, @Body() body: unknown) {
    const { patientId } = parse(z.object({ patientId: z.string() }), body);
    const s = await this.open(c, id);
    await this.patient(c, patientId);
    // Changing patient after clinical data exists would mix two records.
    const blank = JSON.stringify(emptyContent());
    if (s.patientId && s.patientId !== patientId && (await db.chunk.count({ where: { sessionId: id } }) || (await db.prescription.findMany({ where: { sessionId: id } })).some((r) => r.status !== 'DRAFT' || JSON.stringify({ ...emptyContent(), ...(r.content as object) }) !== blank)))
      throw fail(409, 'This session already has recorded data for another patient. Start a new session.');
    await db.session.update({ where: { id }, data: { patientId } });
    await audit(c, 'session.patient', id);
    return this.notify(c, id);
  }

  /** Corrects where the visit takes place. The prescription prints this chamber. */
  @Post(':id/chamber')
  async setChamber(@Me() c: Ctx, @Param('id') id: string, @Body() body: unknown) {
    const { chamberId } = parse(z.object({ chamberId: z.string() }), body);
    await this.open(c, id);
    if (await db.appointment.count({ where: { sessionId: id } })) throw fail(409, 'This visit belongs to a booking in its own chamber');
    await db.session.update({ where: { id }, data: { chamberId: (await ownChamber(c.doctorId, chamberId)).id } });
    await audit(c, 'session.chamber', id);
    return this.notify(c, id);
  }

  @Post(':id/recording')
  async recording(@Me() c: Ctx, @Param('id') id: string, @Body() body: unknown) {
    const { action, consent } = parse(z.object({ action: z.enum(['start', 'pause', 'heartbeat', 'stop', 'takeover']), consent: z.boolean().optional() }), body);
    return serial(`rec:${id}`, async () => {
      const s = await this.open(c, id);
      const held = s.recordingState !== 'IDLE' && !!s.leaseExpiresAt && s.leaseExpiresAt > new Date();
      const mine = s.recordingDeviceId === c.deviceId;
      const lease = new Date(Date.now() + LEASE_MS);

      if (action === 'start' || action === 'takeover') {
        if (action === 'start' && held && !mine) throw fail(409, 'Another device is recording. Use "Move recording here".');
        if (!s.consentAt && !consent) throw fail(400, "Confirm the patient's consent before recording");
        await db.session.update({ where: { id }, data: { recordingState: 'RECORDING', recordingDeviceId: c.deviceId, leaseExpiresAt: lease, consentAt: s.consentAt ?? new Date() } });
      } else {
        if (!mine && action !== 'stop') throw fail(409, 'This device does not own the recording');
        if (action === 'heartbeat') {
          if (s.recordingState === 'IDLE') throw fail(409, 'Recording has stopped');
          await db.session.update({ where: { id }, data: { leaseExpiresAt: lease } });
          return this.view(c, id);
        }
        await db.session.update({ where: { id }, data: action === 'pause' ? { recordingState: 'PAUSED', leaseExpiresAt: lease } : { recordingState: 'IDLE', leaseExpiresAt: null } });
        // Delayed so that the final chunk, uploaded just after "stop", is included.
        if (action === 'stop') setTimeout(() => void this.scribe.process(c.doctorId, id, true), 3000);
      }
      await audit(c, `recording.${action}`, id);
      return this.notify(c, id);
    });
  }

  @Post(':id/chunks') @UseInterceptors(FileInterceptor('audio', AUDIO_LIMIT))
  async chunk(@Me() c: Ctx, @Param('id') id: string, @UploadedFile() file: Express.Multer.File, @Body() body: unknown) {
    const { clientId, seq, text } = parse(z.object({ text: z.string().max(20_000).optional(), clientId: z.string().regex(/^[\w-]{8,64}$/), seq: z.coerce.number().int().min(0) }), body);
    const s = await this.open(c, id);
    if (!s.consentAt) throw fail(409, 'Recording was not started for this session');
    const mime = audioMime(file);
    // A retried upload is a no-op, so audio is never transcribed twice.
    if (await db.chunk.findUnique({ where: { sessionId_clientId: { sessionId: id, clientId } } })) return { ok: true };
    const path = await saveAudio(id, clientId, file.buffer);
    // In free mode the phone may already have transcribed this part itself.
    const { engine } = await db.doctor.findUniqueOrThrow({ where: { id: c.doctorId }, select: { engine: true } });
    // Words made on the phone do not say who spoke. When the doctor's voice is known, this server listens again.
    const unmarked = c.deviceId.startsWith('android') && !!(await doctorVoice(c.doctorId));
    // With Gemini they are shown until its own transcript is ready.
    const done = text === undefined || (engine === 'local' && unmarked) ? {} : { text: text.trim(), ...(engine === 'local' ? { status: 'DONE' as const } : {}) };
    await db.chunk.create({ data: { sessionId: id, clientId, seq, mime, path, ...done } });
    this.sync.changed(c.doctorId, id);
    void this.scribe.process(c.doctorId, id, false);
    return { ok: true };
  }

  /** Corrects who said a line of the transcript. */
  @Patch(':id/chunks/:chunkId')
  async speaker(@Me() c: Ctx, @Param('id') id: string, @Param('chunkId') chunkId: string, @Body() body: unknown) {
    const b = parse(z.object({ line: z.number().int().min(0), was: z.string().max(20_000), speaker: z.enum(['Doctor', 'Patient', '']) }), body);
    await this.open(c, id);
    await serial(`ai:${id}`, async () => {
      const ch = await db.chunk.findFirst({ where: { id: chunkId, sessionId: id } });
      const rows = ch?.text.split('\n') ?? [];
      if (rows[b.line] !== b.was) throw fail(409, 'This part of the transcript changed. Try again.');
      rows[b.line] = withSpeaker(b.speaker, speakerOf(b.was).text);
      await db.chunk.update({ where: { id: chunkId }, data: { text: rows.join('\n') } });
    });
    await audit(c, 'transcript.speaker', id);
    // A test the doctor asked for counts only once the line is known to be the doctor's.
    const { engine } = await db.doctor.findUniqueOrThrow({ where: { id: c.doctorId }, select: { engine: true } });
    if (engine === 'local') {
      const chunks = await db.chunk.findMany({ where: { sessionId: id, status: 'DONE' }, orderBy: { seq: 'asc' }, select: { text: true } });
      await fillDraft(id, saidFrom(understand(chunks.map((x) => x.text).join('\n'), await medicineLookup(c.doctorId))));
    }
    return this.notify(c, id);
  }

  /** Reads a photo of an earlier prescription. Returns a proposal only, and keeps neither the photo nor the text. */
  @Post(':id/read') @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: 15 * 1024 * 1024 } }))
  async read(@Me() c: Ctx, @Param('id') id: string, @UploadedFile() file?: Express.Multer.File) {
    await this.open(c, id);
    if (!file) throw fail(400, 'Choose a photo');
    if (!reads(c.doctorId)) throw fail(429, 'Too many photos at once. Wait a few minutes.');
    const { engine } = await db.doctor.findUniqueOrThrow({ where: { id: c.doctorId }, select: { engine: true } });
    const r = await readPrescription(c.doctorId, engine === 'local' ? 'local' : 'gemini', file.buffer);
    await audit(c, `prescription.read.${r.readBy}`, id);
    return r;
  }

  @Post(':id/retry')
  async retry(@Me() c: Ctx, @Param('id') id: string) {
    await this.open(c, id);
    await db.chunk.updateMany({ where: { sessionId: id, status: 'FAILED' }, data: { status: 'PENDING', error: '' } });
    void this.scribe.process(c.doctorId, id, true);
    return this.notify(c, id);
  }

  @Patch(':id/summary')
  async editSummary(@Me() c: Ctx, @Param('id') id: string, @Body() body: unknown) {
    const keys = SUMMARY_FIELDS.map(([k]) => k) as [SummaryKey, ...SummaryKey[]];
    const b = parse(z.object({ key: z.enum(keys), value: z.string().max(5000), rev: z.number().int(), was: z.string().max(5000).optional(), seen: z.boolean().optional() }), body);
    await serial(`sum:${id}`, async () => {
      const s = await this.open(c, id);
      const summary = s.summary as Summary;
      const cur = summary[b.key];
      const moved = (cur?.rev ?? 0) !== b.rev;
      // Speech may have written more while the doctor was typing: the doctor's text wins, and what is new is shown below it.
      if (moved && (cur?.source === 'doctor' || b.was === undefined)) throw fail(409, 'This field changed on another device. Review the new text and edit again.');
      const known = [cur?.known, moved ? b.was : cur?.value, b.seen ? cur?.suggestion : ''].filter(Boolean).join('\n').slice(-8000);
      const suggestion = b.seen ? '' : newParts(moved ? cur!.value : cur?.suggestion ?? '', known, b.value);
      summary[b.key] = { value: b.value, source: 'doctor', uncertain: false, rev: (cur?.rev ?? 0) + 1, known, ...(suggestion ? { suggestion } : {}) };
      await db.session.update({ where: { id }, data: { summary: summary as object, summaryApprovedAt: null } });
      await audit(c, `summary.edit.${b.key}`, id);
    });
    return this.notify(c, id);
  }

  @Post(':id/summary/approve')
  async approve(@Me() c: Ctx, @Param('id') id: string) {
    await this.open(c, id);
    await db.session.update({ where: { id }, data: { summaryApprovedAt: new Date() } });
    await audit(c, 'summary.approve', id);
    return this.notify(c, id);
  }

  @Post(':id/close')
  async close(@Me() c: Ctx, @Param('id') id: string, @Body() body: unknown) {
    const { status } = parse(z.object({ status: z.enum(['CLOSED', 'CANCELLED']) }), body);
    await this.open(c, id);
    await db.session.update({ where: { id }, data: { status, recordingState: 'IDLE', leaseExpiresAt: null } });
    if (status === 'CLOSED') {
      const a = await db.appointment.findFirst({ where: { sessionId: id, status: 'IN' } });
      if (a) {
        await db.appointment.update({ where: { id: a.id }, data: { status: 'DONE' } });
        this.sync.deskChanged(c.doctorId, a.chamberId);
      }
    }
    await audit(c, `session.${status.toLowerCase()}`, id);
    return this.notify(c, id);
  }

  @Post(':id/prescriptions')
  async prescription(@Me() c: Ctx, @Param('id') id: string) {
    const rx = await serial(`rx:${id}`, async () => {
      await this.open(c, id);
      const last = await db.prescription.findFirst({ where: { sessionId: id }, orderBy: { version: 'desc' } });
      if (last?.status === 'DRAFT') return last;
      // An amendment starts as a copy of the last finalized version.
      return db.prescription.create({ data: newPrescriptionData(id, (last?.version ?? 0) + 1, last?.content ?? emptyContent()) });
    });
    this.sync.changed(c.doctorId, id);
    return rx;
  }

  private async view(c: Ctx, id: string) {
    const s = await db.session.findFirst({
      where: { id, doctorId: c.doctorId },
      include: { patient: true, chamber: { select: { id: true, name: true, address: true, phone: true } }, chunks: { orderBy: { seq: 'asc' }, select: { id: true, seq: true, status: true, text: true, error: true } }, prescriptions: { orderBy: { version: 'asc' } } },
    });
    if (!s) throw fail(404, 'Session not found');
    // An expired lease means the recording device went away.
    if (s.recordingState !== 'IDLE' && (!s.leaseExpiresAt || s.leaseExpiresAt < new Date())) s.recordingState = 'PAUSED';
    return s;
  }

  private async notify(c: Ctx, id: string) {
    this.sync.changed(c.doctorId, id);
    return this.view(c, id);
  }

  private async open(c: Ctx, id: string) {
    const s = await db.session.findFirst({ where: { id, doctorId: c.doctorId } });
    if (!s) throw fail(404, 'Session not found');
    if (s.status !== 'OPEN') throw fail(409, 'This session is closed');
    return s;
  }

  private async patient(c: Ctx, id: string) {
    if (!(await db.patient.findFirst({ where: { id, doctorId: c.doctorId } }))) throw fail(404, 'Patient not found');
  }
}
