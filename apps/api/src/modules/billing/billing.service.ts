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
import { CreatePlanDto, UpdatePlanDto } from './dto/plan.dto';
import { CheckoutDto } from './dto/checkout.dto';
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
  ) {}

  async listPlans() {
    const plans = await this.plansRepo.find({
      where: { isActive: true },
      order: { priceMonthly: 'ASC' },
    });
    return plans.filter((plan) => Number(plan.priceMonthly) > 0);
  }

  adminListPlans() {
    return this.plansRepo.find({ order: { code: 'ASC' } });
  }

  async createPlan(dto: CreatePlanDto) {
    const existing = await this.plansRepo.findOne({
      where: { code: dto.code },
    });
    if (existing) throw new ConflictException('Plan code exists');
    if (dto.isActive !== false && Number(dto.priceMonthly) > 0) {
      const activePaid = (await this.plansRepo.find({ where: { isActive: true } })).filter(
        (plan) => Number(plan.priceMonthly) > 0,
      );
      if (activePaid.length > 0) {
        throw new ConflictException('Only one paid plan can be active');
      }
    }
    return this.plansRepo.save(
      this.plansRepo.create({
        code: dto.code,
        name: dto.name,
        priceMonthly: dto.priceMonthly,
        priceYearly: dto.priceYearly,
        currency: dto.currency ?? 'BDT',
        features: dto.features ?? [],
        limits: dto.limits ?? {},
        isActive: dto.isActive ?? true,
      }),
    );
  }

  async updatePlan(id: string, dto: UpdatePlanDto) {
    const plan = await this.plansRepo.findOne({ where: { id } });
    if (!plan) throw new NotFoundException('Plan not found');
    Object.assign(plan, {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.priceMonthly !== undefined
        ? { priceMonthly: dto.priceMonthly }
        : {}),
      ...(dto.priceYearly !== undefined
        ? { priceYearly: dto.priceYearly }
        : {}),
      ...(dto.currency !== undefined ? { currency: dto.currency } : {}),
      ...(dto.features !== undefined ? { features: dto.features } : {}),
      ...(dto.limits !== undefined ? { limits: dto.limits } : {}),
      ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
    });
    const saved = await this.plansRepo.save(plan);
    if (saved.isActive && Number(saved.priceMonthly) > 0) {
      const others = await this.plansRepo.find();
      for (const other of others) {
        if (other.id !== saved.id && other.isActive && Number(other.priceMonthly) > 0) {
          other.isActive = false;
          await this.plansRepo.save(other);
        }
      }
    }
    return saved;
  }

  async deletePlan(id: string) {
    const plan = await this.plansRepo.findOne({ where: { id } });
    if (!plan) throw new NotFoundException('Plan not found');
    plan.isActive = false;
    return this.plansRepo.save(plan);
  }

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
    if (subscription.currentPeriodEnd.getTime() < Date.now()) return false;
    return Number(subscription.plan.priceMonthly) > 0;
  }

  async checkout(user: AuthUser, dto: CheckoutDto) {
    const { tenantId } = await this.tenantContext.requireDoctorTenant(user);
    const plan = await this.plansRepo.findOne({
      where: { id: dto.planId, isActive: true },
    });
    if (!plan) throw new NotFoundException('Plan not found');
    if (plan.code === PlanCode.FREE || Number(plan.priceMonthly) <= 0) {
      throw new BadRequestException('Choose a paid plan to publish a website');
    }

    const amount =
      dto.interval === 'yearly'
        ? Number(plan.priceYearly)
        : Number(plan.priceMonthly);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Plan price is invalid');
    }

    const payment = await this.paymentsRepo.save(
      this.paymentsRepo.create({
        tenantId,
        amount: amount.toFixed(2),
        currency: 'BDT',
        provider: PaymentProvider.BKASH,
        status: PaymentStatus.PENDING,
        metadata: {
          planId: plan.id,
          planCode: plan.code,
          interval: dto.interval,
        },
      }),
    );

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
      amount,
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
      await this.activatePaidPlan(payment, executed.trxID);
      return successUrl;
    } catch {
      return failUrl;
    }
  }

  private async activatePaidPlan(payment: Payment, trxID: string) {
    const planId = String(payment.metadata?.planId || '');
    const interval = payment.metadata?.interval === 'yearly' ? 'yearly' : 'monthly';
    const plan = await this.plansRepo.findOne({ where: { id: planId } });
    if (!plan) throw new NotFoundException('Plan not found for payment');

    const now = new Date();
    let subscription = await this.subscriptionsRepo.findOne({
      where: { tenantId: payment.tenantId },
      order: { currentPeriodEnd: 'DESC' },
    });

    // Paying before the plan runs out extends it, so no paid days are lost.
    const stillActive =
      subscription?.status === SubscriptionStatus.ACTIVE &&
      subscription.currentPeriodEnd.getTime() > now.getTime();
    const periodEnd = new Date(stillActive ? subscription!.currentPeriodEnd : now);
    if (interval === 'yearly') periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    else periodEnd.setMonth(periodEnd.getMonth() + 1);

    if (!subscription) {
      subscription = this.subscriptionsRepo.create({
        tenantId: payment.tenantId,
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
    subscription = await this.subscriptionsRepo.save(subscription);

    payment.status = PaymentStatus.SUCCESS;
    payment.subscriptionId = subscription.id;
    payment.metadata = {
      ...(payment.metadata || {}),
      trxID,
    };
    await this.paymentsRepo.save(payment);
  }

  async assertCanPublish(user: AuthUser) {
    const { tenantId } = await this.tenantContext.requireDoctorTenant(user);
    const allowed = await this.tenantHasPaidPlan(tenantId);
    if (!allowed) {
      throw new ForbiddenException(
        'Purchase a plan with bKash before publishing this website',
      );
    }
  }
}
