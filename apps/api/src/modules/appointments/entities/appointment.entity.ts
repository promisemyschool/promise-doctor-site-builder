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
import { Tenant } from '../../tenants/entities/tenant.entity';
import { Website } from '../../websites/entities/website.entity';
import { Doctor } from '../../doctors/entities/doctor.entity';
import { Chamber } from '../../chambers/entities/chamber.entity';
import { AppointmentStatus } from './appointment-status.enum';
import { AppointmentStatusHistory } from './appointment-status-history.entity';

@Entity('appointments')
export class Appointment {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'tenant_id', type: 'uuid' })
  tenantId!: string;

  @Column({ name: 'website_id', type: 'uuid', nullable: true })
  websiteId!: string | null;

  @Column({ name: 'doctor_id', type: 'uuid' })
  doctorId!: string;

  @Column({ name: 'chamber_id', type: 'uuid' })
  chamberId!: string;

  @Column({ name: 'patient_name', type: 'varchar', length: 255 })
  patientName!: string;

  @Column({ name: 'patient_phone', type: 'varchar', length: 50 })
  patientPhone!: string;

  @Column({
    name: 'patient_email',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  patientEmail!: string | null;

  @Column({ name: 'scheduled_date', type: 'date' })
  scheduledDate!: string;

  @Column({ name: 'start_time', type: 'time' })
  startTime!: string;

  @Column({ name: 'end_time', type: 'time' })
  endTime!: string;

  @Column({
    type: 'enum',
    enum: AppointmentStatus,
    default: AppointmentStatus.REQUESTED,
  })
  status!: AppointmentStatus;

  @Column({ name: 'visit_kind', type: 'text', nullable: true })
  visitKind!: 'NEW' | 'FOLLOW_UP' | null;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant!: Tenant;

  @ManyToOne(() => Website, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'website_id' })
  website!: Website | null;

  @ManyToOne(() => Doctor, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'doctor_id' })
  doctor!: Doctor;

  @ManyToOne(() => Chamber, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'chamber_id' })
  chamber!: Chamber;

  @OneToMany(() => AppointmentStatusHistory, (h) => h.appointment)
  statusHistory!: AppointmentStatusHistory[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
