import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Doctor } from './entities/doctor.entity';
import { DoctorVerification } from './entities/doctor-verification.entity';
import { Tenant } from '../tenants/entities/tenant.entity';
import { Website } from '../websites/entities/website.entity';
import { WebsiteDomain } from '../websites/entities/website-domain.entity';
import { Appointment } from '../appointments/entities/appointment.entity';
import { Subscription } from '../billing/entities/subscription.entity';
import { DoctorsService } from './doctors.service';
import { DoctorsController } from './doctors.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Doctor,
      DoctorVerification,
      Tenant,
      Website,
      WebsiteDomain,
      Appointment,
      Subscription,
    ]),
  ],
  controllers: [DoctorsController],
  providers: [DoctorsService],
  exports: [DoctorsService, TypeOrmModule],
})
export class DoctorsModule {}
