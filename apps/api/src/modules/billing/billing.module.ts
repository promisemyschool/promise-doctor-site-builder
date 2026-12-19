import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SubscriptionPlan } from './entities/subscription-plan.entity';
import { Subscription } from './entities/subscription.entity';
import { Payment } from './entities/payment.entity';
import { Invoice } from './entities/invoice.entity';
import { Coupon } from './entities/coupon.entity';
import { BillingService } from './billing.service';
import { BillingController } from './billing.controller';
import { BkashGateway } from './bkash.gateway';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SubscriptionPlan,
      Subscription,
      Payment,
      Invoice,
      Coupon,
    ]),
  ],
  controllers: [BillingController],
  providers: [BillingService, BkashGateway],
  exports: [BillingService, TypeOrmModule],
})
export class BillingModule {}
