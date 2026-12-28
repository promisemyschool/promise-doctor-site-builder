import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateWebsiteDto {
  @ApiProperty()
  @IsString()
  @MaxLength(255)
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(128)
  subdomain?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  templateId?: string;
}

export class UpdateWebsiteDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(128)
  subdomain?: string;
}

export class ApplyTemplateDto {
  @ApiProperty()
  @IsUUID()
  templateId!: string;
}

export class UpdateThemeDto {
  @ApiProperty()
  @IsObject()
  theme!: Record<string, unknown>;
}

export class CreatePageDto {
  @ApiProperty()
  @IsString()
  @MaxLength(255)
  title!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(128)
  slug!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  path?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isHome?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  showInNav?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  navOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  seoTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  seoDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  heading?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  content?: string;
}

export class UpdatePageDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  path?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isHome?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  showInNav?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  navOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  seoTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  seoDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ogImage?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  featuredImageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  heading?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  content?: string;
}

export class SectionUpdateItemDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  id?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  type?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  data?: Record<string, unknown>;
}

export class UpdateSectionsDto {
  @ApiProperty({ type: [SectionUpdateItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SectionUpdateItemDto)
  sections!: SectionUpdateItemDto[];
}

export class UpdateSettingsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  whatsappNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  whatsappEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  mapsEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(128)
  mapsApiKey?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  showBranding?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(16)
  locale?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  bilingualEnabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  logoUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  faviconUrl?: string;
}

export class DraftPageDto extends UpdatePageDto {
  @IsUUID()
  id!: string;
}

export class DraftChamberDto {
  @IsUUID()
  id!: string;

  @IsString()
  @MaxLength(2000)
  mapsUrl!: string;
}

export class SaveDraftDto {
  @IsString()
  @MaxLength(255)
  name!: string;

  @IsObject()
  theme!: Record<string, unknown>;

  @IsObject()
  @ValidateNested()
  @Type(() => UpdateSettingsDto)
  settings!: UpdateSettingsDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SectionUpdateItemDto)
  sections!: SectionUpdateItemDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DraftPageDto)
  pages!: DraftPageDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DraftChamberDto)
  chambers!: DraftChamberDto[];
}

export class CreateDomainDto {
  @ApiProperty()
  @IsString()
  @MaxLength(255)
  hostname!: string;

  @ApiPropertyOptional({ enum: ['SUBDOMAIN', 'CUSTOM'] })
  @IsOptional()
  @IsString()
  type?: 'SUBDOMAIN' | 'CUSTOM';
}

export class SetPrimaryDomainDto {
  @ApiProperty()
  @IsUUID()
  domainId!: string;
}
