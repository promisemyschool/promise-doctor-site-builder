import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Appointment } from './entities/appointment.entity';
import { AppointmentStatusHistory } from './entities/appointment-status-history.entity';
import { Chamber } from '../chambers/entities/chamber.entity';
import { ChamberSchedule } from '../chambers/entities/chamber-schedule.entity';
import { Website } from '../websites/entities/website.entity';
import { AppointmentsService } from './appointments.service';
import { AppointmentsController } from './appointments.controller';
import { QueuesModule } from '../queues/queues.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Appointment,
      AppointmentStatusHistory,
      Chamber,
      ChamberSchedule,
      Website,
    ]),
    QueuesModule,
  ],
  controllers: [AppointmentsController],
  providers: [AppointmentsService],
  exports: [AppointmentsService, TypeOrmModule],
})
export class AppointmentsModule {}
