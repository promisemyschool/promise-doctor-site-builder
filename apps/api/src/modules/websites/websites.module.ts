import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Website } from './entities/website.entity';
import { WebsiteDomain } from './entities/website-domain.entity';
import { WebsitePage } from './entities/website-page.entity';
import { WebsiteSection } from './entities/website-section.entity';
import { WebsiteNavigation } from './entities/website-navigation.entity';
import { WebsiteRevision } from './entities/website-revision.entity';
import { WebsiteSettings } from './entities/website-settings.entity';
import { Template } from '../templates/entities/template.entity';
import { SslProvisioningController } from './ssl-provisioning.controller';
import { WebsitesService } from './websites.service';
import { WebsitesController } from './websites.controller';
import { QueuesModule } from '../queues/queues.module';
import { RedisModule } from '../../redis/redis.module';
import { BillingModule } from '../billing/billing.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Website,
      WebsiteDomain,
      WebsitePage,
      WebsiteSection,
      WebsiteNavigation,
      WebsiteRevision,
      WebsiteSettings,
      Template,
    ]),
    QueuesModule,
    RedisModule,
    BillingModule,
  ],
  controllers: [WebsitesController, SslProvisioningController],
  providers: [WebsitesService],
  exports: [WebsitesService, TypeOrmModule],
})
export class WebsitesModule {}
