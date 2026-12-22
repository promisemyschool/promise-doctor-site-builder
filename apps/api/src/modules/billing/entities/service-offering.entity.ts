import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum BillingType {
  ONE_TIME = 'ONE_TIME',
  MONTHLY = 'MONTHLY',
  /** Priced per unit (a minute, a session); see unitLabel. */
  PER_UNIT = 'PER_UNIT',
}

/** Buying this service is what gives a doctor the plan needed to publish. */
export const MAINTENANCE_CODE = 'WEBSITE_MAINTENANCE';

@Entity('service_offerings')
export class ServiceOffering {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 64, unique: true })
  code!: string;

  @Column({ type: 'varchar', length: 128 })
  name!: string;

  @Column({ type: 'varchar', length: 500, default: '' })
  description!: string;

  @Column({ name: 'billing_type', type: 'varchar', length: 16 })
  billingType!: BillingType;

  /** Null means the price is agreed by discussion and cannot be bought online. */
  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  price!: string | null;

  /** When set, this is charged instead of `price`, which is shown struck through. */
  @Column({
    name: 'offer_price',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
  })
  offerPrice!: string | null;

  @Column({ name: 'is_free', type: 'boolean', default: false })
  isFree!: boolean;

  @Column({ name: 'unit_label', type: 'varchar', length: 64, default: '' })
  unitLabel!: string;

  /** Extra wording next to the price, e.g. "+ travel expense". */
  @Column({ name: 'price_note', type: 'varchar', length: 128, default: '' })
  priceNote!: string;

  /** Only one service of a group can be in an order. */
  @Column({ name: 'exclusive_group', type: 'varchar', length: 64, default: '' })
  exclusiveGroup!: string;

  @Column({ type: 'jsonb', default: [] })
  features!: string[];

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
