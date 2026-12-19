import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_SMS } from './queues.constants';

export interface SmsJobPayload {
  to: string;
  message: string;
  meta?: Record<string, unknown>;
}

@Processor(QUEUE_SMS)
export class SmsProcessor extends WorkerHost {
  private readonly logger = new Logger(SmsProcessor.name);

  async process(job: Job<SmsJobPayload>): Promise<void> {
    // Log only — do not fake external SMS provider success
    this.logger.log(
      `[sms] job=${job.id} to=${job.data.to} message=${job.data.message}`,
    );
  }
}
