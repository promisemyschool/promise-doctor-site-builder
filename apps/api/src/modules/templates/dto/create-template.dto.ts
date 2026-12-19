import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import {
  TemplateFamily,
  TemplateVariant,
} from '../entities/template-family.enum';

export class CreateTemplateDto {
  @ApiProperty()
  @IsString()
  @MaxLength(128)
  slug!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(255)
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  specialtyId?: string;

  @ApiProperty({ enum: TemplateFamily })
  @IsEnum(TemplateFamily)
  family!: TemplateFamily;

  @ApiProperty({ enum: TemplateVariant })
  @IsEnum(TemplateVariant)
  variant!: TemplateVariant;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  previewImageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  theme?: Record<string, unknown>;

  @ApiPropertyOptional({ type: 'array' })
  @IsOptional()
  @IsArray()
  defaultSections?: unknown[];

  @ApiPropertyOptional({ type: 'array' })
  @IsOptional()
  @IsArray()
  defaultPages?: unknown[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  specialtyIds?: string[];
}

export class UpdateTemplateDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  specialtyId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  previewImageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  theme?: Record<string, unknown>;

  @ApiPropertyOptional({ type: 'array' })
  @IsOptional()
  @IsArray()
  defaultSections?: unknown[];

  @ApiPropertyOptional({ type: 'array' })
  @IsOptional()
  @IsArray()
  defaultPages?: unknown[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  specialtyIds?: string[];
}

export class AssignSpecialtiesDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  specialtyIds!: string[];
}
