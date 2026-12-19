import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DoctorService } from './entities/doctor-service.entity';
import { DoctorServicesService } from './doctor-services.service';
import { DoctorServicesController } from './doctor-services.controller';

@Module({
  imports: [TypeOrmModule.forFeature([DoctorService])],
  controllers: [DoctorServicesController],
  providers: [DoctorServicesService],
  exports: [DoctorServicesService, TypeOrmModule],
})
export class DoctorServicesModule {}
