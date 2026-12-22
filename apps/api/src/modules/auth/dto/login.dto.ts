import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: 'Bangladesh mobile number or email address',
    example: '01712345678',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(255)
  identifier!: string;

  @ApiProperty()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  /** Second step for accounts with two-step sign-in. */
  @ApiProperty({ required: false, example: '1234' })
  @IsOptional()
  @Matches(/^\d{4}$/, { message: 'Enter the 4-digit code' })
  code?: string;
}
