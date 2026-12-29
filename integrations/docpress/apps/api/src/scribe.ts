import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { saidFrom, summaryFrom, understand } from '@docpress/shared';
import { transcribe } from './ai';
import { loadAudio, purgeAudio } from './audio-store';
import { purgeCodes } from './codes';
import { db, mapLimit, serial } from './core';
import { samples, transcribeLocal } from './local-stt';
import { fillDraft, fillSummary, rewriteFields } from './summary';
import { SyncGateway } from './sync';
import { medicineLookup } from './spoken-medicines';
import { doctorTimes, doctorVoice } from './voice-id';

const SUMMARY_EVERY_MS = 12_000;
/** Slower while live words already fill the fields: this pass corrects them from the recording. */
const CHECK_EVERY_MS = 30_000;

/** Turns uploaded audio into a transcript and a summary draft. */
@Injectable()
export class Scribe implements OnApplicationBootstrap {
  /** Visits whose next summary is waiting for its turn. */
  private later = new Map<string, ReturnType<typeof setTimeout>>();
  constructor(private sync: SyncGateway) {}

  onApplicationBootstrap() {
    // Work interrupted by a restart is still PENDING in the database.
    void this.recover();
    setInterval(() => void this.recover(), 60_000).unref();
    setInterval(() => void purgeCodes().catch(() => {}), 3_600_000).unref();
    setInterval(() => void purgeAudio().catch((e) => console.error('purge failed', e.message)), 3_600_000).unref();
  }

  private async recover() {
    try {
      const stuck = await db.chunk.findMany({
        where: { status: 'PENDING', createdAt: { lt: new Date(Date.now() - 30_000) } },
        distinct: ['sessionId'], select: { sessionId: true, session: { select: { doctorId: true } } }, take: 20,
      });
      for (const c of stuck) await this.process(c.session.doctorId, c.sessionId, true);
    } catch (e) {
      console.error('recovery failed', (e as Error).message);
    }
  }

  process(doctorId: string, id: string, final: boolean) {
    return serial(`ai:${id}`, async () => {
      let error = '';
      const { engine } = await db.doctor.findUniqueOrThrow({ where: { id: doctorId }, select: { engine: true } });
      const local = engine === 'local';
      const voice = await doctorVoice(doctorId);
      // Parts are transcribed in parallel; the transcript is ordered by seq when read.
      await mapLimit(await db.chunk.findMany({ where: { sessionId: id, status: 'PENDING' }, orderBy: { seq: 'asc' } }), 3, async (ch) => {
        try {
          const audio = await loadAudio(ch.path);
          // The free engine never falls back to Gemini on its own.
          const text = local ? await transcribeLocal(audio, voice) : await transcribe(audio, ch.mime, voice ? doctorTimes(await samples(audio), voice) : undefined);
          await db.chunk.update({ where: { id: ch.id }, data: { status: 'DONE', text, error: '' } });
        } catch (e) {
          console.error('transcription failed', ch.id, (e as { status?: number }).status ?? (e as Error).name);
          error = local ? 'Free transcription failed. Press Retry, or switch to Gemini.' : 'Transcription failed. Press Retry.';
          await db.chunk.update({ where: { id: ch.id }, data: { status: 'FAILED', error } });
        }
        this.sync.changed(doctorId, id);
      });
      const s = await db.session.findUniqueOrThrow({ where: { id }, include: { chunks: { orderBy: { seq: 'asc' } } } });
      const chunks = s.chunks.filter((x) => x.status === 'DONE');
      const wait = final || !s.summarizedAt ? 0 : s.summarizedAt.getTime() + (this.sync.following(id) ? CHECK_EVERY_MS : SUMMARY_EVERY_MS) - Date.now();
      const transcript = chunks.map((x) => x.text).filter(Boolean).join('\n');
      const newText = chunks.some((x) => !s.summarizedAt || x.createdAt > s.summarizedAt);
      // The free engine cannot summarise; it fills fields from medical words it recognises.
      if (local && transcript) {
        await fillSummary(id, Object.fromEntries(Object.entries(summaryFrom(transcript)).map(([k, value]) => [k, { value, uncertain: true }])));
        await fillDraft(id, saidFrom(understand(transcript, await medicineLookup(doctorId))));
      }
      clearTimeout(this.later.get(id));
      this.later.delete(id);
      if (!local && newText && transcript) {
        if (wait > 0) {
          this.later.set(id, setTimeout(() => { this.later.delete(id); void this.process(doctorId, id, false); }, wait).unref());
        } else {
          try {
            // Words still on their way are included as they were heard live, so nothing drops out of the fields meanwhile.
            const waiting = s.chunks.filter((x) => x.status === 'PENDING').map((x) => x.text).filter(Boolean);
            const now = this.sync.unsaved(id, [...s.chunks.map((x) => x.text)]);
            await rewriteFields(id, [transcript, ...waiting, now].filter(Boolean).join('\n'), !waiting.length && !now);
          } catch (e) {
            console.error('summary failed', id, (e as { status?: number }).status ?? (e as Error).name);
            error = 'Summary failed. Press Retry.';
          }
        }
      }
      await db.session.update({ where: { id }, data: { aiError: error } });
      this.sync.changed(doctorId, id);
    }).catch((e) => console.error('processing failed', id, e.message));
  }
}
