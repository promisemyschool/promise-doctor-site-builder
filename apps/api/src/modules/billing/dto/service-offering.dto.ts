import { PartialType } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { BillingType } from '../entities/service-offering.entity';

export class CreateServiceOfferingDto {
  @IsString()
  @MinLength(2)
  @MaxLength(128)
  name!: string;

  @IsEnum(BillingType)
  billingType!: BillingType;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  /** null = priced by discussion */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(10_000_000)
  price?: number | null;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(10_000_000)
  offerPrice?: number | null;

  @IsOptional()
  @IsBoolean()
  isFree?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  unitLabel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  priceNote?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  exclusiveGroup?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  features?: string[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class UpdateServiceOfferingDto extends PartialType(
  CreateServiceOfferingDto,
) {}
