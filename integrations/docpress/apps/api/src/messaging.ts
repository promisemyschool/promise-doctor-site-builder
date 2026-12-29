import nodemailer from 'nodemailer';
import { fail, isProd } from './core';

export const smsLive = () => process.env.SMS_PROVIDER === 'gateway' && !!process.env.TELNET_SMS_API_TOKEN && !!process.env.TELNET_SMS_CLI;
export const mailLive = () => !!process.env.SMTP_HOST && !!process.env.SMTP_FROM;
/** Outside production an unconfigured channel prints the code to the server log. */
export const smsAvailable = () => smsLive() || !isProd;
export const mailAvailable = () => mailLive() || !isProd;

/** Returns a Bangladesh mobile number as 01XXXXXXXXX, or null. */
export function bdMobile(input: string): string | null {
  const m = input.replace(/[\s-]/g, '').match(/^(?:\+?880|0)?(1[3-9]\d{8})$/);
  return m ? `0${m[1]}` : null;
}

export async function sendCodeSms(mobile: string, code: string) {
  const message = `DocPress code: ${code}. Valid for 10 minutes. Do not share it.`;
  if (!smsLive()) {
    if (isProd) throw fail(503, 'SMS sign-in is not available');
    console.log(`[SMS mock] ${mobile} code=${code}`);
    return;
  }
  // Telnet gateway, the same provider as MediReviewz.
  const res = await fetch(process.env.TELNET_SMS_SEND_URL || 'https://api.sms.telnet.com.bd/api/send-sms', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ msisdn: mobile, cli: process.env.TELNET_SMS_CLI, message, api_token: process.env.TELNET_SMS_API_TOKEN }),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  const body: any = await res?.json().catch(() => null);
  if (body?.status !== 'SUCCESS' || body?.status_code !== 200 || body?.smsinfo?.[0]?.sms_status !== 'SUCCESS') {
    console.error('sms failed', body?.status_code ?? res?.status ?? 'no response');
    throw fail(502, 'Could not send the SMS. Please try again.');
  }
}

export async function sendCodeMail(to: string, code: string) {
  if (!mailLive()) {
    if (isProd) throw fail(503, 'Email sign-in is not available');
    console.log(`[MAIL mock] ${to} code=${code}`);
    return;
  }
  const port = Number(process.env.SMTP_PORT || 587);
  try {
    await nodemailer.createTransport({
      host: process.env.SMTP_HOST, port, secure: port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      connectionTimeout: 10_000,
    }).sendMail({ from: process.env.SMTP_FROM, to, subject: 'Your DocPress code', text: `Your DocPress code is ${code}. It is valid for 10 minutes. Do not share it.` });
  } catch (e) {
    console.error('mail failed', (e as { code?: string }).code ?? 'unknown');
    throw fail(502, 'Could not send the email. Please try again.');
  }
}
