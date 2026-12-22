import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AnalyticsService } from './analytics.service';
import { UpdateAnalyticsConfigDto, ViewDto } from './dto/analytics.dto';

@ApiTags('analytics')
@Controller()
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('websites/:id/analytics/config')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  getConfig(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.analyticsService.getConfig(user, id);
  }

  @Patch('websites/:id/analytics/config')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Roles('DOCTOR_OWNER')
  updateConfig(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAnalyticsConfigDto,
  ) {
    return this.analyticsService.updateConfig(user, id, dto);
  }

  @Get('websites/:id/analytics/report')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  report(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query('days') days?: string,
  ) {
    return this.analyticsService.report(user, id, days ? Number(days) : 28);
  }

  @Post('public/sites/:websiteId/view')
  recordView(
    @Param('websiteId', ParseUUIDPipe) websiteId: string,
    @Body() body: ViewDto,
  ) {
    return this.analyticsService.recordView(websiteId, body);
  }
}
