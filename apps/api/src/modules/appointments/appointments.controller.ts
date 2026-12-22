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
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppointmentsService } from './appointments.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import {
  CreateManualAppointmentDto,
  ListAppointmentsQueryDto,
  RescheduleAppointmentDto,
  StatusNoteDto,
} from './dto/appointment.dto';

@ApiTags('appointments')
@Controller('appointments')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Get()
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'List appointments' })
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: ListAppointmentsQueryDto,
  ) {
    return this.appointmentsService.listForDoctor(user, query);
  }

  @Get('patients')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'Patient list built from appointments' })
  patients(@CurrentUser() user: AuthUser) {
    return this.appointmentsService.patients(user);
  }

  @Post(':id/remind')
  @Throttle({ default: { limit: 30, ttl: 60 * 60 * 1000 } })
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'Send an SMS reminder' })
  remind(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.appointmentsService.remind(user, id);
  }

  @Get('summary')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'Counts for today and pending requests' })
  summary(@CurrentUser() user: AuthUser) {
    return this.appointmentsService.summary(user);
  }

  @Post()
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'Add a walk-in or phone booking' })
  createManual(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateManualAppointmentDto,
  ) {
    return this.appointmentsService.createManual(user, dto);
  }

  @Post(':id/complete')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'Mark an accepted appointment as completed' })
  complete(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: StatusNoteDto,
  ) {
    return this.appointmentsService.complete(user, id, dto.note);
  }

  @Post(':id/accept')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'Accept appointment' })
  accept(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: StatusNoteDto,
  ) {
    return this.appointmentsService.accept(user, id, dto.note);
  }

  @Post(':id/reject')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'Reject appointment' })
  reject(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: StatusNoteDto,
  ) {
    return this.appointmentsService.reject(user, id, dto.note);
  }

  @Post(':id/cancel')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'Cancel appointment' })
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: StatusNoteDto,
  ) {
    return this.appointmentsService.cancel(user, id, dto.note);
  }

  @Post(':id/reschedule')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'Reschedule appointment' })
  reschedule(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RescheduleAppointmentDto,
  ) {
    return this.appointmentsService.reschedule(user, id, dto);
  }
}
