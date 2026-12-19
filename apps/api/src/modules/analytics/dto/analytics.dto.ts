import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateAnalyticsConfigDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  measurementId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  propertyId?: string;

  @ApiPropertyOptional({
    description: 'Google service-account JSON used only for Analytics reports',
  })
  @IsOptional()
  @IsString()
  serviceAccountJson?: string;
}
