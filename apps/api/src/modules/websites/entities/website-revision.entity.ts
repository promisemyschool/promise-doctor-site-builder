import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Website } from './website.entity';
import { User } from '../../users/entities/user.entity';

@Entity('website_revisions')
export class WebsiteRevision {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'website_id', type: 'uuid' })
  websiteId!: string;

  @Column({ type: 'varchar', length: 255 })
  label!: string;

  @Column({ type: 'jsonb' })
  config!: Record<string, unknown>;

  @Column({ name: 'created_by_user_id', type: 'uuid', nullable: true })
  createdByUserId!: string | null;

  @ManyToOne(() => Website, (website) => website.revisions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'website_id' })
  website!: Website;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'created_by_user_id' })
  createdByUser!: User | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
