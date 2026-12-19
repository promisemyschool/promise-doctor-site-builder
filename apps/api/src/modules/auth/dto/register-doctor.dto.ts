import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';

export class RegisterDoctorDto {
  @ApiProperty({ example: 'dr.smith@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({ example: 'Dr. Jane Smith' })
  @IsString()
  @MinLength(2)
  fullName!: string;

  @ApiPropertyOptional({ example: '+8801712345678' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: 'Smith Cardiology Clinic' })
  @IsString()
  @MinLength(2)
  clinicName!: string;

  @ApiProperty({ example: 'uuid-of-specialty' })
  @IsUUID()
  specialtyId!: string;

  @ApiPropertyOptional({ example: 'MD, FCPS' })
  @IsOptional()
  @IsString()
  professionalTitle?: string;

  @ApiPropertyOptional({ example: 'A-12345' })
  @IsOptional()
  @IsString()
  bmdcNumber?: string;
}
