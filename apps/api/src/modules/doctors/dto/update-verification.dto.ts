import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { VerificationStatus } from '../entities/doctor.entity';

export class UpdateVerificationDto {
  @ApiProperty({
    enum: [
      VerificationStatus.APPROVED,
      VerificationStatus.REJECTED,
      VerificationStatus.SUSPENDED,
      VerificationStatus.PENDING,
    ],
  })
  @IsEnum(VerificationStatus)
  status!: VerificationStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
