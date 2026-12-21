import {
  Body,
  Controller,
  Delete,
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
import { CreatePlanDto, UpdatePlanDto } from './dto/plan.dto';
import { CheckoutDto } from './dto/checkout.dto';

@ApiTags('billing')
@Controller()
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get('plans')
  @ApiOperation({ summary: 'List active subscription plans' })
  listPlans() {
    return this.billingService.listPlans();
  }

  @Get('billing/subscription')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Current tenant subscription and publish eligibility' })
  current(@CurrentUser() user: AuthUser) {
    return this.billingService.getCurrentSubscription(user);
  }

  @Get('billing/payments')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Payment history for the current tenant' })
  payments(@CurrentUser() user: AuthUser) {
    return this.billingService.listPayments(user);
  }

  @Post('billing/checkout')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('DOCTOR_OWNER')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Start a bKash checkout for a paid plan' })
  checkout(@CurrentUser() user: AuthUser, @Body() dto: CheckoutDto) {
    return this.billingService.checkout(user, dto);
  }

  @Get('billing/bkash/callback')
  @ApiOperation({ summary: 'bKash callback: execute payment and activate plan' })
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

  @Get('admin/subscription-plans')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: list subscription plans' })
  adminList() {
    return this.billingService.adminListPlans();
  }

  @Post('admin/subscription-plans')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: create plan' })
  create(@Body() dto: CreatePlanDto) {
    return this.billingService.createPlan(dto);
  }

  @Patch('admin/subscription-plans/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: update plan' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePlanDto,
  ) {
    return this.billingService.updatePlan(id, dto);
  }

  @Delete('admin/subscription-plans/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: deactivate plan' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.billingService.deletePlan(id);
  }
}
