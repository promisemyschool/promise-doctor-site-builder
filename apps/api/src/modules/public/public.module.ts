import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Website } from '../websites/entities/website.entity';
import { WebsiteDomain } from '../websites/entities/website-domain.entity';
import { WebsitePage } from '../websites/entities/website-page.entity';
import { WebsiteSection } from '../websites/entities/website-section.entity';
import { WebsiteNavigation } from '../websites/entities/website-navigation.entity';
import { WebsiteSettings } from '../websites/entities/website-settings.entity';
import { Doctor } from '../doctors/entities/doctor.entity';
import { DoctorService } from '../doctor-services/entities/doctor-service.entity';
import { Chamber } from '../chambers/entities/chamber.entity';
import { Testimonial } from '../testimonials/entities/testimonial.entity';
import { BlogPost } from '../blog/entities/blog-post.entity';
import { Inquiry } from '../inquiries/entities/inquiry.entity';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { PublicService } from './public.service';
import { PublicController } from './public.controller';
import { AppointmentsModule } from '../appointments/appointments.module';
import { BlogModule } from '../blog/blog.module';
import { RedisModule } from '../../redis/redis.module';
import { AnalyticsModule } from '../analytics/analytics.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Website,
      WebsiteDomain,
      WebsitePage,
      WebsiteSection,
      WebsiteNavigation,
      WebsiteSettings,
      Doctor,
      DoctorService,
      Chamber,
      Testimonial,
      BlogPost,
      Inquiry,
      AuditLog,
    ]),
    AppointmentsModule,
    BlogModule,
    RedisModule,
    AnalyticsModule,
  ],
  controllers: [PublicController],
  providers: [PublicService],
})
export class PublicModule {}
