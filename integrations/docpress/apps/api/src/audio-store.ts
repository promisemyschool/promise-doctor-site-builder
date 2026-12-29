import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { db } from './core';

/** Recordings and prescription files are AES-256-GCM encrypted when AUDIO_KEY is set (required in production). */
const MAGIC = Buffer.from('DPE1');
const key = () => (process.env.AUDIO_KEY ? Buffer.from(process.env.AUDIO_KEY, 'hex') : null);
export const root = () => process.env.UPLOAD_DIR || './uploads';

export function seal(data: Buffer, k = key()): Buffer {
  if (!k) return data;
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', k, iv);
  const body = Buffer.concat([c.update(data), c.final()]);
  return Buffer.concat([MAGIC, iv, c.getAuthTag(), body]);
}

export function unseal(raw: Buffer, k = key()): Buffer {
  if (!raw.subarray(0, 4).equals(MAGIC)) return raw;
  if (!k) throw new Error('AUDIO_KEY is required to read this file');
  const d = createDecipheriv('aes-256-gcm', k, raw.subarray(4, 16));
  d.setAuthTag(raw.subarray(16, 32));
  return Buffer.concat([d.update(raw.subarray(32)), d.final()]);
}

export async function saveFile(dir: string, name: string, data: Buffer) {
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const path = join(dir, name);
  // Written aside first, so a crash never leaves half a file under the real name.
  await writeFile(`${path}.tmp`, seal(data), { mode: 0o600 });
  await rename(`${path}.tmp`, path);
  return path;
}

export const saveAudio = (sessionId: string, name: string, data: Buffer) => saveFile(join(root(), sessionId), name, data);
export const loadAudio = async (path: string) => unseal(await readFile(path));

/** Deletes recordings older than the retention period. Transcripts are kept. */
export async function purgeAudio() {
  const days = Number(process.env.AUDIO_RETENTION_DAYS ?? 30);
  if (!(days >= 0)) return 0;
  const old = await db.chunk.findMany({ where: { path: { not: '' }, createdAt: { lt: new Date(Date.now() - days * 86_400_000) } }, take: 500 });
  for (const c of old) {
    await rm(c.path, { force: true });
    await db.chunk.update({ where: { id: c.id }, data: { path: '', ...(c.status === 'DONE' ? {} : { status: 'FAILED', error: 'Audio expired' }) } });
  }
  return old.length;
}
