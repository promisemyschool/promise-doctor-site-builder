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
import { Tenant } from '../../tenants/entities/tenant.entity';
import { Doctor } from '../../doctors/entities/doctor.entity';
import { Template } from '../../templates/entities/template.entity';
import { WebsiteStatus } from './website-status.enum';
import { WebsiteDomain } from './website-domain.entity';
import { WebsitePage } from './website-page.entity';
import { WebsiteSection } from './website-section.entity';
import { WebsiteNavigation } from './website-navigation.entity';
import { WebsiteRevision } from './website-revision.entity';
import { WebsiteSettings } from './website-settings.entity';

@Entity('websites')
export class Website {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'tenant_id', type: 'uuid' })
  tenantId!: string;

  @Column({ name: 'doctor_id', type: 'uuid' })
  doctorId!: string;

  @Column({ name: 'template_id', type: 'uuid', nullable: true })
  templateId!: string | null;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 128, unique: true, nullable: true })
  subdomain!: string | null;

  @Column({
    type: 'enum',
    enum: WebsiteStatus,
    default: WebsiteStatus.DRAFT,
  })
  status!: WebsiteStatus;

  @Column({ type: 'jsonb', default: {} })
  theme!: Record<string, unknown>;

  @Column({ name: 'published_config', type: 'jsonb', nullable: true })
  publishedConfig!: Record<string, unknown> | null;

  @Column({ name: 'draft_config', type: 'jsonb', default: {} })
  draftConfig!: Record<string, unknown>;

  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  publishedAt!: Date | null;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant!: Tenant;

  @ManyToOne(() => Doctor, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'doctor_id' })
  doctor!: Doctor;

  @ManyToOne(() => Template, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'template_id' })
  template!: Template | null;

  @OneToMany(() => WebsiteDomain, (domain) => domain.website)
  domains!: WebsiteDomain[];

  @OneToMany(() => WebsitePage, (page) => page.website)
  pages!: WebsitePage[];

  @OneToMany(() => WebsiteSection, (section) => section.website)
  sections!: WebsiteSection[];

  @OneToMany(() => WebsiteNavigation, (nav) => nav.website)
  navigation!: WebsiteNavigation[];

  @OneToMany(() => WebsiteRevision, (revision) => revision.website)
  revisions!: WebsiteRevision[];

  @OneToOne(() => WebsiteSettings, (settings) => settings.website)
  settings!: WebsiteSettings;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}
