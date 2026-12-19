import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('coupons')
export class Coupon {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 64, unique: true })
  code!: string;

  @Column({
    name: 'percent_off',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
  })
  percentOff!: string | null;

  @Column({
    name: 'amount_off',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
  })
  amountOff!: string | null;

  @Column({ name: 'valid_until', type: 'timestamptz', nullable: true })
  validUntil!: Date | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;
}
