import { Body, Controller, Param, Patch, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { z } from 'zod';
import { emptyContent, missingParts, soundsLike, strengthDiffers, understand } from '@docpress/shared';
import { parseDictation } from './ai';
import { track } from './analytics';
import { transcribeLocal } from './local-stt';
import { archive } from './rx-files';
import { AuthGuard, Ctx, Me, audit, db, fail, parse } from './core';
import { AUDIO_LIMIT, audioMime } from './sessions';
import { searchMedicines, visible } from './catalog';
import { currentChamber, printedChamber } from './chambers';
import { medicineLookup } from './spoken-medicines';
import { SyncGateway } from './sync';

const text = z.string().max(3000);
export const content = z.object({
  chiefComplaints: text, examination: text, diagnosis: text, investigations: text, advice: text, followUp: text,
  medications: z.array(z.object({ brand: text, generic: text, strength: text, form: text, dose: text, frequency: text, duration: text, instructions: text })).max(40),
});

@Controller('prescriptions') @UseGuards(AuthGuard)
export class PrescriptionsController {
  constructor(private sync: SyncGateway) {}

  @Patch(':id')
  async save(@Me() c: Ctx, @Param('id') id: string, @Body() body: unknown) {
    const b = parse(z.object({ content, revision: z.number().int() }), body);
    const rx = await this.draft(c, id);
    // Conditional update: a stale revision matches nothing.
    const r = await db.prescription.updateMany({ where: { id, status: 'DRAFT', revision: b.revision }, data: { content: b.content, revision: { increment: 1 } } });
    if (!r.count) throw fail(409, 'The prescription changed on another device. It has been reloaded.');
    this.sync.changed(c.doctorId, rx.sessionId);
    return db.prescription.findUnique({ where: { id } });
  }

  @Post(':id/finalize')
  async finalize(@Me() c: Ctx, @Param('id') id: string, @Body() body: unknown) {
    const { revision } = parse(z.object({ revision: z.number().int() }), body);
    const rx = await this.draft(c, id);
    const data = parse(content, rx.content);
    if (!data.medications.length && !data.advice.trim() && !data.investigations.trim()) throw fail(400, 'Add a medicine, investigation or advice first');
    data.medications.forEach((m, i) => {
      const missing = missingParts(m);
      if (missing.length) throw fail(400, `Medicine ${i + 1}${m.brand ? ` (${m.brand})` : ''}: missing ${missing.join(', ')}`);
    });
    const s = await db.session.findUniqueOrThrow({ where: { id: rx.sessionId }, include: { patient: true, doctor: true, chamber: true } });
    if (!s.patient) throw fail(400, 'Add the patient first');
    const { passwordHash, createdAt, tokenVersion, googleId, ...doctor } = s.doctor;
    const snapshot = JSON.parse(JSON.stringify({ doctor: { ...doctor, ...printedChamber(doctor, s.chamber ?? await currentChamber(c.doctorId)) }, patient: s.patient }));
    const r = await db.prescription.updateMany({ where: { id, status: 'DRAFT', revision }, data: { status: 'FINALIZED', finalizedAt: new Date(), snapshot } });
    if (!r.count) throw fail(409, 'The prescription changed or was already finalized. Review it again.');
    // Approving the prescription also approves the summary shown beside it.
    await db.session.update({ where: { id: rx.sessionId }, data: { summaryApprovedAt: new Date() } });
    await audit(c, 'prescription.finalize', id);
    track(c.doctorId, 'prescription_finalized');
    this.sync.changed(c.doctorId, rx.sessionId);
    const done = await db.prescription.findUniqueOrThrow({ where: { id } });
    // In the background: a missing file is made again when it is first needed.
    void archive(done, c.doctorId).catch((e) => console.error('archive failed', (e as Error).message));
    return done;
  }

  /** Returns a proposal only. Nothing is written until the doctor accepts it. */
  @Post(':id/voice') @UseInterceptors(FileInterceptor('audio', AUDIO_LIMIT))
  async voice(@Me() c: Ctx, @Param('id') id: string, @UploadedFile() file: Express.Multer.File) {
    await this.draft(c, id);
    const mime = audioMime(file);
    const { engine } = await db.doctor.findUniqueOrThrow({ where: { id: c.doctorId }, select: { engine: true } });
    if (engine === 'local') {
      try {
        const heard = await transcribeLocal(file.buffer);
        await audit(c, 'prescription.voice', id);
        const u = understand(heard, await medicineLookup(c.doctorId));
        const list = u.medicines.length ? await db.medicine.findMany({ where: await visible(c.doctorId), take: 60_000 }) : [];
        const medications = u.medicines.map((m) => ({ ...m, brand: m.spoken, generic: '', form: '', candidates: soundsLike(m.spoken, list), sure: false }));
        return { ...emptyContent(), medications, engine, heard, chiefComplaints: u.complaints.join('\n'), examination: u.vitals.join('\n'), investigations: u.tests.join('\n'), advice: u.advice.join('\n'), followUp: u.followUp };
      } catch (e) {
        console.error('dictation failed', (e as Error).message);
        throw fail(502, 'Could not process the dictation. Please try again.');
      }
    }
    let d;
    try {
      d = await parseDictation(file.buffer, mime);
    } catch (e) {
      console.error('dictation failed', (e as Error).message);
      throw fail(502, 'Could not process the dictation. Please try again.');
    }
    const medications = await Promise.all(d.medications.map(async (m) => {
      const name = (m.brand || m.spoken).trim();
      const candidates = name ? await searchMedicines(c.doctorId, name, 8) : [];
      // Products with the strength the doctor said are listed first.
      candidates.sort((a, b) => Number(strengthDiffers(m.strength, a.strength)) - Number(strengthDiffers(m.strength, b.strength)));
      return { ...m, brand: name, generic: '', candidates };
    }));
    await audit(c, 'prescription.voice', id);
    return { ...d, engine, medications };
  }

  private async draft(c: Ctx, id: string) {
    const rx = await db.prescription.findFirst({ where: { id, session: { doctorId: c.doctorId } }, include: { session: true } });
    if (!rx) throw fail(404, 'Prescription not found');
    if (rx.status !== 'DRAFT') throw fail(409, 'Finalized prescriptions cannot be changed. Create an amendment.');
    if (rx.session.status !== 'OPEN') throw fail(409, 'This session is closed');
    return rx;
  }
}
