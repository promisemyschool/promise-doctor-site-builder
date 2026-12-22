import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SubscriptionPlan } from './entities/subscription-plan.entity';
import { Subscription } from './entities/subscription.entity';
import { Payment } from './entities/payment.entity';
import { CheckoutDto } from './dto/order.dto';
import { MAINTENANCE_CODE } from './entities/service-offering.entity';
import { ServiceCatalogService } from './service-catalog.service';
import { OrderLine, priceOrder } from './pricing';
import {
  PaymentProvider,
  PaymentStatus,
  PlanCode,
  SubscriptionStatus,
} from './entities/billing.enums';
import { BkashGateway } from './bkash.gateway';
import { TenantContextService } from '../../common/services/tenant-context.service';
import type { AuthUser } from '../../common/decorators/current-user.decorator';

@Injectable()
export class BillingService {
  constructor(
    @InjectRepository(SubscriptionPlan)
    private readonly plansRepo: Repository<SubscriptionPlan>,
    @InjectRepository(Subscription)
    private readonly subscriptionsRepo: Repository<Subscription>,
    @InjectRepository(Payment)
    private readonly paymentsRepo: Repository<Payment>,
    private readonly tenantContext: TenantContextService,
    private readonly bkash: BkashGateway,
    private readonly config: ConfigService,
    private readonly catalog: ServiceCatalogService,
  ) {}

  async getCurrentSubscription(user: AuthUser) {
    const { tenantId } = await this.tenantContext.requireDoctorTenant(user);
    const subscription = await this.subscriptionsRepo.findOne({
      where: { tenantId },
      relations: { plan: true },
      order: { currentPeriodEnd: 'DESC' },
    });
    return {
      subscription,
      canPublish: await this.tenantHasPaidPlan(tenantId),
    };
  }

  /** Payment history for the doctor's clinic, newest first. */
  async listPayments(user: AuthUser) {
    const { tenantId } = await this.tenantContext.requireDoctorTenant(user);
    const payments = await this.paymentsRepo.find({
      where: { tenantId },
      order: { createdAt: 'DESC' },
      take: 100,
    });
    return payments.map((p) => ({
      id: p.id,
      amount: p.amount,
      currency: p.currency,
      provider: p.provider,
      status: p.status,
      reference: p.externalId,
      createdAt: p.createdAt,
      items: (p.metadata?.items as OrderLine[] | undefined) ?? [],
    }));
  }

  /** Paid and free orders, so the team knows what to deliver. */
  async adminListOrders() {
    const orders = await this.paymentsRepo
      .createQueryBuilder('payment')
      .leftJoinAndSelect('payment.tenant', 'tenant')
      .where('payment.status = :status', { status: PaymentStatus.SUCCESS })
      .andWhere("payment.metadata -> 'items' IS NOT NULL")
      .orderBy('payment.createdAt', 'DESC')
      .take(200)
      .getMany();
    return orders.map((p) => ({
      id: p.id,
      customer: p.tenant?.name ?? '',
      amount: p.amount,
      createdAt: p.createdAt,
      items: p.metadata!.items as OrderLine[],
    }));
  }

  async tenantHasPaidPlan(tenantId: string): Promise<boolean> {
    const subscription = await this.subscriptionsRepo.findOne({
      where: { tenantId, status: SubscriptionStatus.ACTIVE },
      relations: { plan: true },
      order: { currentPeriodEnd: 'DESC' },
    });
    if (!subscription?.plan) return false;
    if (subscription.plan.code === PlanCode.FREE) return false;
    return subscription.currentPeriodEnd.getTime() >= Date.now();
  }

  async checkout(user: AuthUser, dto: CheckoutDto) {
    const { tenantId } = await this.tenantContext.requireDoctorTenant(user);
    const services = await this.catalog.findByIds(
      dto.items.map((i) => i.serviceId),
    );
    const { lines, total } = priceOrder(services, dto.items);
    if (Math.round(total * 100) !== Math.round(dto.expectedTotal * 100)) {
      throw new ConflictException(
        'Prices have changed. Please review the new total before paying.',
      );
    }
    // Free maintenance could otherwise be claimed repeatedly to stack up months.
    const maintenance = lines.find((l) => l.code === MAINTENANCE_CODE);
    if (maintenance?.total === 0 && (await this.tenantHasPaidPlan(tenantId))) {
      throw new BadRequestException('Website maintenance is already active');
    }

    const payment = await this.paymentsRepo.save(
      this.paymentsRepo.create({
        tenantId,
        amount: total.toFixed(2),
        currency: 'BDT',
        provider: total > 0 ? PaymentProvider.BKASH : PaymentProvider.MANUAL,
        status: PaymentStatus.PENDING,
        metadata: { items: lines },
      }),
    );

    if (total === 0) {
      await this.fulfil(payment);
      return {
        paymentId: payment.id,
        paymentUrl: null,
        amount: payment.amount,
        currency: payment.currency,
      };
    }

    const configuredCallback =
      this.config.get<string>('bkash.callbackUrl') ||
      this.config.get<string>('BKASH_CALLBACK_URL');
    const apiUrl =
      this.config.get<string>('bkash.callbackBaseUrl') ||
      this.config.get<string>('BKASH_CALLBACK_BASE_URL') ||
      this.config.get<string>('api.url') ||
      this.config.get<string>('API_URL') ||
      'http://localhost:4000';
    const callbackURL =
      configuredCallback?.trim() ||
      `${apiUrl.replace(/\/$/, '')}/v1/billing/bkash/callback`;
    const created = await this.bkash.createPayment(
      total,
      payment.id,
      callbackURL,
    );

    payment.externalId = created.paymentID;
    payment.metadata = {
      ...(payment.metadata || {}),
      paymentID: created.paymentID,
    };
    await this.paymentsRepo.save(payment);

    return {
      paymentId: payment.id,
      paymentUrl: created.bkashURL,
      amount: payment.amount,
      currency: payment.currency,
    };
  }

