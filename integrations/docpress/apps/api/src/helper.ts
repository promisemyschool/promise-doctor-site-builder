import { randomUUID } from 'node:crypto';
import { isDesktop } from './core';

/*
 * In the desktop app, the app's own hidden windows make PDFs, read photos and open recordings,
 * so the doctor needs neither Chrome nor ffmpeg. The online server has no such port and uses those programs.
 */
interface Port { postMessage(m: unknown): void; on(event: 'message', f: (e: { data: Answer }) => void): void }
interface Answer { id: string; value?: Uint8Array | Float32Array; error?: string }
const port = isDesktop ? (process as unknown as { parentPort?: Port }).parentPort : undefined;
export const hasHelper = !!port;

const waiting = new Map<string, (a: Answer) => void>();
port?.on('message', ({ data }) => waiting.get(data.id)?.(data));

export function ask<T extends Uint8Array | Float32Array>(kind: 'pdf' | 'audio' | 'photo', body: { html: string } | { data: Buffer }, timeout: number): Promise<T> {
  const id = randomUUID();
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timed out')), timeout);
    waiting.set(id, (a) => { clearTimeout(timer); if (a.error !== undefined) reject(new Error(a.error)); else resolve(a.value as T); });
    port!.postMessage({ id, kind, ...body });
  }).finally(() => waiting.delete(id));
}

/** Opens a page of this process in a hidden window. Returns how to close it. */
export function openPage(url: string, failed: (message: string) => void): () => void {
  const id = randomUUID();
  waiting.set(id, (a) => failed(a.error ?? 'closed'));
  port!.postMessage({ id, kind: 'page', url });
  return () => { waiting.delete(id); port!.postMessage({ id, kind: 'close' }); };
}
