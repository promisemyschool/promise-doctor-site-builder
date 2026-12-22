import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Website } from './website.entity';
import { WebsiteSection } from './website-section.entity';

@Entity('website_pages')
@Unique(['websiteId', 'slug'])
export class WebsitePage {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'website_id', type: 'uuid' })
  websiteId!: string;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'varchar', length: 128 })
  slug!: string;

  @Column({ type: 'varchar', length: 255 })
  path!: string;

  @Column({ name: 'is_home', type: 'boolean', default: false })
  isHome!: boolean;

  @Column({ name: 'is_published', type: 'boolean', default: true })
  isPublished!: boolean;

  @Column({ name: 'show_in_nav', type: 'boolean', default: true })
  showInNav!: boolean;

  @Column({ name: 'nav_order', type: 'int', default: 0 })
  navOrder!: number;

  @Column({ name: 'seo_title', type: 'varchar', length: 255, nullable: true })
  seoTitle!: string | null;

  @Column({ name: 'seo_description', type: 'text', nullable: true })
  seoDescription!: string | null;

  @Column({ name: 'og_image', type: 'varchar', length: 512, nullable: true })
  ogImage!: string | null;

  @Column({
    name: 'featured_image_url',
    type: 'varchar',
    length: 512,
    nullable: true,
  })
  featuredImageUrl!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  heading!: string | null;

  @Column({ type: 'text', nullable: true })
  content!: string | null;

  @ManyToOne(() => Website, (website) => website.pages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'website_id' })
  website!: Website;

  @OneToMany(() => WebsiteSection, (section) => section.page)
  sections!: WebsiteSection[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}
