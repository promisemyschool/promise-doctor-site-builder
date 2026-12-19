import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlogCategory } from './entities/blog-category.entity';
import { BlogPost } from './entities/blog-post.entity';
import { Website } from '../websites/entities/website.entity';
import { BlogService } from './blog.service';
import { BlogController } from './blog.controller';

@Module({
  imports: [TypeOrmModule.forFeature([BlogCategory, BlogPost, Website])],
  controllers: [BlogController],
  providers: [BlogService],
  exports: [BlogService, TypeOrmModule],
})
export class BlogModule {}
