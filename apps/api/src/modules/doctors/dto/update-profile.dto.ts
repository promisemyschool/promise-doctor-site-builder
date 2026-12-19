import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class UpdateDoctorProfileDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  professionalTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  bmdcNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  biography?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(80)
  yearsExperience?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  photoUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subspecialty?: string;

  @ApiPropertyOptional({ type: 'array' })
  @IsOptional()
  @IsArray()
  qualifications?: unknown[];

  @ApiPropertyOptional({ type: 'array' })
  @IsOptional()
  @IsArray()
  languages?: unknown[];

  @ApiPropertyOptional({ type: 'array' })
  @IsOptional()
  @IsArray()
  hospitalAffiliations?: unknown[];

  @ApiPropertyOptional({ type: 'array' })
  @IsOptional()
  @IsArray()
  memberships?: unknown[];

  @ApiPropertyOptional({ type: 'array' })
  @IsOptional()
  @IsArray()
  awards?: unknown[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  socialLinks?: Record<string, unknown>;
}
