import { DeliverySettings } from '@docpress/shared';
import { lookup } from 'node:dns/promises';
import { BlockList, isIPv4 } from 'node:net';
import nodemailer from 'nodemailer';
import { seal, unseal } from './audio-store';
import { sha256 } from './codes';
import { env, fail, isProd } from './core';
import { bdMobile, mailLive } from './messaging';

/** Stored form of DeliverySettings: secrets are encrypted with a key derived from JWT_SECRET. */
export interface StoredDelivery {
  email: Omit<DeliverySettings['email'], 'hasPassword'> & { secret: string };
  whatsapp: Omit<DeliverySettings['whatsapp'], 'hasToken'> & { secret: string };
}
const secretKey = () => Buffer.from(sha256(`delivery:${env('JWT_SECRET')}`), 'hex');
export const hide = (s: string) => (s ? seal(Buffer.from(s), secretKey()).toString('base64') : '');
function reveal(s: string) {
  try {
    return s ? unseal(Buffer.from(s, 'base64'), secretKey()).toString() : '';
  } catch {
    throw fail(400, 'The saved password can no longer be read. Enter it again in Settings, Sending.');
  }
}

const privateNets = new BlockList();
for (const [net, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16], ['224.0.0.0', 3]] as const) privateNets.addSubnet(net, bits);

async function mailer(s: StoredDelivery['email']) {
  const timeouts = { connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 30_000 };
  if (s.mode === 'server') {
    if (!mailLive()) throw fail(400, 'This server has no mailbox. Enter your own mail settings in Settings, Sending.');
    const port = Number(process.env.SMTP_PORT || 587);
    return nodemailer.createTransport({ host: process.env.SMTP_HOST, port, secure: port === 465, auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined, ...timeouts });
  }
  if (s.mode !== 'smtp') throw fail(400, 'Set up email in Settings, Sending first');
  const address = await lookup(s.host, { family: 4 }).then((r) => r.address, () => '');
  if (!address) throw fail(400, `Mail server "${s.host}" was not found`);
  // Doctors choose the host, so it must not reach into the server's own network.
  if (isProd && (!isIPv4(address) || privateNets.check(address))) throw fail(400, 'This mail server address is not allowed');
  return nodemailer.createTransport({
    host: address, port: s.port, secure: s.port === 465, requireTLS: isProd, tls: { servername: s.host },
    auth: s.user ? { user: s.user, pass: reveal(s.secret) } : undefined, ...timeouts,
  });
}

function mailError(e: unknown) {
  if ((e as { getStatus?: unknown }).getStatus) return e as Error;
  const code = (e as { code?: string }).code ?? 'unknown';
  console.error('mail failed', code);
  if (code === 'EAUTH') return fail(502, 'The mail server refused the login. Check the user name and password. Gmail needs an app password.');
  if (code === 'EENVELOPE') return fail(502, 'The mail server refused this address.');
  return fail(502, 'Could not reach the mail server. Check the host and port.');
}

export async function checkEmail(s: StoredDelivery['email']) {
  try { await (await mailer(s)).verify(); } catch (e) { throw mailError(e); }
}

export async function sendEmail(s: StoredDelivery['email'], m: { to: string; doctor: { name: string; email: string | null }; patient: string; filename: string; pdf: Buffer }) {
  try {
    await (await mailer(s)).sendMail({
      from: { name: m.doctor.name, address: s.mode === 'server' ? process.env.SMTP_FROM!.replace(/^.*<|>.*$/g, '') : s.from || s.user },
      replyTo: s.mode === 'server' && m.doctor.email ? m.doctor.email : undefined,
      to: { name: '', address: m.to }, subject: `Your prescription from ${m.doctor.name}`,
      text: `Dear ${m.patient},\n\nYour prescription from ${m.doctor.name} is attached as a PDF.\n\nIf you did not expect this email, please delete it.`,
      attachments: [{ filename: m.filename, content: m.pdf, contentType: 'application/pdf' }],
    });
  } catch (e) { throw mailError(e); }
}

/** Digits with country code, as WhatsApp wants them. Local numbers are taken as Bangladeshi. */
export function whatsappNumber(input: string): string | null {
  const bd = bdMobile(input);
  if (bd) return `88${bd}`;
  return input.replace(/[\s()-]/g, '').match(/^\+([1-9]\d{7,14})$/)?.[1] ?? null;
}

async function graph(s: StoredDelivery['whatsapp'], path: string, body?: FormData | object) {
  const form = body instanceof FormData;
  const res = await fetch(`${process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v27.0'}/${s.phoneNumberId}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${reveal(s.secret)}`, ...(body && !form ? { 'content-type': 'application/json' } : {}) },
    body: body ? (form ? body : JSON.stringify(body)) : undefined,
    signal: AbortSignal.timeout(30_000),
  }).catch(() => null);
  const data: any = await res?.json().catch(() => null);
  if (!res?.ok) {
    console.error('whatsapp failed', data?.error?.code ?? res?.status ?? 'no response');
    throw fail(502, data?.error?.message ? `WhatsApp: ${String(data.error.message).slice(0, 200)}` : 'Could not reach WhatsApp. Please try again.');
  }
  return data;
}

export async function checkWhatsapp(s: StoredDelivery['whatsapp']) {
  if (s.mode !== 'cloud') throw fail(400, 'Only a WhatsApp Business connection needs checking');
  await graph(s, '?fields=display_phone_number');
}

export async function sendWhatsapp(s: StoredDelivery['whatsapp'], m: { to: string; doctor: string; patient: string; filename: string; pdf: Buffer }) {
  const form = new FormData();
  form.append('messaging_product', 'whatsapp');
  form.append('type', 'application/pdf');
  form.append('file', new Blob([new Uint8Array(m.pdf)], { type: 'application/pdf' }), m.filename);
  const { id } = await graph(s, '/media', form);
  const text = (t: string) => ({ type: 'text', text: t.replace(/\s+/g, ' ').trim() || '-' });
  // A template is the only message WhatsApp delivers to someone who has not written first.
  await graph(s, '/messages', {
    messaging_product: 'whatsapp', recipient_type: 'individual', to: m.to, type: 'template',
    template: {
      name: s.template, language: { code: s.language },
      components: [
        { type: 'header', parameters: [{ type: 'document', document: { id, filename: m.filename } }] },
        { type: 'body', parameters: [text(m.patient), text(m.doctor)] },
      ],
    },
  });
}
