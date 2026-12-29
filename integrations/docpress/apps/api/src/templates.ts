import { Body, Controller, Delete, Get, Param, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { z } from 'zod';
import { transcribe } from './ai';
import { AuthGuard, Ctx, Me, audit, db, fail, parse, serial } from './core';
import { samples, transcribeLocal } from './local-stt';
import { VoiceError, addVoice, removeVoice, voiceInstalled } from './voice-id';
import { content } from './rx';
import { AUDIO_LIMIT, audioMime } from './sessions';

const shown = { id: true, name: true, content: true } as const;

/** Tools of the prescription maker: saved templates and speaking into one field. */
@Controller() @UseGuards(AuthGuard)
export class WriterController {
  @Get('templates')
  list(@Me() c: Ctx) {
    return db.template.findMany({ where: { doctorId: c.doctorId }, orderBy: { name: 'asc' }, select: shown });
  }

  /** Saving under an existing name replaces it. */
  @Post('templates')
  async save(@Me() c: Ctx, @Body() body: unknown) {
    const b = parse(z.object({ name: z.string().trim().min(1).max(80), content }), body);
    if ((await db.template.count({ where: { doctorId: c.doctorId, name: { not: b.name } } })) >= 200) throw fail(400, 'You have 200 templates. Delete one first.');
    const t = await db.template.upsert({ where: { doctorId_name: { doctorId: c.doctorId, name: b.name } }, create: { ...b, doctorId: c.doctorId }, update: { content: b.content }, select: shown });
    await audit(c, 'template.save', t.id);
    return t;
  }

  @Delete('templates/:id')
  async remove(@Me() c: Ctx, @Param('id') id: string) {
    if (!(await db.template.deleteMany({ where: { id, doctorId: c.doctorId } })).count) throw fail(404, 'Template not found');
    return { ok: true };
  }

  @Get('me/voice')
  async voice(@Me() c: Ctx) {
    const v = await db.voiceProfile.findUnique({ where: { doctorId: c.doctorId }, select: { samples: true, updatedAt: true } });
    return { installed: voiceInstalled(), samples: v?.samples ?? 0, updatedAt: v?.updatedAt ?? null };
  }

  /** Learns the doctor's voice, or adds to it. Only numbers describing the voice are kept. */
  @Post('me/voice') @UseInterceptors(FileInterceptor('audio', AUDIO_LIMIT))
  async teach(@Me() c: Ctx, @UploadedFile() file: Express.Multer.File) {
    audioMime(file);
    if (!voiceInstalled()) throw fail(503, 'Voice recognition is not installed on this server (scripts/fetch-speaker-model.sh)');
    let match: number | null;
    try {
      match = await serial(`voice:${c.doctorId}`, async () => addVoice(c.doctorId, process.env.AI_PROVIDER === 'fake' ? new Float32Array() : await samples(file.buffer)));
    } catch (e) {
      if (e instanceof VoiceError) throw fail(422, e.message);
      console.error('voice training failed', (e as Error).message);
      throw fail(502, 'The recording could not be used. Please try again.');
    }
    await audit(c, 'voice.add', c.doctorId);
    return { ...(await this.voice(c)), match };
  }

  @Delete('me/voice')
  async forget(@Me() c: Ctx) {
    await removeVoice(c.doctorId);
    await audit(c, 'voice.delete', c.doctorId);
    return this.voice(c);
  }

  /** Words for one field. The audio is not kept. */
  @Post('dictate') @UseInterceptors(FileInterceptor('audio', AUDIO_LIMIT))
  async dictate(@Me() c: Ctx, @UploadedFile() file: Express.Multer.File) {
    const mime = audioMime(file);
    const { engine } = await db.doctor.findUniqueOrThrow({ where: { id: c.doctorId }, select: { engine: true } });
    try {
      return { text: engine === 'local' ? await transcribeLocal(file.buffer) : (await transcribe(file.buffer, mime)).replace(/^(Doctor|Patient):\s*/gm, '') };
    } catch (e) {
      console.error('field dictation failed', (e as Error).message);
      throw fail(502, 'Could not hear that. Please try again.');
    }
  }
}
