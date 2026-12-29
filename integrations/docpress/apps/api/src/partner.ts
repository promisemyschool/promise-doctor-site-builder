import { createHmac, randomUUID } from 'node:crypto';
import { isProd } from './core';

/*
 * Signed, read-only calls to Medireviewz. Each request carries a key id, the time, a one-time number and a signature
 * over all of them and the exact address, so it cannot be changed, forged, or sent again. Only search words for a
 * medicine leave this server: never anything about a doctor, a patient or a visit.
 */
export interface PartnerMedicine { id: string; brand: string; generic: string; strength: string; form: string; manufacturer: string }
export interface PartnerTest { id: string; name: string }

const config = () => {
  const { MEDIREVIEWZ_URL: url, MEDIREVIEWZ_KEY_ID: keyId, MEDIREVIEWZ_SECRET: secret } = process.env;
  return url && keyId && secret ? { url: url.replace(/\/$/, ''), keyId, secret } : null;
};
export const partnerOn = () => !!config();

/** Stops a server with a half-made or unsafe connection from starting. */
export function checkPartner() {
  const { MEDIREVIEWZ_URL: url = '', MEDIREVIEWZ_KEY_ID: id = '', MEDIREVIEWZ_SECRET: secret = '' } = process.env;
  if (!url && !id && !secret) return;
  if (!url || !id || !secret) throw new Error('Set MEDIREVIEWZ_URL, MEDIREVIEWZ_KEY_ID and MEDIREVIEWZ_SECRET together, or none of them');
  if (secret.length < 32) throw new Error('MEDIREVIEWZ_SECRET must be at least 32 characters');
  const { protocol, hostname } = new URL(url);
  if (protocol !== 'https:' && !(!isProd && ['localhost', '127.0.0.1'].includes(hostname))) throw new Error('MEDIREVIEWZ_URL must start with https://');
}

export const signature = (secret: string, path: string, time: string, nonce: string) => createHmac('sha256', secret).update(['v1', 'GET', path, time, nonce].join('\n')).digest('hex');

async function get<T>(path: string, timeout: number): Promise<T> {
  const c = config();
  if (!c) throw new Error('not connected');
  const time = String(Math.floor(Date.now() / 1000));
  const nonce = randomUUID();
  const res = await fetch(c.url + path, {
    headers: { accept: 'application/json', 'user-agent': 'DocPress-Server/1', 'x-partner-key': c.keyId, 'x-partner-time': time, 'x-partner-nonce': nonce, 'x-partner-signature': signature(c.secret, path, time, nonce) },
    // A signature is never handed on to another address.
    redirect: 'error', signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok) throw new Error(`Medireviewz answered ${res.status}`);
  return res.json() as Promise<T>;
}

export const searchPartner = (q: string) => get<{ items: PartnerMedicine[] }>(`/api/partner/medicines?${new URLSearchParams({ q, limit: '20' })}`, 1500);
export const pagePartner = (after: string) => get<{ items: PartnerMedicine[]; next: string }>(`/api/partner/medicines?${new URLSearchParams({ after, limit: '1000' })}`, 30_000);
export const testsPartner = () => get<{ items: PartnerTest[] }>('/api/partner/tests', 10_000);
