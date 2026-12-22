import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type OtpChannel = 'sms' | 'email';
export type OtpPurpose = 'login' | 'register' | 'reset' | 'phone';

@Entity('otp_codes')
export class OtpCode {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 8 })
  channel!: OtpChannel;

  /** Canonical phone (+8801…) or lower-cased email. */
  @Column({ type: 'varchar', length: 255 })
  destination!: string;

  @Column({ type: 'varchar', length: 16 })
  purpose!: OtpPurpose;

  @Column({ name: 'code_hash', type: 'varchar', length: 128 })
  codeHash!: string;

  @Column({ type: 'int', default: 0 })
  attempts!: number;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt!: Date;

  @Column({ name: 'consumed_at', type: 'timestamptz', nullable: true })
  consumedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
