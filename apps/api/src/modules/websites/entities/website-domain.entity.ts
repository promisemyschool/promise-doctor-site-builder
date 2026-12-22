import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Website } from './website.entity';
import { DomainStatus, DomainType, SslStatus } from './website-status.enum';

@Entity('website_domains')
export class WebsiteDomain {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'website_id', type: 'uuid' })
  websiteId!: string;

  @Column({ name: 'tenant_id', type: 'uuid' })
  tenantId!: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  hostname!: string;

  @Column({ type: 'enum', enum: DomainType })
  type!: DomainType;

  @Column({
    type: 'enum',
    enum: DomainStatus,
    default: DomainStatus.PENDING,
  })
  status!: DomainStatus;

  @Column({ name: 'is_primary', type: 'boolean', default: false })
  isPrimary!: boolean;

  @Column({
    name: 'verification_token',
    type: 'varchar',
    length: 128,
    nullable: true,
  })
  verificationToken!: string | null;

  @Column({ name: 'verified_at', type: 'timestamptz', nullable: true })
  verifiedAt!: Date | null;

  @Column({
    name: 'ssl_status',
    type: 'enum',
    enum: SslStatus,
    default: SslStatus.NONE,
  })
  sslStatus!: SslStatus;

  @Column({ name: 'ssl_last_error', type: 'text', nullable: true })
  sslLastError!: string | null;

  @Column({ name: 'ssl_checked_at', type: 'timestamptz', nullable: true })
  sslCheckedAt!: Date | null;

  @ManyToOne(() => Website, (website) => website.domains, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'website_id' })
  website!: Website;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
