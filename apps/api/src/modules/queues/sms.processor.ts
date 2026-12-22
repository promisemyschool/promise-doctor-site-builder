import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Job } from 'bullmq';
import { QUEUE_SMS } from './queues.constants';

export interface SmsJobPayload {
  to: string;
  message: string;
  meta?: Record<string, unknown>;
}

/** Normalise Bangladeshi numbers to 8801XXXXXXXXX. */
export function normalizeBdPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  let n = digits;
  if (n.startsWith('00')) n = n.slice(2);
  if (n.startsWith('01')) n = `88${n}`;
  if (n.startsWith('1') && n.length === 10) n = `880${n}`;
  return /^8801[3-9]\d{8}$/.test(n) ? n : null;
}

interface TelnetSendResponse {
  status?: string;
  status_code?: number;
  error_message?: string | boolean;
  smsinfo?: {
    sms_status?: string;
    status_message?: string;
    sms_id?: string | number;
  }[];
}

/**
 * Telnet SMS (api.sms.telnet.com.bd): POST JSON
 * { msisdn: 01XXXXXXXXX, cli, message, api_token }.
 */
@Processor(QUEUE_SMS)
export class SmsProcessor extends WorkerHost {
  private readonly logger = new Logger(SmsProcessor.name);

  constructor(private readonly config: ConfigService) {
    super();
  }

  async process(job: Job<SmsJobPayload>): Promise<void> {
    const url = this.config.get<string>('sms.sendUrl');
    const apiToken = this.config.get<string>('sms.apiToken');
    const cli = this.config.get<string>('sms.cli');
    const number = normalizeBdPhone(job.data.to);

    if (!number) {
      this.logger.warn(`[sms] invalid number, skipped job=${job.id}`);
      return;
    }
    const msisdn = number.slice(2); // Telnet expects 01XXXXXXXXX
    const masked = `${msisdn.slice(0, 5)}****${msisdn.slice(-2)}`;
    if (!url || !apiToken || !cli) {
      this.logger.warn(
        `[sms] Telnet not configured, not sent job=${job.id} to=${masked}`,
      );
      return;
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        msisdn,
        cli,
        message: job.data.message,
        api_token: apiToken,
      }),
      signal: AbortSignal.timeout(15000),
    });
    const text = await res.text();
    let body: TelnetSendResponse = {};
    try {
      body = JSON.parse(text) as TelnetSendResponse;
    } catch {
      throw new Error(`Telnet HTTP ${res.status}: ${text.slice(0, 200)}`);
    }
    const info = body.smsinfo?.[0];
    if (
      body.status !== 'SUCCESS' ||
      body.status_code !== 200 ||
      info?.sms_status !== 'SUCCESS'
    ) {
      const detail =
        (typeof body.error_message === 'string' && body.error_message) ||
        info?.status_message ||
        body.status ||
        `HTTP ${res.status}`;
      throw new Error(`Telnet SMS failed: ${detail}`);
    }
    this.logger.log(
      `[sms] sent job=${job.id} to=${masked} sms_id=${info.sms_id ?? '-'}`,
    );
  }
}
