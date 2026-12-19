import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Chamber } from './entities/chamber.entity';
import { ChamberSchedule } from './entities/chamber-schedule.entity';
import { ChambersService } from './chambers.service';
import { ChambersController } from './chambers.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Chamber, ChamberSchedule])],
  controllers: [ChambersController],
  providers: [ChambersService],
  exports: [ChambersService, TypeOrmModule],
})
export class ChambersModule {}
