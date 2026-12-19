import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ChambersService } from './chambers.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import {
  CreateChamberDto,
  ReplaceSchedulesDto,
  UpdateChamberDto,
} from './dto/chamber.dto';

@ApiTags('chambers')
@Controller('chambers')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ChambersController {
  constructor(private readonly chambersService: ChambersService) {}

  @Get()
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'List chambers' })
  list(@CurrentUser() user: AuthUser) {
    return this.chambersService.list(user);
  }

  @Post()
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Create chamber' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateChamberDto) {
    return this.chambersService.create(user, dto);
  }

  @Patch(':id')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Update chamber' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateChamberDto,
  ) {
    return this.chambersService.update(user, id, dto);
  }

  @Delete(':id')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Delete chamber' })
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.chambersService.remove(user, id);
  }

  @Put(':id/schedules')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Replace chamber schedules' })
  replaceSchedules(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReplaceSchedulesDto,
  ) {
    return this.chambersService.replaceSchedules(user, id, dto);
  }
}
