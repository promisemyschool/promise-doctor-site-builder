import {
  Body,
  Controller,
  Get,
  Ip,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DoctorsService } from './doctors.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { AdminDoctorsQueryDto } from './dto/admin-doctors-query.dto';
import { UpdateVerificationDto } from './dto/update-verification.dto';
import { UpdateDoctorProfileDto } from './dto/update-profile.dto';

@ApiTags('doctors')
@Controller()
export class DoctorsController {
  constructor(private readonly doctorsService: DoctorsService) {}

  @Get('doctors/me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Current doctor profile' })
  me(@CurrentUser() user: AuthUser) {
    return this.doctorsService.findMe(user.id);
  }

  @Get('doctors/me/profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Full doctor profile' })
  getProfile(@CurrentUser() user: AuthUser) {
    return this.doctorsService.getProfile(user.id);
  }

  @Patch('doctors/me/profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('DOCTOR_OWNER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update doctor profile + completeness' })
  updateProfile(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateDoctorProfileDto,
  ) {
    return this.doctorsService.updateProfile(user.id, dto);
  }

  @Get('admin/doctors')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: list doctors with filters' })
  adminList(@Query() query: AdminDoctorsQueryDto) {
    return this.doctorsService.adminList(query);
  }

  @Get('admin/stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: platform stats' })
  adminStats() {
    return this.doctorsService.adminStats();
  }

  @Patch('admin/doctors/:id/verification')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: approve/reject doctor verification' })
  updateVerification(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVerificationDto,
    @CurrentUser() user: AuthUser,
    @Ip() ip: string,
  ) {
    return this.doctorsService.updateVerification(id, dto, user.id, ip);
  }
}
