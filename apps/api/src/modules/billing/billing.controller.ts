import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { BillingService } from './billing.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { CheckoutDto } from './dto/order.dto';
import {
  CreateServiceOfferingDto,
  UpdateServiceOfferingDto,
} from './dto/service-offering.dto';
import { ServiceCatalogService } from './service-catalog.service';

@ApiTags('billing')
@Controller()
export class BillingController {
  constructor(
    private readonly billingService: BillingService,
    private readonly catalog: ServiceCatalogService,
  ) {}

  @Get('service-offerings')
  @ApiOperation({ summary: 'List services that can be bought' })
  listServices() {
    return this.catalog.list(true);
  }

  @Get('billing/subscription')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Current tenant subscription and publish eligibility',
  })
  current(@CurrentUser() user: AuthUser) {
    return this.billingService.getCurrentSubscription(user);
  }

  @Get('billing/payments')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Payment history for the current tenant, with the services bought',
  })
  payments(@CurrentUser() user: AuthUser) {
    return this.billingService.listPayments(user);
  }

  @Post('billing/checkout')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('DOCTOR_OWNER')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Buy services: verifies the price, then starts bKash unless free',
  })
  checkout(@CurrentUser() user: AuthUser, @Body() dto: CheckoutDto) {
    return this.billingService.checkout(user, dto);
  }

  @Get('billing/bkash/callback')
  @ApiOperation({
    summary: 'bKash callback: execute payment and activate plan',
  })
  async bkashCallback(
    @Query('paymentID') paymentID: string,
    @Query('status') status: string,
    @Res() res: Response,
  ) {
    const redirectTo = await this.billingService.executeBkashCallback(
      paymentID,
      status,
    );
    return res.redirect(redirectTo);
  }

  @Get('admin/service-offerings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: all services' })
  adminList() {
    return this.catalog.list(false);
  }

  @Post('admin/service-offerings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: add a service' })
  create(@Body() dto: CreateServiceOfferingDto) {
    return this.catalog.create(dto);
  }

  @Patch('admin/service-offerings/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: price, free, hide' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateServiceOfferingDto,
  ) {
    return this.catalog.update(id, dto);
  }

  @Get('admin/service-orders')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: completed service orders' })
  orders() {
    return this.billingService.adminListOrders();
  }
}
