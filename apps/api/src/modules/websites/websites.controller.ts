import { Throttle } from '@nestjs/throttler';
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
import { WebsitesService } from './websites.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import {
  ApplyTemplateDto,
  CreateDomainDto,
  CreatePageDto,
  CreateWebsiteDto,
  SetPrimaryDomainDto,
  SaveDraftDto,
  UpdatePageDto,
  UpdateSectionsDto,
  UpdateSettingsDto,
  UpdateThemeDto,
  UpdateWebsiteDto,
} from './dto/website.dto';

@ApiTags('websites')
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class WebsitesController {
  constructor(private readonly websitesService: WebsitesService) {}

  @Patch('websites/:id/draft')
  @Roles('DOCTOR_OWNER')
  saveDraft(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SaveDraftDto,
  ) {
    return this.websitesService.saveDraft(user, id, dto);
  }

  @Get('websites')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'List tenant websites' })
  list(@CurrentUser() user: AuthUser) {
    return this.websitesService.list(user);
  }

  @Post('websites')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Create website' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateWebsiteDto) {
    return this.websitesService.create(user, dto);
  }

  @Get('websites/:id')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'Get website' })
  getOne(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.websitesService.getOne(user, id);
  }

  @Patch('websites/:id')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Update website' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateWebsiteDto,
  ) {
    return this.websitesService.update(user, id, dto);
  }

  @Post('websites/:id/template')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Apply template to website' })
  applyTemplate(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApplyTemplateDto,
  ) {
    return this.websitesService.applyTemplate(user, id, dto);
  }

  @Get('websites/:id/theme')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'Get website theme' })
  getTheme(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.websitesService.getTheme(user, id);
  }

  @Patch('websites/:id/theme')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Update website theme' })
  updateTheme(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateThemeDto,
  ) {
    return this.websitesService.updateTheme(user, id, dto);
  }

  @Get('websites/:id/settings')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'Get website settings' })
  getSettings(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.websitesService.getSettings(user, id);
  }

  @Patch('websites/:id/settings')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Update website settings' })
  updateSettings(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSettingsDto,
  ) {
    return this.websitesService.updateSettings(user, id, dto);
  }

  @Get('websites/:id/pages')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'List pages' })
  listPages(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.websitesService.listPages(user, id);
  }

  @Post('websites/:id/pages')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Create page' })
  createPage(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreatePageDto,
  ) {
    return this.websitesService.createPage(user, id, dto);
  }

  @Patch('websites/:id/pages/:pageId')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Update page' })
  updatePage(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('pageId', ParseUUIDPipe) pageId: string,
    @Body() dto: UpdatePageDto,
  ) {
    return this.websitesService.updatePage(user, id, pageId, dto);
  }

  @Delete('websites/:id/pages/:pageId')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Delete page' })
  deletePage(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('pageId', ParseUUIDPipe) pageId: string,
  ) {
    return this.websitesService.deletePage(user, id, pageId);
  }

  @Get('websites/:id/sections')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'List sections' })
  getSections(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.websitesService.getSections(user, id);
  }

  @Patch('websites/:id/sections')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Update sections (reorder/enable/data)' })
  updateSections(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSectionsDto,
  ) {
    return this.websitesService.updateSections(user, id, dto);
  }

  @Post('websites/:id/publish')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Publish website' })
  publish(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.websitesService.publish(user, id);
  }

  @Post('websites/:id/unpublish')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Unpublish website' })
  unpublish(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.websitesService.unpublish(user, id);
  }

  @Get('websites/:id/revisions')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'List revisions' })
  listRevisions(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.websitesService.listRevisions(user, id);
  }

  @Post('websites/:id/revisions/:revId/restore')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Restore revision to draft' })
  restoreRevision(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('revId', ParseUUIDPipe) revId: string,
  ) {
    return this.websitesService.restoreRevision(user, id, revId);
  }

  @Get('websites/:id/domains')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiOperation({ summary: 'List domains' })
  listDomains(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.websitesService.listDomains(user, id);
  }

  @Post('websites/:id/domains')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Add domain' })
  addDomain(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateDomainDto,
  ) {
    return this.websitesService.addDomain(user, id, dto);
  }

  @Post('websites/:id/domains/:domainId/verify')
  @Roles('DOCTOR_OWNER')
  @Throttle({ default: { limit: 20, ttl: 60 * 60 * 1000 } })
  @ApiOperation({ summary: 'Verify domain ownership via DNS TXT record' })
  verifyDomain(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('domainId', ParseUUIDPipe) domainId: string,
  ) {
    return this.websitesService.verifyDomain(user, id, domainId);
  }

  @Post('websites/:id/domains/primary')
  @Roles('DOCTOR_OWNER')
  @ApiOperation({ summary: 'Set primary domain' })
  setPrimary(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetPrimaryDomainDto,
  ) {
    return this.websitesService.setPrimaryDomain(user, id, dto.domainId);
  }

  @Get('admin/websites')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Admin: list websites' })
  adminList() {
    return this.websitesService.adminListWebsites();
  }

  @Get('admin/domains')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Admin: list domains' })
  adminDomains() {
    return this.websitesService.adminListDomains();
  }
}
