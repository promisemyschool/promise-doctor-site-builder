import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Website } from '../../websites/entities/website.entity';

@Entity('website_analytics_credentials')
export class WebsiteAnalyticsCredential {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'website_id', type: 'uuid', unique: true })
  websiteId!: string;

  @Column({ name: 'tenant_id', type: 'uuid' })
  tenantId!: string;

  @Column({ name: 'measurement_id_enc', type: 'text', nullable: true })
  measurementIdEnc!: string | null;

  @Column({ name: 'property_id_enc', type: 'text', nullable: true })
  propertyIdEnc!: string | null;

  @Column({ name: 'service_account_enc', type: 'text', nullable: true })
  serviceAccountEnc!: string | null;

  @OneToOne(() => Website, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'website_id' })
  website!: Website;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
