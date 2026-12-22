import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Website } from '../../websites/entities/website.entity';

@Entity('website_analytics_daily')
@Unique(['websiteId', 'date'])
export class WebsiteAnalyticsDaily {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'website_id', type: 'uuid' })
  websiteId!: string;

  @Column({ type: 'date' })
  date!: string;

  @Column({ type: 'int', default: 0 })
  visitors!: number;

  @Column({ name: 'page_views', type: 'int', default: 0 })
  pageViews!: number;

  @Column({ name: 'appointment_requests', type: 'int', default: 0 })
  appointmentRequests!: number;

  /** Visit counts by coarse traffic source. */
  @Column({ type: 'jsonb', default: () => "'{}'" })
  sources!: Record<string, number>;

  @ManyToOne(() => Website, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'website_id' })
  website!: Website;
}
