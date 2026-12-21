import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BlogService } from './blog.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import {
  CreateCategoryDto,
  CreatePostDto,
  UpdateCategoryDto,
  UpdatePostDto,
} from './dto/blog.dto';

@ApiTags('blog')
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class BlogController {
  constructor(private readonly blogService: BlogService) {}

  @Get('websites/:websiteId/blog/categories')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'List blog categories' })
  listCategories(
    @CurrentUser() user: AuthUser,
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
  ) {
    return this.blogService.listCategories(user, websiteId);
  }

  @Post('websites/:websiteId/blog/categories')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Create blog category' })
  createCategory(
    @CurrentUser() user: AuthUser,
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
    @Body() dto: CreateCategoryDto,
  ) {
    return this.blogService.createCategory(user, websiteId, dto);
  }

  @Patch('websites/:websiteId/blog/categories/:categoryId')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Update blog category' })
  updateCategory(
    @CurrentUser() user: AuthUser,
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.blogService.updateCategory(user, websiteId, categoryId, dto);
  }

  @Delete('websites/:websiteId/blog/categories/:categoryId')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Delete blog category' })
  deleteCategory(
    @CurrentUser() user: AuthUser,
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
  ) {
    return this.blogService.deleteCategory(user, websiteId, categoryId);
  }

  @Get('websites/:websiteId/blog/posts')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'List blog posts' })
  listPosts(
    @CurrentUser() user: AuthUser,
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
  ) {
    return this.blogService.listPosts(user, websiteId);
  }

  @Post('websites/:websiteId/blog/posts')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Create blog post' })
  createPost(
    @CurrentUser() user: AuthUser,
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
    @Body() dto: CreatePostDto,
  ) {
    return this.blogService.createPost(user, websiteId, dto);
  }

  @Patch('websites/:websiteId/blog/posts/:postId')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Update blog post' })
  updatePost(
    @CurrentUser() user: AuthUser,
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
    @Param('postId', ParseUUIDPipe) postId: string,
    @Body() dto: UpdatePostDto,
  ) {
    return this.blogService.updatePost(user, websiteId, postId, dto);
  }

  @Post('websites/:websiteId/blog/posts/:postId/publish')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Publish blog post' })
  publishPost(
    @CurrentUser() user: AuthUser,
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
    @Param('postId', ParseUUIDPipe) postId: string,
  ) {
    return this.blogService.publishPost(user, websiteId, postId);
  }

  @Post('websites/:websiteId/blog/posts/:postId/unpublish')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Unpublish blog post (back to draft)' })
  unpublishPost(
    @CurrentUser() user: AuthUser,
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
    @Param('postId', ParseUUIDPipe) postId: string,
  ) {
    return this.blogService.unpublishPost(user, websiteId, postId);
  }

  @Delete('websites/:websiteId/blog/posts/:postId')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Delete blog post' })
  deletePost(
    @CurrentUser() user: AuthUser,
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
    @Param('postId', ParseUUIDPipe) postId: string,
  ) {
    return this.blogService.deletePost(user, websiteId, postId);
  }
}
