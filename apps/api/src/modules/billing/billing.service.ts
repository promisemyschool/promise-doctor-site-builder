import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SubscriptionPlan } from './entities/subscription-plan.entity';
import { CreatePlanDto, UpdatePlanDto } from './dto/plan.dto';

@Injectable()
export class BillingService {
  constructor(
    @InjectRepository(SubscriptionPlan)
    private readonly plansRepo: Repository<SubscriptionPlan>,
  ) {}

  listPlans() {
    return this.plansRepo.find({
      where: { isActive: true },
      order: { priceMonthly: 'ASC' },
    });
  }

  adminListPlans() {
    return this.plansRepo.find({ order: { code: 'ASC' } });
  }

  async createPlan(dto: CreatePlanDto) {
    const existing = await this.plansRepo.findOne({
      where: { code: dto.code },
    });
    if (existing) throw new ConflictException('Plan code exists');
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
    return this.plansRepo.save(plan);
  }

  async deletePlan(id: string) {
    const plan = await this.plansRepo.findOne({ where: { id } });
    if (!plan) throw new NotFoundException('Plan not found');
    plan.isActive = false;
    return this.plansRepo.save(plan);
  }
}
