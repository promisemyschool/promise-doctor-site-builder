import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreatePublicAppointmentDto {
  @ApiProperty()
  @IsUUID()
  chamberId!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(255)
  patientName!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(50)
  patientPhone!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  patientEmail?: string;

  @ApiProperty({ example: '2026-04-01' })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  scheduledDate!: string;

  @ApiProperty({ example: '10:00' })
  @IsString()
  @Matches(/^\d{2}:\d{2}(:\d{2})?$/)
  startTime!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class RescheduleAppointmentDto {
  @ApiProperty({ example: '2026-04-02' })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  scheduledDate!: string;

  @ApiProperty({ example: '11:00' })
  @IsString()
  @Matches(/^\d{2}:\d{2}(:\d{2})?$/)
  startTime!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class StatusNoteDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class CreateManualAppointmentDto extends CreatePublicAppointmentDto {
  @IsOptional()
  @IsIn(['NEW', 'FOLLOW_UP'])
  visitKind?: 'NEW' | 'FOLLOW_UP';

  @IsOptional()
  @IsBoolean()
  allowExtra?: boolean;
}

export const APPOINTMENT_TABS = [
  'requests',
  'upcoming',
  'past',
  'all',
] as const;
export type AppointmentTab = (typeof APPOINTMENT_TABS)[number];

export class ListAppointmentsQueryDto {
  @IsOptional()
  @IsIn(['true'])
  desk?: 'true';

  @ApiPropertyOptional({ enum: APPOINTMENT_TABS })
  @IsOptional()
  @IsIn(APPOINTMENT_TABS as unknown as string[])
  status?: AppointmentTab;

  @ApiPropertyOptional({ example: '2026-04-01' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  from?: string;

  @ApiPropertyOptional({ example: '2026-04-30' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  to?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  chamberId?: string;

  @ApiPropertyOptional({ description: 'Patient name or phone' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}
