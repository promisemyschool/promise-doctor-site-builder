import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Tenant } from '../../tenants/entities/tenant.entity';
import { Specialty } from '../../specialties/entities/specialty.entity';
import { DoctorVerification } from './doctor-verification.entity';
import { VerificationStatus } from './verification-status.enum';

export { VerificationStatus };

@Entity('doctors')
export class Doctor {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid', unique: true })
  userId!: string;

  @Column({ name: 'tenant_id', type: 'uuid', unique: true })
  tenantId!: string;

  @Column({ name: 'specialty_id', type: 'uuid' })
  specialtyId!: string;

  @Column({
    name: 'professional_title',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  professionalTitle!: string | null;

  @Column({ name: 'bmdc_number', type: 'varchar', length: 64, nullable: true })
  bmdcNumber!: string | null;

  @Column({ type: 'text', nullable: true })
  biography!: string | null;

  @Column({ name: 'years_experience', type: 'int', nullable: true })
  yearsExperience!: number | null;

  @Column({ name: 'photo_url', type: 'varchar', length: 512, nullable: true })
  photoUrl!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  subspecialty!: string | null;

  @Column({ type: 'jsonb', default: [] })
  qualifications!: unknown[];

  @Column({ type: 'jsonb', default: [] })
  languages!: unknown[];

  @Column({ name: 'hospital_affiliations', type: 'jsonb', default: [] })
  hospitalAffiliations!: unknown[];

  @Column({ type: 'jsonb', default: [] })
  memberships!: unknown[];

  @Column({ type: 'jsonb', default: [] })
  awards!: unknown[];

  @Column({ name: 'social_links', type: 'jsonb', default: {} })
  socialLinks!: Record<string, unknown>;

  @Column({ name: 'profile_completeness', type: 'int', default: 0 })
  profileCompleteness!: number;

  @Column({
    name: 'verification_status',
    type: 'enum',
    enum: VerificationStatus,
    default: VerificationStatus.PENDING,
  })
  verificationStatus!: VerificationStatus;

  @OneToOne(() => User, (user) => user.doctor, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @OneToOne(() => Tenant, (tenant) => tenant.doctor, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant!: Tenant;

  @ManyToOne(() => Specialty, (specialty) => specialty.doctors, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'specialty_id' })
  specialty!: Specialty;

  @OneToMany(() => DoctorVerification, (verification) => verification.doctor)
  verifications!: DoctorVerification[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}
