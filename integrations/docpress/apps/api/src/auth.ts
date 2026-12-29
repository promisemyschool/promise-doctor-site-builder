import { Body, Controller, Delete, Get, Patch, Post, Query, Res, UseGuards } from '@nestjs/common';
import type { Doctor } from '@prisma/client';
import bcrypt from 'bcryptjs';
import type { Response } from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import jwt from 'jsonwebtoken';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { track } from './analytics';
import { checkOtp, issueOtp, putHandoff, sha256, takeHandoff } from './codes';
import { removeFiles } from './rx-files';
import { AuthGuard, Ctx, Me, audit, db, env, fail, isDesktop, isProd, limiter, parse, signToken } from './core';
import { bdMobile, mailAvailable, sendCodeMail, sendCodeSms, smsAvailable } from './messaging';

const profile = {
  name: z.string().trim().min(2).max(100),
  qualifications: z.string().max(200).default(''),
  specialty: z.string().max(100).default(''),
  bmdc: z.string().max(30).default(''),
  phone: z.string().max(30).default(''),
};
/** The first chamber, made together with the account. */
const firstChamber = { chamberName: z.string().trim().max(150).default(''), chamberAddress: z.string().trim().max(300).default('') };
const chamberFor = (name: string, address: string, phone: string) => ({ chambers: { create: { name, address, phone } } });
export const publicDoctor = ({ passwordHash, createdAt, tokenVersion, googleId, ...d }: Doctor) => ({ ...d, hasPassword: !!passwordHash, hasGoogle: !!googleId });
const attempts = limiter(10, 5 * 60_000);
const recoveries = limiter(10, 15 * 60_000);
/** As typed from paper: spaces, dashes and look-alike letters do not matter. */
const tidyKey = (k: string) => k.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
const passwordRule = z.string().min(8).max(72);

/** A verified way to reach someone: proof from an OTP or from Google. */
interface Identity { email?: string; mobile?: string; googleId?: string; name?: string }

const destination = z.object({ mobile: z.string().max(20).optional(), email: z.email().toLowerCase().optional() })
  .refine((v) => !!v.mobile !== !!v.email, 'Give a mobile number or an email');
function normalize(v: { mobile?: string; email?: string }): { mobile: string; email?: undefined } | { email: string; mobile?: undefined } {
  if (v.email) return { email: v.email };
  const mobile = bdMobile(v.mobile!);
  if (!mobile) throw fail(400, 'Enter a Bangladesh mobile number, like 01712345678');
  return { mobile };
}
async function send(to: { mobile?: string; email?: string }, key: string) {
  if (to.mobile ? !smsAvailable() : !mailAvailable()) throw fail(503, 'This sign-in method is not available');
  const code = await issueOtp(key);
  if (to.mobile) await sendCodeSms(to.mobile, code);
  else await sendCodeMail(to.email!, code);
}

/** Signs in the owner of a verified identity, or returns a ticket to finish registration. */
async function resolve(id: Identity) {
  let doctor = id.googleId ? await db.doctor.findUnique({ where: { googleId: id.googleId } }) : null;
  if (!doctor && id.mobile) doctor = await db.doctor.findUnique({ where: { mobile: id.mobile } });
  if (!doctor && id.email) doctor = await db.doctor.findUnique({ where: { email: id.email } });
  if (!doctor) {
    return { signupToken: jwt.sign({ ...id, purpose: 'signup' }, env('JWT_SECRET'), { expiresIn: '15m' }), suggested: { name: id.name ?? '', email: id.email ?? '', mobile: id.mobile ?? '' } };
  }
  const data: Partial<Doctor> = {};
  if (id.googleId && !doctor.googleId) data.googleId = id.googleId;
  if (id.email && doctor.email === id.email && !doctor.emailVerified) {
    // Someone may have registered this address without owning it: drop their password and sessions.
    Object.assign(data, { emailVerified: true, passwordHash: null, tokenVersion: doctor.tokenVersion + 1 });
  }
  if (Object.keys(data).length) doctor = await db.doctor.update({ where: { id: doctor.id }, data });
  track(doctor.id, 'login', { method: id.googleId ? 'google' : id.mobile ? 'sms' : 'email' });
  return { token: signToken(doctor), doctor: publicDoctor(doctor) };
}

/* Google: the API runs the code flow for web and app, then hands back a one-time code. */
const googleOn = () => !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET;
const redirectUri = () => `${process.env.API_PUBLIC_URL || `http://localhost:${process.env.PORT || 4000}`}/auth/google/callback`;
// Development and tests can point these at a stand-in. Production always uses Google.
const standIn = isProd ? undefined : process.env.GOOGLE_STAND_IN_URL;
const googleKeys = createRemoteJWKSet(new URL(standIn ? `${standIn}/certs` : 'https://www.googleapis.com/oauth2/v3/certs'));
function allowedReturn(url: string) {
  const web = env('WEB_ORIGIN').split(',').map((o) => `${o}/auth`);
  return web.includes(url) || url === 'docpress://auth' || (!isProd && /^exp:\/\/[\d.a-z:-]+\/--\/auth$/i.test(url));
}

