import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Website } from './website.entity';

@Entity('website_settings')
export class WebsiteSettings {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'website_id', type: 'uuid', unique: true })
  websiteId!: string;

  @Column({
    name: 'whatsapp_number',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  whatsappNumber!: string | null;

  @Column({ name: 'whatsapp_enabled', type: 'boolean', default: false })
  whatsappEnabled!: boolean;

  @Column({ name: 'maps_enabled', type: 'boolean', default: true })
  mapsEnabled!: boolean;

  @Column({ name: 'maps_api_key_enc', type: 'text', nullable: true })
  mapsApiKeyEnc!: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  phone!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email!: string | null;

  @Column({ name: 'logo_url', type: 'varchar', length: 500, nullable: true })
  logoUrl!: string | null;

  @Column({ name: 'favicon_url', type: 'varchar', length: 500, nullable: true })
  faviconUrl!: string | null;

  @Column({ name: 'show_branding', type: 'boolean', default: true })
  showBranding!: boolean;

  @Column({ type: 'varchar', length: 16, default: 'en' })
  locale!: string;

  @Column({ name: 'bilingual_enabled', type: 'boolean', default: false })
  bilingualEnabled!: boolean;

  @Column({ name: 'custom_css', type: 'text', nullable: true })
  customCss!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  analytics!: Record<string, unknown> | null;

  @OneToOne(() => Website, (website) => website.settings, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'website_id' })
  website!: Website;
}
