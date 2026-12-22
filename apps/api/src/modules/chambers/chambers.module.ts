import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Chamber } from './entities/chamber.entity';
import { ChamberSchedule } from './entities/chamber-schedule.entity';
import { ChambersService } from './chambers.service';
import { ChambersController } from './chambers.controller';
import { Website } from '../websites/entities/website.entity';
import { WebsiteDomain } from '../websites/entities/website-domain.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Chamber,
      ChamberSchedule,
      Website,
      WebsiteDomain,
    ]),
  ],
  controllers: [ChambersController],
  providers: [ChambersService],
  exports: [ChambersService, TypeOrmModule],
})
export class ChambersModule {}