@Controller()
export class AuthController {
  @Get('auth/options')
  async options() {
    // The desktop app belongs to one doctor, who makes the account the first time it opens.
    if (isDesktop) return { sms: false, email: false, google: false, desktop: (await db.doctor.count()) ? 'ready' : 'new' };
    return { sms: smsAvailable(), email: mailAvailable(), google: googleOn() };
  }

  @Post('auth/otp/request')
  async otpRequest(@Body() body: unknown) {
    const to = normalize(parse(destination, body));
    await send(to, `login:${to.mobile ?? to.email}`);
    return { ok: true };
  }

  @Post('auth/otp/verify')
  async otpVerify(@Body() body: unknown) {
    const b = parse(z.object({ mobile: z.string().optional(), email: z.email().toLowerCase().optional(), code: z.string().regex(/^\d{6}$/) }), body);
    const to = normalize(parse(destination, b));
    await checkOtp(`login:${to.mobile ?? to.email}`, b.code);
    return resolve(to);
  }

  @Get('auth/google/start')
  async googleStart(@Query() query: unknown, @Res() res: Response) {
    if (!googleOn()) throw fail(503, 'Google sign-in is not configured');
    const q = parse(z.object({ return: z.string().max(200), challenge: z.string().regex(/^[0-9a-f]{64}$/) }), query);
    if (!allowedReturn(q.return)) throw fail(400, 'This return address is not allowed');
    const verifier = randomBytes(48).toString('base64url');
    const state = await putHandoff('gstate', { verifier, returnTo: q.return, challenge: q.challenge }, 10 * 60_000);
    const url = new URL(standIn ? `${standIn}/auth` : 'https://accounts.google.com/o/oauth2/v2/auth');
    url.search = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: redirectUri(), response_type: 'code', scope: 'openid email profile',
      state, code_challenge: Buffer.from(sha256(verifier), 'hex').toString('base64url'), code_challenge_method: 'S256', prompt: 'select_account',
    }).toString();
    res.redirect(url.href);
  }

  @Get('auth/google/callback')
  async googleCallback(@Query('code') code: string, @Query('state') state: string, @Res() res: Response) {
    const flow = await takeHandoff<{ verifier: string; returnTo: string; challenge: string }>('gstate', String(state ?? ''));
    const back = (params: string) => res.redirect(`${flow.returnTo}?${params}`);
    if (!code) return back('error=cancelled');
    try {
      const r = await fetch(standIn ? `${standIn}/token` : 'https://oauth2.googleapis.com/token', {
        method: 'POST',
        body: new URLSearchParams({ code: String(code), code_verifier: flow.verifier, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: redirectUri(), grant_type: 'authorization_code' }),
        signal: AbortSignal.timeout(10_000),
      });
      const { id_token } = (await r.json()) as { id_token?: string };
      const { payload } = await jwtVerify(id_token!, googleKeys, { issuer: standIn ?? ['https://accounts.google.com', 'accounts.google.com'], audience: process.env.GOOGLE_CLIENT_ID });
      if (!payload.sub || typeof payload.email !== 'string' || payload.email_verified !== true) throw new Error('unverified');
      const identity: Identity = { googleId: payload.sub, email: payload.email.toLowerCase(), name: typeof payload.name === 'string' ? payload.name.slice(0, 80) : undefined };
      const login = await putHandoff('glogin', { identity, challenge: flow.challenge }, 2 * 60_000);
      return back(`code=${login}`);
    } catch (e) {
      console.error('google sign-in failed', (e as Error).name);
      return back('error=failed');
    }
  }

  /** Only the app that started the flow knows the secret behind its challenge. */
  @Post('auth/google/exchange')
  async googleExchange(@Body() body: unknown) {
    const b = parse(z.object({ code: z.string().max(100), secret: z.string().min(16).max(200) }), body);
    const data = await takeHandoff<{ identity: Identity; challenge: string }>('glogin', b.code);
    if (sha256(b.secret) !== data.challenge) throw fail(400, 'This sign-in link has expired. Start again.');
    return resolve(data.identity);
  }

  /** Finishes registration for a verified mobile, email or Google account. Invite-only. */
  @Post('auth/signup')
  async signup(@Body() body: unknown) {
    const b = parse(z.object({ signupToken: z.string(), code: z.string(), ...profile, ...firstChamber }), body);
    const { signupToken, code, chamberName, chamberAddress, ...data } = b;
    let id: Identity & { purpose?: string };
    try {
      id = jwt.verify(signupToken, env('JWT_SECRET'), { algorithms: ['HS256'] }) as Identity & { purpose?: string };
    } catch {
      throw fail(400, 'Verification expired. Start again.');
    }
    if (id.purpose !== 'signup') throw fail(400, 'Verification expired. Start again.');
    if (code !== env('REGISTRATION_CODE')) throw fail(403, 'Wrong registration code');
    const taken = [id.email && { email: id.email }, id.mobile && { mobile: id.mobile }, id.googleId && { googleId: id.googleId }].filter(Boolean) as object[];
    if (await db.doctor.findFirst({ where: { OR: taken } })) throw fail(409, 'This account already exists. Sign in instead.');
    const doctor = await db.doctor.create({ data: { ...data, email: id.email, emailVerified: !!id.email, mobile: id.mobile, googleId: id.googleId, phone: data.phone || id.mobile || '', ...chamberFor(chamberName, chamberAddress, data.phone || id.mobile || '') } });
    track(doctor.id, 'sign_up', { method: id.googleId ? 'google' : id.mobile ? 'sms' : 'email' });
    return { token: signToken(doctor), doctor: publicDoctor(doctor) };
  }

  @Post('auth/register')
  async register(@Body() body: unknown) {
    const b = parse(z.object({ email: z.email().toLowerCase(), password: passwordRule, code: z.string().default(''), ...profile, ...firstChamber }), body);
    const { password, code, chamberName, chamberAddress, ...data } = b;
    if (isDesktop) { if (await db.doctor.count()) throw fail(403, 'This computer already has an account'); }
    else if (code !== env('REGISTRATION_CODE')) throw fail(403, 'Wrong registration code');
    if (await db.doctor.findUnique({ where: { email: data.email } })) throw fail(409, 'This email is already registered');
    const doctor = await db.doctor.create({ data: { ...data, passwordHash: await bcrypt.hash(password, 12), ...chamberFor(chamberName, chamberAddress, data.phone) } });
    track(doctor.id, 'sign_up', { method: 'password' });
    return { token: signToken(doctor), doctor: publicDoctor(doctor) };
  }

  @Post('auth/login')
  async login(@Body() body: unknown) {
    const b = parse(z.object({ email: z.string().toLowerCase(), password: z.string() }), body);
    if (!attempts(b.email)) throw fail(429, 'Too many attempts. Try again in a few minutes.');
    const doctor = await db.doctor.findUnique({ where: { email: b.email } });
    if (!doctor?.passwordHash || !(await bcrypt.compare(b.password, doctor.passwordHash))) throw fail(401, 'Wrong email or password');
    track(doctor.id, 'login', { method: 'password' });
    return { token: signToken(doctor), doctor: publicDoctor(doctor) };
  }

  /** Desktop only: the printed key sets a new password, since there is no email or SMS to do it with. */
  @Post('auth/recover')
  async recover(@Body() body: unknown) {
    if (!isDesktop) throw fail(404, 'Not found');
    const b = parse(z.object({ key: z.string().max(100), password: passwordRule }), body);
    if (!recoveries('all')) throw fail(429, 'Too many attempts. Try again in 15 minutes.');
    const hash = (k: string) => Buffer.from(sha256(tidyKey(k)), 'hex');
    if (!timingSafeEqual(hash(b.key), hash(env('RECOVERY_KEY')))) throw fail(400, 'This is not the recovery key of these records');
    const d = await db.doctor.findFirstOrThrow({ orderBy: { createdAt: 'asc' } });
    const doctor = await db.doctor.update({ where: { id: d.id }, data: { passwordHash: await bcrypt.hash(b.password, 12), tokenVersion: { increment: 1 } } });
    await audit({ doctorId: d.id, deviceId: 'recovery' }, 'auth.recover', d.id);
    return { token: signToken(doctor), doctor: publicDoctor(doctor) };
  }

  /** Shown again only to someone who knows the password. */
  @Post('me/recovery-key') @UseGuards(AuthGuard)
  async recoveryKey(@Me() c: Ctx, @Body() body: unknown) {
    if (!isDesktop) throw fail(404, 'Not found');
    const b = parse(z.object({ password: z.string() }), body);
    if (!attempts(`pw:${c.doctorId}`)) throw fail(429, 'Too many attempts. Try again in a few minutes.');
    const d = await db.doctor.findUniqueOrThrow({ where: { id: c.doctorId } });
    if (!d.passwordHash || !(await bcrypt.compare(b.password, d.passwordHash))) throw fail(400, 'The password is wrong');
    await audit(c, 'auth.recovery-key', d.id);
    return { key: env('RECOVERY_KEY') };
  }

  /** Changing the password signs out every other device. Accounts without one can set it. */
  @Post('auth/password') @UseGuards(AuthGuard)
  async changePassword(@Me() c: Ctx, @Body() body: unknown) {
    const b = parse(z.object({ current: z.string().default(''), next: passwordRule }), body);
    if (!attempts(`pw:${c.doctorId}`)) throw fail(429, 'Too many attempts. Try again in a few minutes.');
    const d = await db.doctor.findUniqueOrThrow({ where: { id: c.doctorId } });
    if (!d.email) throw fail(400, 'Add an email address first');
    if (d.passwordHash && !(await bcrypt.compare(b.current, d.passwordHash))) throw fail(400, 'Current password is wrong');
    const doctor = await db.doctor.update({ where: { id: d.id }, data: { passwordHash: await bcrypt.hash(b.next, 12), tokenVersion: { increment: 1 } } });
    await audit(c, 'auth.password', d.id);
    return { token: signToken(doctor), doctor: publicDoctor(doctor) };
  }

  /** Adds or verifies a mobile number or email on the signed-in account. */
  @Post('me/link/request') @UseGuards(AuthGuard)
  async linkRequest(@Me() c: Ctx, @Body() body: unknown) {
    const to = normalize(parse(destination, body));
    await send(to, `link:${c.doctorId}:${to.mobile ?? to.email}`);
    return { ok: true };
  }

  @Post('me/link/verify') @UseGuards(AuthGuard)
  async linkVerify(@Me() c: Ctx, @Body() body: unknown) {
    const b = parse(z.object({ mobile: z.string().optional(), email: z.email().toLowerCase().optional(), code: z.string().regex(/^\d{6}$/) }), body);
    const to = normalize(parse(destination, b));
    await checkOtp(`link:${c.doctorId}:${to.mobile ?? to.email}`, b.code);
    const other = await db.doctor.findFirst({ where: to.mobile ? { mobile: to.mobile } : { email: to.email } });
    if (other && other.id !== c.doctorId) throw fail(409, 'That is already used by another account');
    const doctor = await db.doctor.update({ where: { id: c.doctorId }, data: to.mobile ? { mobile: to.mobile } : { email: to.email, emailVerified: true } });
    await audit(c, 'auth.link', c.doctorId);
    return publicDoctor(doctor);
  }

  @Post('auth/logout-all') @UseGuards(AuthGuard)
  async logoutAll(@Me() c: Ctx) {
    await db.doctor.update({ where: { id: c.doctorId }, data: { tokenVersion: { increment: 1 } } });
    await audit(c, 'auth.logout-all', c.doctorId);
    return { ok: true };
  }

  /** Permanently removes the account with every record and recording it owns. */
  @Delete('me') @UseGuards(AuthGuard)
  async remove(@Me() c: Ctx, @Body() body: unknown) {
    parse(z.object({ confirm: z.literal('DELETE') }), body);
    const doctorId = c.doctorId;
    const sessions = await db.session.findMany({ where: { doctorId }, select: { id: true } });
    await db.$transaction([
      db.chunk.deleteMany({ where: { session: { doctorId } } }),
      db.delivery.deleteMany({ where: { doctorId } }),
      db.template.deleteMany({ where: { doctorId } }),
      db.voiceProfile.deleteMany({ where: { doctorId } }),
      db.appointment.deleteMany({ where: { doctorId } }),
      db.assistant.deleteMany({ where: { doctorId } }),
      db.doctorItem.deleteMany({ where: { doctorId } }),
      db.settings.deleteMany({ where: { doctorId } }),
      db.prescription.deleteMany({ where: { session: { doctorId } } }),
      db.session.deleteMany({ where: { doctorId } }),
      db.chamber.deleteMany({ where: { doctorId } }),
      db.patient.deleteMany({ where: { doctorId } }),
      db.medicine.deleteMany({ where: { doctorId } }),
      db.auditLog.deleteMany({ where: { doctorId } }),
      db.code.deleteMany({ where: { key: { startsWith: `link:${doctorId}:` } } }),
      db.doctor.delete({ where: { id: doctorId } }),
    ]);
    for (const s of sessions) await rm(join(process.env.UPLOAD_DIR || './uploads', s.id), { recursive: true, force: true });
    await removeFiles(doctorId);
    console.log('account deleted');
    return { ok: true };
  }

  @Get('me') @UseGuards(AuthGuard)
  async me(@Me() c: Ctx) {
    return publicDoctor(await db.doctor.findUniqueOrThrow({ where: { id: c.doctorId } }));
  }

  @Patch('me') @UseGuards(AuthGuard)
  async update(@Me() c: Ctx, @Body() body: unknown) {
    // No defaults here: an omitted field must stay as it is.
    const shape = { ...Object.fromEntries(Object.keys(profile).map((k) => [k, z.string().max(300).optional()])), engine: z.enum(['local', 'gemini']).optional() };
    return publicDoctor(await db.doctor.update({ where: { id: c.doctorId }, data: parse(z.object(shape), body) }));
  }
}
