import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import type { OtpChannel, OtpPurpose } from '../entities/otp-code.entity';

/** Phone (SMS) or email channel; the matching field is required. */
export class OtpTargetDto {
  @ApiProperty({ enum: ['sms', 'email'] })
  @IsIn(['sms', 'email'])
  channel!: OtpChannel;

  @ApiPropertyOptional({ example: '01712345678' })
  @ValidateIf((o: OtpTargetDto) => o.channel === 'sms')
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional()
  @ValidateIf((o: OtpTargetDto) => o.channel === 'email')
  @IsEmail()
  email?: string;
}

export class OtpRequestDto extends OtpTargetDto {
  @ApiProperty({ enum: ['login', 'register', 'reset'] })
  @IsIn(['login', 'register', 'reset'])
  purpose!: OtpPurpose;
}

export class OtpLoginDto extends OtpTargetDto {
  @ApiProperty({ example: '1234' })
  @Matches(/^\d{4}$/, { message: 'Enter the 4-digit code' })
  code!: string;
}

export class ResetPasswordDto extends OtpTargetDto {
  @ApiProperty({ example: '1234' })
  @Matches(/^\d{4}$/, { message: 'Enter the 4-digit code' })
  code!: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/[A-Z]/, { message: 'Password must include an uppercase letter' })
  @Matches(/[a-z]/, { message: 'Password must include a lowercase letter' })
  @Matches(/\d/, { message: 'Password must include a number' })
  password!: string;
}

export class VerifyEmailDto {
  @ApiProperty()
  @IsString()
  @MinLength(20)
  @MaxLength(200)
  token!: string;
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  @MaxLength(128)
  currentPassword!: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/[A-Z]/, { message: 'Password must include an uppercase letter' })
  @Matches(/[a-z]/, { message: 'Password must include a lowercase letter' })
  @Matches(/\d/, { message: 'Password must include a number' })
  newPassword!: string;
}

export class TwoFactorDto {
  @IsBoolean()
  enabled!: boolean;

  @IsString()
  @MaxLength(128)
  password!: string;
}

export class PhoneChangeRequestDto {
  @IsString()
  @MaxLength(20)
  phone!: string;
}

export class PhoneChangeConfirmDto extends PhoneChangeRequestDto {
  @Matches(/^\d{4}$/, { message: 'Enter the 4-digit code' })
  code!: string;

  @IsString()
  @MaxLength(128)
  password!: string;
}
