import { CanActivate, ExecutionContext, HttpException, Injectable, createParamDecorator, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { withLock } from './locked';

export const db = withLock(new PrismaClient());
export const isProd = process.env.NODE_ENV === 'production';
/** The desktop app: one doctor, on their own computer, reachable only from it. */
export const isDesktop = process.env.DOCPRESS_DESKTOP === '1';

export function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}`);
  return v;
}

/** Refuses to start a production server with weak or missing settings. */
export function checkEnv() {
  ['DATABASE_URL', 'JWT_SECRET', 'WEB_ORIGIN', ...(isDesktop || process.env.DOCPRESS_CRM === '1' ? [] : ['REGISTRATION_CODE'])].forEach(env);
  if (!isProd) return;
  if (env('JWT_SECRET').length < 32) throw new Error('JWT_SECRET must be at least 32 characters');
  if (!isDesktop && process.env.DOCPRESS_CRM !== '1' && (env('REGISTRATION_CODE').length < 8 || env('REGISTRATION_CODE') === 'change-me')) throw new Error('REGISTRATION_CODE must be at least 8 characters');
  if (!/^[0-9a-f]{64}$/i.test(env('AUDIO_KEY'))) throw new Error('AUDIO_KEY must be 64 hex characters');
  if (isDesktop) { env('RECORD_KEY'); env('RECOVERY_KEY'); }
  if (process.env.AI_PROVIDER === 'fake') throw new Error('AI_PROVIDER=fake is not allowed in production');
  if (!isDesktop && (process.env.DOCPRESS_CRM !== '1' || process.env.CRM_ENABLE_GEMINI === '1')) env('GEMINI_API_KEY');
}

export interface Ctx { doctorId: string; deviceId: string; }
/** The appointment desk: the doctor, or an assistant who books for them. */
export interface DeskCtx extends Ctx { assistantId?: string; mobile?: string; /** Set for an assistant: the only chambers they may see. */ chamberIds?: string[] }

export const signToken = (d: { id: string; tokenVersion: number }) => jwt.sign({ sub: d.id, tv: d.tokenVersion }, env('JWT_SECRET'), { expiresIn: '12h' });

/** Returns the doctor id, or throws if the token is invalid or has been revoked. */
export async function verifyToken(t: string): Promise<string> {
  const { sub, tv = 0, role, purpose, crm } = jwt.verify(t, env('JWT_SECRET'), { algorithms: ['HS256'] }) as { sub: string; tv?: number; role?: string; purpose?: string; crm?: boolean };
  // An assistant's token never opens anything meant for the doctor.
  if (role || purpose || !sub || (process.env.DOCPRESS_CRM === '1' && !crm)) throw new Error('not a doctor');
  const d = await db.doctor.findUnique({ where: { id: sub }, select: { tokenVersion: true } });
  if (!d || d.tokenVersion !== tv) throw new Error('revoked');
  return sub;
}

export const signAssistant = (a: { id: string; tokenVersion: number }) => jwt.sign({ sub: a.id, tv: a.tokenVersion, role: 'assistant' }, env('JWT_SECRET'), { expiresIn: '12h' });

export async function verifyAssistant(t: string) {
  const { sub, tv, role } = jwt.verify(t, env('JWT_SECRET'), { algorithms: ['HS256'] }) as { sub: string; tv: number; role?: string };
  const a = role === 'assistant' ? await db.assistant.findUnique({ where: { id: sub }, include: { chambers: { where: { archived: false }, select: { id: true }, orderBy: { createdAt: 'asc' } } } }) : null;
  if (!a || !a.active || a.tokenVersion !== tv) throw new Error('revoked');
  return a;
}

/** Lets in the doctor or an assistant. Use only for appointments. */
@Injectable()
export class DeskGuard implements CanActivate {
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const t = String(req.headers.authorization || '').replace(/^Bearer /, '');
    const deviceId = String(req.headers['x-device-id'] || 'unknown').slice(0, 64);
    try {
      req.ctx = { doctorId: await verifyToken(t), deviceId } satisfies DeskCtx;
      return true;
    } catch { /* maybe an assistant */ }
    try {
      const a = await verifyAssistant(t);
      req.ctx = { doctorId: a.doctorId, deviceId: `assistant:${a.id}`, assistantId: a.id, mobile: a.mobile, chamberIds: a.chambers.map((x) => x.id) } satisfies DeskCtx;
      return true;
    } catch {
      throw new UnauthorizedException('Please sign in again');
    }
  }
}

@Injectable()
export class AuthGuard implements CanActivate {
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    try {
      const doctorId = await verifyToken(String(req.headers.authorization || '').replace(/^Bearer /, ''));
      req.ctx = { doctorId, deviceId: String(req.headers['x-device-id'] || 'unknown').slice(0, 64) } satisfies Ctx;
      return true;
    } catch {
      throw new UnauthorizedException('Please sign in again');
    }
  }
}
export const Me = createParamDecorator((_: unknown, ctx: ExecutionContext): DeskCtx => ctx.switchToHttp().getRequest().ctx);

export function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const r = schema.safeParse(body);
  if (!r.success) throw new BadRequestException(r.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; '));
  return r.data;
}

export const fail = (status: number, message: string) => new HttpException(message, status);

export const audit = (c: Ctx, action: string, entityId: string) =>
  db.auditLog.create({ data: { doctorId: c.doctorId, deviceId: c.deviceId, action, entityId } });

/** Fixed-window limiter. In memory, so it counts per API instance. */
export function limiter(max: number, windowMs: number) {
  const hits = new Map<string, { n: number; until: number }>();
  setInterval(() => { for (const [k, v] of hits) if (v.until < Date.now()) hits.delete(k); }, windowMs).unref();
  return (key: string) => {
    const h = hits.get(key);
    if (!h || h.until < Date.now()) { hits.set(key, { n: 1, until: Date.now() + windowMs }); return true; }
    return ++h.n <= max;
  };
}

/** Serialises async work per key. Single API instance only. */
const tails = new Map<string, Promise<unknown>>();
export function serial<T>(key: string, job: () => Promise<T>): Promise<T> {
  const next = (tails.get(key) ?? Promise.resolve()).then(job, job);
  const tail = next.catch(() => {}).finally(() => { if (tails.get(key) === tail) tails.delete(key); });
  tails.set(key, tail);
  return next;
}

export async function mapLimit<T>(items: T[], limit: number, job: (item: T) => Promise<void>) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => { while (next < items.length) await job(items[next++]); }));
}
