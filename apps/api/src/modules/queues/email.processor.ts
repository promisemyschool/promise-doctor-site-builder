import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Job } from 'bullmq';
import nodemailer, { Transporter } from 'nodemailer';
import { QUEUE_EMAIL } from './queues.constants';

export interface EmailJobPayload {
  to: string;
  subject: string;
  body: string;
  html?: string;
  meta?: Record<string, unknown>;
}

@Processor(QUEUE_EMAIL)
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);
  private transporter: Transporter | null = null;

  constructor(private readonly config: ConfigService) {
    super();
    const host = this.config.get<string>('mail.smtpHost');
    if (host) {
      const user = this.config.get<string>('mail.smtpUser');
      this.transporter = nodemailer.createTransport({
        host,
        port: this.config.get<number>('mail.smtpPort'),
        secure: this.config.get<boolean>('mail.smtpSecure'),
        auth: user
          ? { user, pass: this.config.get<string>('mail.smtpPassword') }
          : undefined,
      });
    }
  }

  async process(job: Job<EmailJobPayload>): Promise<void> {
    if (!this.transporter) {
      // No SMTP configured: log only, never pretend it was delivered.
      this.logger.warn(
        `[email] SMTP not configured, not sent job=${job.id} to=${job.data.to} subject=${job.data.subject}`,
      );
      return;
    }
    // Throwing lets BullMQ retry with backoff.
    const info = await this.transporter.sendMail({
      from: this.config.get<string>('mail.from'),
      to: job.data.to,
      subject: job.data.subject,
      text: job.data.body,
      html: job.data.html,
    });
    this.logger.log(`[email] sent job=${job.id} messageId=${info.messageId}`);
  }
}
