import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { db, env, fail, limiter } from './core';

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
const hashOtp = (key: string, code: string) => sha256(`${env('JWT_SECRET')}:${key}:${code}`);
const perDestination = limiter(5, 60 * 60_000);
const daily = limiter(Number(process.env.OTP_DAILY_LIMIT ?? 300), 24 * 60 * 60_000);

/** Creates a 6-digit code, limited per destination and per day so SMS cannot be drained. */
export async function issueOtp(key: string) {
  const old = await db.code.findUnique({ where: { key } });
  if (old && Date.now() - old.createdAt.getTime() < 60_000) throw fail(429, 'Please wait a minute before asking for another code.');
  if (!perDestination(key) || !daily('all')) throw fail(429, 'Too many codes requested. Try again later.');
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const row = { hash: hashOtp(key, code), attempts: 0, createdAt: new Date(), expiresAt: new Date(Date.now() + 10 * 60_000) };
  await db.code.upsert({ where: { key }, create: { key, ...row }, update: row });
  return code;
}

/** Single use; five wrong guesses kill the code. */
export async function checkOtp(key: string, code: string) {
  // Counting the attempt first makes parallel guessing no cheaper.
  const n = await db.code.updateMany({ where: { key, attempts: { lt: 5 }, expiresAt: { gt: new Date() } }, data: { attempts: { increment: 1 } } });
  const row = n.count ? await db.code.findUnique({ where: { key } }) : null;
  if (!row || !timingSafeEqual(Buffer.from(row.hash), Buffer.from(hashOtp(key, code)))) throw fail(400, 'Wrong or expired code');
  if (!(await db.code.deleteMany({ where: { key, hash: row.hash } })).count) throw fail(400, 'Wrong or expired code');
}

export async function putHandoff(prefix: string, data: object, ttlMs: number) {
  const token = randomBytes(32).toString('base64url');
  await db.code.create({ data: { key: `${prefix}:${sha256(token)}`, hash: '', data: data as any, expiresAt: new Date(Date.now() + ttlMs) } });
  return token;
}

export async function takeHandoff<T>(prefix: string, token: string): Promise<T> {
  const key = `${prefix}:${sha256(token)}`;
  const row = await db.code.findUnique({ where: { key } });
  if (!row || !(await db.code.deleteMany({ where: { key } })).count || row.expiresAt < new Date()) throw fail(400, 'This sign-in link has expired. Start again.');
  return row.data as T;
}

export const purgeCodes = () => db.code.deleteMany({ where: { expiresAt: { lt: new Date(Date.now() - 60 * 60_000) } } });
