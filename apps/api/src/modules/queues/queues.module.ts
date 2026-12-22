import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import {
  QUEUE_DOMAIN_VERIFY,
  QUEUE_EMAIL,
  QUEUE_SMS,
} from './queues.constants';
import { EmailProcessor } from './email.processor';
import { SmsProcessor } from './sms.processor';
import { DomainVerifyProcessor } from './domain-verify.processor';
import { NotificationsService } from './notifications.service';

@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = config.get<string>('redis.url');
        if (url) {
          return { connection: { url } };
        }
        return {
          connection: {
            host: config.get<string>('redis.host') || 'localhost',
            port: config.get<number>('redis.port') || 6379,
          },
        };
      },
    }),
    BullModule.registerQueue(
      { name: QUEUE_EMAIL },
      { name: QUEUE_SMS },
      { name: QUEUE_DOMAIN_VERIFY },
    ),
  ],
  providers: [
    EmailProcessor,
    SmsProcessor,
    DomainVerifyProcessor,
    NotificationsService,
  ],
  exports: [BullModule, NotificationsService],
})
export class QueuesModule {}
