import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Website } from './website.entity';
import { WebsitePage } from './website-page.entity';

@Entity('website_navigation')
export class WebsiteNavigation {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'website_id', type: 'uuid' })
  websiteId!: string;

  @Column({ type: 'varchar', length: 128 })
  label!: string;

  @Column({ type: 'varchar', length: 512 })
  href!: string;

  @Column({ name: 'page_id', type: 'uuid', nullable: true })
  pageId!: string | null;

  @Column({ name: 'parent_id', type: 'uuid', nullable: true })
  parentId!: string | null;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder!: number;

  @Column({ name: 'is_external', type: 'boolean', default: false })
  isExternal!: boolean;

  @Column({ name: 'is_visible', type: 'boolean', default: true })
  isVisible!: boolean;

  @ManyToOne(() => Website, (website) => website.navigation, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'website_id' })
  website!: Website;

  @ManyToOne(() => WebsitePage, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'page_id' })
  page!: WebsitePage | null;

  @ManyToOne(() => WebsiteNavigation, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'parent_id' })
  parent!: WebsiteNavigation | null;
}
