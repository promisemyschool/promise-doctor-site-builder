import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Doctor } from '../../doctors/entities/doctor.entity';
import { Tenant } from '../../tenants/entities/tenant.entity';
import { ChamberSchedule } from './chamber-schedule.entity';

@Entity('chambers')
export class Chamber {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'doctor_id', type: 'uuid' })
  doctorId!: string;

  @Column({ name: 'tenant_id', type: 'uuid' })
  tenantId!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ name: 'hospital_name', type: 'varchar', length: 255 })
  hospitalName!: string;

  @Column({ type: 'text' })
  address!: string;

  @Column({ type: 'varchar', length: 128 })
  city!: string;

  @Column({ name: 'maps_url', type: 'varchar', length: 512, nullable: true })
  mapsUrl!: string | null;

  @Column({ type: 'varchar', length: 50 })
  phone!: string;

  @Column({
    name: 'consultation_fee',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
  })
  consultationFee!: string | null;

  @Column({
    name: 'appointment_duration_minutes',
    type: 'int',
    default: 30,
  })
  appointmentDurationMinutes!: number;

  /** Holidays as YYYY-MM-DD: no bookings on these dates. */
  @Column({ name: 'closed_dates', type: 'jsonb', default: () => "'[]'" })
  closedDates!: string[];

  /** Most patients accepted per day; null means no limit. */
  @Column({ name: 'daily_limit', type: 'int', nullable: true })
  dailyLimit!: number | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

  @ManyToOne(() => Doctor, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'doctor_id' })
  doctor!: Doctor;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant!: Tenant;

  @OneToMany(() => ChamberSchedule, (schedule) => schedule.chamber)
  schedules!: ChamberSchedule[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
