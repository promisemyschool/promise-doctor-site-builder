import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Specialty } from '../../specialties/entities/specialty.entity';
import { TemplateFamily, TemplateVariant } from './template-family.enum';

@Entity('templates')
export class Template {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 128, unique: true })
  slug!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ name: 'specialty_id', type: 'uuid', nullable: true })
  specialtyId!: string | null;

  @Column({ type: 'varchar', length: 64 })
  family!: TemplateFamily;

  @Column({ type: 'varchar', length: 8 })
  variant!: TemplateVariant;

  @Column({
    name: 'preview_image_url',
    type: 'varchar',
    length: 512,
    nullable: true,
  })
  previewImageUrl!: string | null;

  @Column({ type: 'jsonb', default: {} })
  theme!: Record<string, unknown>;

  @Column({ name: 'default_sections', type: 'jsonb', default: [] })
  defaultSections!: unknown[];

  @Column({ name: 'default_pages', type: 'jsonb', default: [] })
  defaultPages!: unknown[];

  @Column({ name: 'is_published', type: 'boolean', default: false })
  isPublished!: boolean;

  @Column({ name: 'is_featured', type: 'boolean', default: false })
  isFeatured!: boolean;

  @Column({ type: 'int', default: 1 })
  version!: number;

  @Column({ name: 'archived_at', type: 'timestamptz', nullable: true })
  archivedAt!: Date | null;

  @ManyToOne(() => Specialty, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'specialty_id' })
  specialty!: Specialty | null;

  @ManyToMany(() => Specialty)
  @JoinTable({
    name: 'template_specialties',
    joinColumn: { name: 'template_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'specialty_id', referencedColumnName: 'id' },
  })
  specialties!: Specialty[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
