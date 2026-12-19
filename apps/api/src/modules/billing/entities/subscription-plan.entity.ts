import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { PlanCode } from './billing.enums';

@Entity('subscription_plans')
export class SubscriptionPlan {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 64, unique: true })
  code!: PlanCode;

  @Column({ type: 'varchar', length: 128 })
  name!: string;

  @Column({
    name: 'price_monthly',
    type: 'decimal',
    precision: 12,
    scale: 2,
  })
  priceMonthly!: string;

  @Column({
    name: 'price_yearly',
    type: 'decimal',
    precision: 12,
    scale: 2,
  })
  priceYearly!: string;

  @Column({ type: 'varchar', length: 8, default: 'BDT' })
  currency!: string;

  @Column({ type: 'jsonb', default: [] })
  features!: string[];

  @Column({ type: 'jsonb', default: {} })
  limits!: Record<string, unknown>;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;
}
