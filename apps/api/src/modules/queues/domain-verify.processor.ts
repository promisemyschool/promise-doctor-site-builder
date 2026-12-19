import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_DOMAIN_VERIFY } from './queues.constants';

export interface DomainVerifyJobPayload {
  domainId: string;
  hostname: string;
  token: string;
}

@Processor(QUEUE_DOMAIN_VERIFY)
export class DomainVerifyProcessor extends WorkerHost {
  private readonly logger = new Logger(DomainVerifyProcessor.name);

  async process(job: Job<DomainVerifyJobPayload>): Promise<void> {
    this.logger.log(
      `[domain-verify] job=${job.id} domainId=${job.data.domainId} host=${job.data.hostname}`,
    );
  }
}