  async executeBkashCallback(paymentID: string, status?: string) {
    const webUrl =
      this.config.get<string>('api.webUrl') ||
      this.config.get<string>('WEB_URL') ||
      'http://localhost:3000';
    const failUrl = `${webUrl.replace(/\/$/, '')}/dashboard/billing?status=failed`;
    const successUrl = `${webUrl.replace(/\/$/, '')}/dashboard/billing?status=success`;

    if (!paymentID) {
      return failUrl;
    }
    if (status && status !== 'success') {
      const pending = await this.paymentsRepo.findOne({
        where: { externalId: paymentID },
      });
      if (pending && pending.status === PaymentStatus.PENDING) {
        pending.status = PaymentStatus.FAILED;
        await this.paymentsRepo.save(pending);
      }
      return failUrl;
    }

    const payment = await this.paymentsRepo.findOne({
      where: { externalId: paymentID },
    });
    if (!payment) return failUrl;
    if (payment.status === PaymentStatus.SUCCESS) return successUrl;

    try {
      const executed = await this.bkash.executePayment(paymentID);
      await this.fulfil(payment, executed.trxID);
      return successUrl;
    } catch {
      return failUrl;
    }
  }

  /** Records a settled order and starts or extends the plan if it includes maintenance. */
  private async fulfil(payment: Payment, trxID?: string) {
    const lines = payment.metadata?.items as OrderLine[] | undefined;
    // Payments started before the service catalog carry a planId instead of items.
    const includesPlan = lines
      ? lines.some((l) => l.code === MAINTENANCE_CODE)
      : Boolean(payment.metadata?.planId);
    if (includesPlan) {
      const subscription = await this.extendPlan(
        payment.tenantId,
        payment.metadata?.interval === 'yearly',
      );
      payment.subscriptionId = subscription.id;
    }
    payment.status = PaymentStatus.SUCCESS;
    if (trxID) payment.metadata = { ...(payment.metadata || {}), trxID };
    await this.paymentsRepo.save(payment);
  }

  private async extendPlan(tenantId: string, yearly: boolean) {
    const plan = await this.plansRepo.findOne({
      where: { code: PlanCode.PROFESSIONAL },
    });
    if (!plan) throw new NotFoundException('Plan not found for payment');

    const now = new Date();
    let subscription = await this.subscriptionsRepo.findOne({
      where: { tenantId },
      order: { currentPeriodEnd: 'DESC' },
    });

    // Paying before the plan runs out extends it, so no paid days are lost.
    const stillActive =
      subscription?.status === SubscriptionStatus.ACTIVE &&
      subscription.currentPeriodEnd.getTime() > now.getTime();
    const periodEnd = new Date(
      stillActive ? subscription!.currentPeriodEnd : now,
    );
    if (yearly) periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    else periodEnd.setMonth(periodEnd.getMonth() + 1);

    if (!subscription) {
      subscription = this.subscriptionsRepo.create({
        tenantId,
        planId: plan.id,
        status: SubscriptionStatus.ACTIVE,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        cancelAt: null,
      });
    } else {
      subscription.planId = plan.id;
      if (!stillActive) subscription.currentPeriodStart = now;
      subscription.status = SubscriptionStatus.ACTIVE;
      subscription.currentPeriodEnd = periodEnd;
      subscription.cancelAt = null;
    }
    return this.subscriptionsRepo.save(subscription);
  }

  async assertCanPublish(user: AuthUser) {
    const { tenantId } = await this.tenantContext.requireDoctorTenant(user);
    const allowed = await this.tenantHasPaidPlan(tenantId);
    if (!allowed) {
      throw new ForbiddenException(
        'Get website maintenance before publishing this website',
      );
    }
  }
}
