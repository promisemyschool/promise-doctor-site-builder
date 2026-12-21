import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDoctorDto {
  @ApiPropertyOptional({ example: 'dr.smith@example.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/[A-Z]/, { message: 'Password must include an uppercase letter' })
  @Matches(/[a-z]/, { message: 'Password must include a lowercase letter' })
  @Matches(/\d/, { message: 'Password must include a number' })
  password!: string;

  @ApiProperty({ example: 'Dr. Jane Smith' })
  @IsString()
  @MinLength(2)
  fullName!: string;

  @ApiProperty({ example: '01712345678', description: 'Bangladesh mobile' })
  @IsString()
  @MaxLength(20)
  phone!: string;

  @ApiProperty({ example: '1234', description: 'SMS code sent to phone' })
  @Matches(/^\d{4}$/, { message: 'Enter the 4-digit code' })
  otpCode!: string;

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
