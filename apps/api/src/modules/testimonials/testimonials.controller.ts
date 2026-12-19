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
import { TestimonialsService } from './testimonials.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import {
  CreateTestimonialDto,
  UpdateTestimonialDto,
} from './dto/testimonial.dto';

@ApiTags('testimonials')
@Controller('testimonials')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class TestimonialsController {
  constructor(private readonly testimonialsService: TestimonialsService) {}

  @Get()
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'List testimonials' })
  list(@CurrentUser() user: AuthUser) {
    return this.testimonialsService.list(user);
  }

  @Post()
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Create testimonial' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateTestimonialDto) {
    return this.testimonialsService.create(user, dto);
  }

  @Patch(':id')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Update testimonial' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTestimonialDto,
  ) {
    return this.testimonialsService.update(user, id, dto);
  }

  @Delete(':id')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Delete testimonial' })
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.testimonialsService.remove(user, id);
  }
}
