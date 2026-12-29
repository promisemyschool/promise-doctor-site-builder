import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { Engine, ReadProposal, emptyContent } from '@docpress/shared';
import { readPhoto } from '../ai';
import { db, fail } from '../core';
import { ask, hasHelper } from '../helper';
import { readTextOnDevice, readerInstalled } from './ocr';
import { MedicineIndex } from './medicine-index';
import { ReadMedicine, Reading, parsePrescriptionText, readDosing } from './parse-text';

const isImage = (b: Buffer) => (b[0] === 0xff && b[1] === 0xd8) || b.subarray(0, 4).toString('latin1') === '\x89PNG' || (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP');

/** Turns the photo upright, shrinks it, and drops hidden data such as where it was taken. */
export async function prepare(photo: Buffer): Promise<Buffer> {
  if (!isImage(photo)) throw fail(400, 'Use a JPG, PNG or WebP photo');
  if (hasHelper) {
    try { return Buffer.from(await ask<Uint8Array>('photo', { data: photo }, 30_000)); } catch (e) {
      console.error('photo not usable', (e as Error).message);
      throw fail(400, 'This photo could not be opened. Try another one.');
    }
  }
  const dir = await mkdtemp(join(tmpdir(), 'docpress-photo-'));
  try {
    const from = join(dir, 'in'), to = join(dir, 'out.jpg');
    await writeFile(from, photo, { mode: 0o600 });
    await promisify(execFile)('ffmpeg', ['-v', 'error', '-i', from, '-frames:v', '1', '-vf', "scale='min(2576,iw)':'min(2576,ih)':force_original_aspect_ratio=decrease", '-map_metadata', '-1', '-q:v', '3', to], { timeout: 30_000 });
    return await readFile(to);
  } catch (e) {
    console.error('photo not usable', (e as { code?: unknown }).code ?? '');
    throw fail(400, 'This photo could not be opened. Try another one.');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

let kept: { key: string; index: MedicineIndex; at: number } | undefined;
async function medicineIndex(doctorId: string) {
  const where = { OR: [{ doctorId: null }, { doctorId }] };
  const key = `${doctorId}:${await db.medicine.count({ where })}`;
  if (kept?.key !== key || Date.now() - kept.at > 600_000) {
    const rows = await db.medicine.findMany({ where, take: 60_000 });
    kept = { key, at: Date.now(), index: new MedicineIndex(rows.map((m) => ({ id: m.id, brandNameEn: m.brand, brandNameBn: null, strength: m.strength, dosageForm: m.form, genericNameEn: m.generic || null }))) };
  }
  return kept.index;
}

/** Reads a photo of a prescription. In free mode nothing leaves this server; with Gemini the photo goes to Google. */
export async function readPrescription(doctorId: string, engine: Engine, photo: Buffer): Promise<ReadProposal> {
  const jpeg = await prepare(photo);
  const index = await medicineIndex(doctorId);
  let reading: Reading;
  let heard = '';
  if (engine === 'local') {
    if (process.env.AI_PROVIDER !== 'fake' && !readerInstalled()) throw fail(503, 'The photo reader is not installed on this server (scripts/copy-reader.sh)');
    try {
      heard = process.env.AI_PROVIDER === 'fake' ? 'Dr. Fake Reader\nDate: 01/12/2026\nTab. Sample Para 500 mg\n1+0+1 5 days\nCBC\nRBS 8.0\nFollow up after 7 days' : await readTextOnDevice(jpeg);
    } catch (e) {
      console.error('photo reading failed', (e as Error).message);
      throw fail(502, 'The photo could not be read. Please try again.');
    }
    reading = parsePrescriptionText(heard, index);
  } else {
    let r;
    try { r = await readPhoto(jpeg); } catch (e) {
      console.error('photo reading failed', (e as { status?: number }).status ?? (e as Error).name);
      throw fail(502, 'The photo could not be read. Please try again, or switch to Free.');
    }
    const medicines = r.medicines.filter((m) => m.name.trim()).slice(0, 40).map((m): ReadMedicine => {
      const dosing = readDosing(m.asWritten);
      const match = index.match(`${m.dosageForm} ${m.name} ${m.strength}`, { strength: m.strength || null, dosageForm: m.dosageForm || null });
      return { written: m.asWritten, name: m.name, strength: m.strength, form: m.dosageForm, frequency: m.frequency || (dosing.frequency ?? ''), duration: m.duration || (dosing.duration ?? ''), candidateIds: match.matches.map((x) => x.medicine.id), certain: match.certain };
    });
    reading = { medicines, tests: r.tests, results: r.testResults, followUp: r.followUp, date: r.date, doctorName: r.doctorName, complaints: r.complaints, vitals: r.vitals };
    heard = medicines.map((m) => m.written).concat(r.tests).join('\n');
    if (!r.isPrescription) throw fail(422, 'This does not look like a prescription');
    return proposal(reading, heard, 'gemini', r.diagnosis, r.advice);
  }
  if (!reading.medicines.length && !reading.tests.length && !reading.results.length) throw fail(422, 'Nothing could be read. Try a closer, brighter and flatter photo.');
  return proposal(reading, heard, 'local', [], []);
}

/** Written the way the blood pressure box expects it. */
const tidyBp = (v: string) => { const m = v.match(/^\s*b\.?\s*p\.?\s*[:=-]?\s*(\d{2,3})\s*\/\s*(\d{2,3})\s*(?:mm\s*hg)?\s*$/i); return m ? `BP: ${m[1]}/${m[2]} mmHg` : v; };

async function proposal(r: Reading, heard: string, engine: Engine, diagnosis: string[], advice: string[]): Promise<ReadProposal> {
  const rows = new Map((await db.medicine.findMany({ where: { id: { in: r.medicines.flatMap((m) => m.candidateIds) } } })).map((m) => [m.id, m]));
  const join = (list: string[]) => list.map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 40).join('\n').slice(0, 3000);
  const cut = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 200);
  return {
    ...emptyContent(), engine, readBy: engine === 'local' ? 'device' : 'cloud', heard: heard.slice(0, 6000), doctorName: cut(r.doctorName), date: cut(r.date),
    chiefComplaints: join(r.complaints), examination: join([...r.vitals.map(tidyBp), ...r.results]), diagnosis: join(diagnosis), investigations: join(r.tests), advice: join(advice), followUp: cut(r.followUp),
    medications: r.medicines.map((m) => ({
      spoken: cut(m.written), brand: cut(m.name), generic: '', strength: cut(m.strength), form: cut(m.form), dose: '', frequency: cut(m.frequency), duration: cut(m.duration), instructions: '',
      sure: m.certain, candidates: m.candidateIds.flatMap((id) => rows.get(id) ?? []),
    })),
  };
}
