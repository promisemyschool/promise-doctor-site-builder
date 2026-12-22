import { Throttle } from '@nestjs/throttler';
import { CaptchaGuard } from '../../common/guards/captcha.guard';
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PublicService } from './public.service';
import { AppointmentsService } from '../appointments/appointments.service';
import { BlogService } from '../blog/blog.service';
import { CreatePublicAppointmentDto } from '../appointments/dto/appointment.dto';
import { ContactDto } from './dto/public.dto';

@ApiTags('public')
@Controller('public')
export class PublicController {
  constructor(
    private readonly publicService: PublicService,
    private readonly appointmentsService: AppointmentsService,
    private readonly blogService: BlogService,
  ) {}

  @Get('sites/resolve')
  @ApiOperation({ summary: 'Resolve published site by host' })
  resolve(@Query('host') host: string) {
    return this.publicService.resolveByHost(host);
  }

  @Get('sites/:websiteId/pages')
  @ApiOperation({ summary: 'Get home page' })
  getHome(@Param('websiteId', ParseUUIDPipe) websiteId: string) {
    return this.publicService.getPage(websiteId);
  }

  @Get('sites/:websiteId/pages/:slug')
  @ApiOperation({ summary: 'Get page by slug' })
  getPage(
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
    @Param('slug') slug: string,
  ) {
    return this.publicService.getPage(websiteId, slug);
  }

  @Get('sites/:websiteId/blog')
  @ApiOperation({ summary: 'Public blog list' })
  blogList(@Param('websiteId', ParseUUIDPipe) websiteId: string) {
    return this.blogService.publicListPosts(websiteId);
  }

  @Get('sites/:websiteId/blog/:slug')
  @ApiOperation({ summary: 'Public blog post' })
  blogPost(
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
    @Param('slug') slug: string,
  ) {
    return this.blogService.publicGetPost(websiteId, slug);
  }

  @Get('sites/:websiteId/slots')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiOperation({ summary: 'Available appointment slots' })
  slots(
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
    @Query('chamberId', ParseUUIDPipe) chamberId: string,
    @Query('date') date: string,
  ) {
    return this.appointmentsService.getAvailableSlots(
      websiteId,
      chamberId,
      date,
    );
  }

  @Post('sites/:websiteId/appointments')
  @Throttle({ default: { limit: 5, ttl: 60 * 60 * 1000 } })
  @UseGuards(CaptchaGuard)
  @ApiOperation({ summary: 'Book appointment (public)' })
  book(
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
    @Body() dto: CreatePublicAppointmentDto,
  ) {
    return this.appointmentsService.createPublic(websiteId, dto);
  }

  @Post('sites/:websiteId/contact')
  @Throttle({ default: { limit: 5, ttl: 60 * 60 * 1000 } })
  @UseGuards(CaptchaGuard)
  @ApiOperation({ summary: 'Contact form' })
  contact(
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
    @Body() dto: ContactDto,
  ) {
    return this.publicService.contact(websiteId, dto);
  }
}
