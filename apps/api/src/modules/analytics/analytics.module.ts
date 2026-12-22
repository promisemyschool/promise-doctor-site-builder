import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Website } from '../websites/entities/website.entity';
import { WebsitesModule } from '../websites/websites.module';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { WebsiteAnalyticsCredential } from './entities/website-analytics-credential.entity';
import { WebsiteAnalyticsDaily } from './entities/website-analytics-daily.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      WebsiteAnalyticsCredential,
      WebsiteAnalyticsDaily,
      Website,
    ]),
    WebsitesModule,
  ],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
