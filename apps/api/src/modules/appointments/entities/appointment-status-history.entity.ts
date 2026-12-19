import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Appointment } from './appointment.entity';
import { AppointmentStatus } from './appointment-status.enum';
import { User } from '../../users/entities/user.entity';

@Entity('appointment_status_history')
export class AppointmentStatusHistory {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'appointment_id', type: 'uuid' })
  appointmentId!: string;

  @Column({
    name: 'from_status',
    type: 'enum',
    enum: AppointmentStatus,
    nullable: true,
  })
  fromStatus!: AppointmentStatus | null;

  @Column({
    name: 'to_status',
    type: 'enum',
    enum: AppointmentStatus,
  })
  toStatus!: AppointmentStatus;

  @Column({ name: 'changed_by_user_id', type: 'uuid', nullable: true })
  changedByUserId!: string | null;

  @Column({ type: 'text', nullable: true })
  note!: string | null;

  @ManyToOne(() => Appointment, (a) => a.statusHistory, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'appointment_id' })
  appointment!: Appointment;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'changed_by_user_id' })
  changedByUser!: User | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
