import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppointmentsService } from './appointments.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import {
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
  list(@CurrentUser() user: AuthUser) {
    return this.appointmentsService.listForDoctor(user);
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
