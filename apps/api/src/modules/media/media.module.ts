import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MediaAsset } from './entities/media-asset.entity';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { WebsitesModule } from '../websites/websites.module';

@Module({
  imports: [TypeOrmModule.forFeature([MediaAsset]), WebsitesModule],
  controllers: [MediaController],
  providers: [MediaService],
})
export class MediaModule {}
