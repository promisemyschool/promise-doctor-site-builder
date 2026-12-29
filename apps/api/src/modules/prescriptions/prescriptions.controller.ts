import {
  Body, ConflictException, Controller, ForbiddenException, Get, Header,
  NotFoundException, Param, ParseUUIDPipe, Post, Query, ServiceUnavailableException, UseGuards,
} from '@nestjs/common';
import { ArrayMaxSize, ArrayUnique, IsArray, IsIn, IsOptional, IsUUID } from 'class-validator';
import { DataSource, In } from 'typeorm';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantContextService } from '../../common/services/tenant-context.service';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Appointment } from '../appointments/entities/appointment.entity';
import { AppointmentStatus } from '../appointments/entities/appointment-status.enum';
import { Chamber } from '../chambers/entities/chamber.entity';
import { Doctor } from '../doctors/entities/doctor.entity';
import { TenantMember, TenantMemberRole } from '../tenants/entities/tenant-member.entity';

class LaunchDto {
  @IsOptional()
  @IsUUID()
  appointmentId?: string;
}

const QUEUE_STATES = ['WAITING', 'WITH_DOCTOR', 'SEEN', 'ABSENT'] as const;
type QueueState = (typeof QUEUE_STATES)[number];

class QueueNextDto {
  @IsOptional()
  @IsUUID()
  chamberId?: string;
}

class QueueDto {
  @IsIn(QUEUE_STATES)
  state!: QueueState;
}

class DeskChambersDto {
  @IsArray()
  @ArrayMaxSize(250)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  chamberIds!: string[];
}

@Controller('prescriptions')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('DOCTOR_OWNER')
export class PrescriptionsController {
  constructor(
    private readonly db: DataSource,
    private readonly tenantContext: TenantContextService,
  ) {}

  private async doctor(user: AuthUser) {
    const doctor = await this.db.getRepository(Doctor).findOne({
      where: { userId: user.id },
      relations: { user: true, specialty: true },
    });
    if (!doctor || !await this.db.getRepository(TenantMember).existsBy({
      userId: user.id, tenantId: doctor.tenantId, role: TenantMemberRole.OWNER,
    })) {
      throw new ForbiddenException('This workspace requires the doctor account.');
    }
    return doctor;
  }

  @Get('config')
  @Header('Cache-Control', 'private, no-store')
  async config(@CurrentUser() user: AuthUser) {
    const doctor = await this.doctor(user);
    const web = process.env.PRESCRIPTIONS_WEB_ORIGIN;
    const enabledDoctor = process.env.PRESCRIPTIONS_DOCTOR_ID;
    return {
      webOrigin: (!enabledDoctor || enabledDoctor === doctor.id) && web
        && process.env.PRESCRIPTIONS_INTERNAL_URL && process.env.PRESCRIPTIONS_BRIDGE_SECRET
        ? new URL(web).origin
        : null,
    };
  }

