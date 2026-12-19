import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TemplatesService } from './templates.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  AssignSpecialtiesDto,
  CreateTemplateDto,
  UpdateTemplateDto,
} from './dto/create-template.dto';

@ApiTags('templates')
@Controller()
export class TemplatesController {
  constructor(private readonly templatesService: TemplatesService) {}

  @Get('templates')
  @ApiOperation({ summary: 'List published templates' })
  listPublished() {
    return this.templatesService.listPublished();
  }

  @Get('templates/:id')
  @ApiOperation({ summary: 'Get template by id' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.templatesService.findOne(id);
  }

  @Get('admin/templates')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: list all templates' })
  adminList() {
    return this.templatesService.adminList();
  }

  @Post('admin/templates')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: create template' })
  create(@Body() dto: CreateTemplateDto) {
    return this.templatesService.create(dto);
  }

  @Patch('admin/templates/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: update template' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTemplateDto,
  ) {
    return this.templatesService.update(id, dto);
  }

  @Post('admin/templates/:id/publish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: publish template' })
  publish(@Param('id', ParseUUIDPipe) id: string) {
    return this.templatesService.publish(id);
  }

  @Post('admin/templates/:id/archive')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: archive template' })
  archive(@Param('id', ParseUUIDPipe) id: string) {
    return this.templatesService.archive(id);
  }

  @Post('admin/templates/:id/feature')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: feature template' })
  feature(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { featured?: boolean },
  ) {
    return this.templatesService.feature(id, body.featured !== false);
  }

  @Post('admin/templates/:id/specialties')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: assign specialties to template' })
  assignSpecialties(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignSpecialtiesDto,
  ) {
    return this.templatesService.assignSpecialties(id, dto);
  }
}
