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
import { WebsitePage } from './website-page.entity';

@Entity('website_sections')
export class WebsiteSection {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'website_id', type: 'uuid' })
  websiteId!: string;

  @Column({ name: 'page_id', type: 'uuid', nullable: true })
  pageId!: string | null;

  @Column({ type: 'varchar', length: 64 })
  type!: string;

  @Column({ name: 'section_key', type: 'varchar', length: 128 })
  sectionKey!: string;

  @Column({ type: 'boolean', default: true })
  enabled!: boolean;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder!: number;

  @Column({ type: 'jsonb', default: {} })
  data!: Record<string, unknown>;

  @ManyToOne(() => Website, (website) => website.sections, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'website_id' })
  website!: Website;

  @ManyToOne(() => WebsitePage, (page) => page.sections, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'page_id' })
  page!: WebsitePage | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