  @Post('launch')
  @Header('Cache-Control', 'private, no-store')
  async launch(@CurrentUser() user: AuthUser, @Body() input: LaunchDto) {
    const doctor = await this.doctor(user);
    const enabledDoctor = process.env.PRESCRIPTIONS_DOCTOR_ID;
    if (enabledDoctor && enabledDoctor !== doctor.id) {
      throw new ForbiddenException('Prescriptions are unavailable for this doctor account.');
    }
    const internal = process.env.PRESCRIPTIONS_INTERNAL_URL;
    const secret = process.env.PRESCRIPTIONS_BRIDGE_SECRET;
    if (!internal || !secret || !process.env.PRESCRIPTIONS_WEB_ORIGIN) {
      throw new ServiceUnavailableException('The prescription workspace is unavailable.');
    }

    const scope = { tenantId: doctor.tenantId, doctorId: doctor.id };
    const appointment = input.appointmentId
      ? await this.db.getRepository(Appointment).findOneBy({ ...scope, id: input.appointmentId })
      : null;
    if (input.appointmentId && !appointment) throw new NotFoundException('Appointment not found.');
    if (appointment && ![AppointmentStatus.ACCEPTED, AppointmentStatus.COMPLETED].includes(appointment.status)) {
      throw new ConflictException('Accept the appointment before opening a visit.');
    }
    const chambers = await this.db.getRepository(Chamber).findBy(scope);

    const qualifications = doctor.qualifications.map((item) => {
      if (typeof item === 'string') return item;
      const qualification = item as { degree?: unknown } | null;
      return typeof qualification?.degree === 'string' ? qualification.degree : '';
    }).filter(Boolean).join(', ').slice(0, 300);
    const response = await fetch(new URL('internal/crm/launch', internal.endsWith('/') ? internal : internal + '/'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + secret },
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        doctorId: doctor.id,
        name: doctor.user.fullName,
        specialty: doctor.specialty?.name ?? '',
        qualifications,
        bmdc: doctor.bmdcNumber ?? '',
        phone: doctor.user.phone ?? '',
        chambers: chambers.map(({ id, name, address, phone, isActive }) => ({ id, name, address, phone, archived: !isActive })),
        booking: appointment ? {
          id: appointment.id,
          chamberId: appointment.chamberId,
          name: appointment.patientName,
          phone: appointment.patientPhone,
          email: appointment.patientEmail ?? '',
        } : undefined,
      }),
    }).catch(() => null);
    if (!response?.ok) throw new ServiceUnavailableException('Could not open the prescription workspace.');
    const launch = await response.json() as { token: string; sessionId: string | null };
    if (appointment?.status === AppointmentStatus.ACCEPTED) {
      const current = await this.queueFor(appointment.id, doctor);
      if (!current || current.state === 'WAITING') {
        await this.changeQueue(appointment.id, doctor, 'WITH_DOCTOR', user.id, true);
      }
    }
    return launch;
  }

  @Get('desk/next')
  @Header('Cache-Control', 'private, no-store')
  async next(@CurrentUser() user: AuthUser, @Query() query: QueueNextDto) {
    const doctor = await this.doctor(user);
    const [next] = await this.db.query<{ id: string; patientName: string; serial: number }[]>(
      `SELECT a.id, a.patient_name AS "patientName", q.serial
       FROM appointment_queue q JOIN appointments a ON a.id = q.appointment_id
       WHERE a.tenant_id = $1 AND a.doctor_id = $2 AND a.status = 'ACCEPTED'
       AND q.state = 'WAITING' AND q.day = (now() AT TIME ZONE 'Asia/Dhaka')::date
       AND a.scheduled_date = q.day AND a.chamber_id = q.chamber_id
       AND ($3::uuid IS NULL OR a.chamber_id = $3)
       ORDER BY a.start_time, q.serial, a.id LIMIT 1`,
      [doctor.tenantId, doctor.id, query.chamberId ?? null],
    );
    return next ?? null;
  }

  @Get('queue/:id')
  @Header('Cache-Control', 'private, no-store')
  async queue(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return (await this.queueFor(id, await this.doctor(user))) ?? null;
  }

  @Get('desk/access')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @Header('Cache-Control', 'private, no-store')
  async deskAccess(@CurrentUser() user: AuthUser) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const rows = await this.db.query<{ chamber_id: string }[]>(
      'SELECT chamber_id FROM appointment_desk_chambers WHERE member_id = $1',
      [ctx.membershipId],
    );
    return rows.map((row) => row.chamber_id);
  }

  @Get('desk/assignments')
  async assignments(@CurrentUser() user: AuthUser) {
    const doctor = await this.doctor(user);
    return this.db.query<{ memberId: string; chamberId: string }[]>(
      `SELECT m.id AS "memberId", d.chamber_id AS "chamberId"
       FROM tenant_members m JOIN appointment_desk_chambers d ON d.member_id = m.id
       WHERE m.tenant_id = $1 AND m.role = 'STAFF'`,
      [doctor.tenantId],
    );
  }

  @Post('desk/assignments/:id')
  async assign(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) memberId: string,
    @Body() input: DeskChambersDto,
  ) {
    const doctor = await this.doctor(user);
    await this.db.transaction(async (manager) => {
      const membership = await manager.getRepository(TenantMember).findOne({
        where: { id: memberId, tenantId: doctor.tenantId, role: TenantMemberRole.STAFF },
        lock: { mode: 'pessimistic_write' },
      });
      if (!membership) throw new NotFoundException('Staff account not found.');
      const ids = await manager.getRepository(Chamber).countBy({
        id: In(input.chamberIds), doctorId: doctor.id, tenantId: doctor.tenantId, isActive: true,
      });
      if (ids !== input.chamberIds.length) throw new NotFoundException('Chamber not found.');
      await manager.query('DELETE FROM appointment_desk_chambers WHERE member_id = $1', [memberId]);
      if (ids) {
        await manager.query(
          'INSERT INTO appointment_desk_chambers (member_id, chamber_id) SELECT $1, unnest($2::uuid[])',
          [memberId, input.chamberIds],
        );
      }
    });
    return { chamberIds: input.chamberIds };
  }

  @Post('queue/:id')
  @Roles('DOCTOR_OWNER', 'DOCTOR_STAFF')
  @Header('Cache-Control', 'private, no-store')
  async updateQueue(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: QueueDto,
  ) {
    if (user.roles.includes('DOCTOR_OWNER')) {
      return this.changeQueue(id, await this.doctor(user), input.state, user.id);
    }
    if (input.state !== 'WAITING' && input.state !== 'ABSENT') {
      throw new ForbiddenException('Desk staff can mark arrival or absence.');
    }
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    return this.changeQueue(id, { id: ctx.doctorId, tenantId: ctx.tenantId }, input.state, user.id, false, ctx.membershipId);
  }

  private async queueFor(id: string, doctor: Doctor) {
    const [row] = await this.db.query<{ serial: number; state: QueueState }[]>(
      `SELECT q.serial, q.state FROM appointment_queue q JOIN appointments a ON a.id = q.appointment_id
       WHERE a.id = $1 AND a.tenant_id = $2 AND a.doctor_id = $3 AND a.status = 'ACCEPTED'
       AND q.day = a.scheduled_date AND q.chamber_id = a.chamber_id`,
      [id, doctor.tenantId, doctor.id],
    );
    return row;
  }

  private async changeQueue(
    id: string, doctor: Pick<Doctor, 'id' | 'tenantId'>, state: QueueState,
    actorId: string, starting = false, deskMemberId?: string,
  ) {
    return this.db.transaction(async (manager) => {
      const appointment = await manager.getRepository(Appointment).findOne({
        where: { id, doctorId: doctor.id, tenantId: doctor.tenantId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!appointment) throw new NotFoundException('Appointment not found.');
      if (deskMemberId) {
        const assigned = await manager.query(
          'SELECT 1 FROM appointment_desk_chambers WHERE member_id = $1 AND chamber_id = $2',
          [deskMemberId, appointment.chamberId],
        );
        if (!assigned.length) throw new ForbiddenException('This chamber is outside your desk assignment.');
      }
      if (appointment.status !== AppointmentStatus.ACCEPTED) {
        throw new ConflictException('Only accepted appointments can enter the queue.');
      }
      await manager.getRepository(Chamber).findOneOrFail({
        where: { id: appointment.chamberId, tenantId: doctor.tenantId },
        lock: { mode: 'pessimistic_write' },
      });
      const key = [id, appointment.chamberId, appointment.scheduledDate];
      const [previous] = await manager.query<{ serial: number; state: QueueState }[]>(
        'SELECT serial, state FROM appointment_queue WHERE appointment_id = $1 AND chamber_id = $2 AND day = $3',
        key,
      );
      if (deskMemberId && previous && ['WITH_DOCTOR', 'SEEN'].includes(previous.state)) {
        throw new ConflictException('This appointment has already entered the consultation.');
      }
      if (previous && (previous.state === state || (starting && previous.state !== 'WAITING'))) return previous;

      const [row] = await manager.query<{ serial: number; state: QueueState }[]>(
        `INSERT INTO appointment_queue (appointment_id, chamber_id, day, serial, state)
         SELECT $1, $2, $3, COALESCE(MAX(serial), 0) + 1, $4
         FROM appointment_queue WHERE chamber_id = $2 AND day = $3
         ON CONFLICT (appointment_id, chamber_id, day) DO UPDATE SET state = EXCLUDED.state
         RETURNING serial, state`,
        [...key, state],
      );
      await manager.query(
        `INSERT INTO appointment_queue_events (appointment_id, chamber_id, day, state, actor_id)
         VALUES ($1, $2, $3, $4, $5)`,
        [...key, state, actorId],
      );
      return row;
    });
  }
}
