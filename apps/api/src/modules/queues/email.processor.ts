import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_EMAIL } from './queues.constants';

export interface EmailJobPayload {
  to: string;
  subject: string;
  body: string;
  meta?: Record<string, unknown>;
}

@Processor(QUEUE_EMAIL)
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);

  async process(job: Job<EmailJobPayload>): Promise<void> {
    this.logger.log(
      `[email] job=${job.id} to=${job.data.to} subject=${job.data.subject}`,
    );
    this.logger.debug(`[email] body=${job.data.body}`);
  }
}
