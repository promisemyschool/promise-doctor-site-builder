import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, In, Not, Repository } from 'typeorm';
import { Appointment } from './entities/appointment.entity';
import { AppointmentStatusHistory } from './entities/appointment-status-history.entity';
import { AppointmentStatus } from './entities/appointment-status.enum';
import { Chamber } from '../chambers/entities/chamber.entity';
import { ChamberSchedule } from '../chambers/entities/chamber-schedule.entity';
import { Website } from '../websites/entities/website.entity';
import { TenantContextService } from '../../common/services/tenant-context.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import {
  AppointmentEvent,
  NotificationsService,
} from '../queues/notifications.service';
import {
  CreateManualAppointmentDto,
  CreatePublicAppointmentDto,
  ListAppointmentsQueryDto,
  RescheduleAppointmentDto,
} from './dto/appointment.dto';
import { WebsiteStatus } from '../websites/entities/website-status.enum';

/** Which status changes a doctor may make; closed bookings stay closed. */
const ALLOWED_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  [AppointmentStatus.REQUESTED]: [
    AppointmentStatus.ACCEPTED,
    AppointmentStatus.REJECTED,
    AppointmentStatus.RESCHEDULED,
    AppointmentStatus.CANCELLED,
  ],
  [AppointmentStatus.RESCHEDULED]: [
    AppointmentStatus.ACCEPTED,
    AppointmentStatus.REJECTED,
    AppointmentStatus.RESCHEDULED,
    AppointmentStatus.CANCELLED,
  ],
  [AppointmentStatus.ACCEPTED]: [
    AppointmentStatus.RESCHEDULED,
    AppointmentStatus.CANCELLED,
    AppointmentStatus.COMPLETED,
  ],
  [AppointmentStatus.REJECTED]: [],
  [AppointmentStatus.CANCELLED]: [],
  [AppointmentStatus.COMPLETED]: [],
};

const STATUS_EVENTS: Partial<Record<AppointmentStatus, AppointmentEvent>> = {
  [AppointmentStatus.ACCEPTED]: 'accepted',
  [AppointmentStatus.REJECTED]: 'rejected',
  [AppointmentStatus.CANCELLED]: 'cancelled',
  [AppointmentStatus.RESCHEDULED]: 'rescheduled',
};

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly tenantContext: TenantContextService,
    private readonly notifications: NotificationsService,
    @InjectRepository(Appointment)
    private readonly appointmentsRepo: Repository<Appointment>,
    @InjectRepository(Chamber)
    private readonly chambersRepo: Repository<Chamber>,
    @InjectRepository(ChamberSchedule)
    private readonly schedulesRepo: Repository<ChamberSchedule>,
    @InjectRepository(Website)
    private readonly websitesRepo: Repository<Website>,
  ) {}

  /** Today's date as YYYY-MM-DD in the clinic's timezone (Bangladesh). */
  private today(): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Dhaka',
    }).format(new Date());
  }

  async listForDoctor(user: AuthUser, query: ListAppointmentsQueryDto = {}) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const today = this.today();
    const tab = query.status ?? 'all';

    const qb = this.appointmentsRepo
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.chamber', 'chamber')
      .where('a.tenant_id = :tenantId', { tenantId: ctx.tenantId });

    const open = [AppointmentStatus.REQUESTED, AppointmentStatus.RESCHEDULED];
    if (tab === 'requests') {
      qb.andWhere('a.status IN (:...open)', { open });
    } else if (tab === 'upcoming') {
      qb.andWhere('a.status = :accepted', {
        accepted: AppointmentStatus.ACCEPTED,
      }).andWhere('a.scheduled_date >= :today', { today });
    } else if (tab === 'past') {
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('a.scheduled_date < :today', { today })
            .orWhere('a.status IN (:...closed)', {
              closed: [
                AppointmentStatus.COMPLETED,
                AppointmentStatus.REJECTED,
                AppointmentStatus.CANCELLED,
              ],
            }),
        ),
      );
    }
    if (query.from) qb.andWhere('a.scheduled_date >= :from', { from: query.from });
    if (query.to) qb.andWhere('a.scheduled_date <= :to', { to: query.to });
    if (query.chamberId) {
      qb.andWhere('a.chamber_id = :chamberId', { chamberId: query.chamberId });
    }
    const q = query.q?.trim();
    if (q) {
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('a.patient_name ILIKE :q', { q: `%${q}%` })
            .orWhere('a.patient_phone ILIKE :q', { q: `%${q}%` }),
        ),
      );
    }

    // Requests and upcoming read soonest-first; everything else newest-first.
    const owner = user.roles.includes('DOCTOR_OWNER');
    if (query.desk === 'true') {
      qb.andWhere('a.status IN (:...deskStatuses)', { deskStatuses: [AppointmentStatus.ACCEPTED, AppointmentStatus.COMPLETED] });
      if (!owner) {
        qb.andWhere(
          'EXISTS (SELECT 1 FROM appointment_desk_chambers d WHERE d.chamber_id = a.chamber_id AND d.member_id = :memberId)',
          { memberId: ctx.membershipId },
        );
      }
    }
    const soonestFirst = query.desk === 'true' || tab === 'requests' || tab === 'upcoming';
    const dir = soonestFirst ? 'ASC' : 'DESC';
    // Property names: with skip/take, TypeORM rejects column names here.
    qb.orderBy('a.scheduledDate', dir)
      .addOrderBy('a.startTime', dir)
      .skip((page - 1) * pageSize)
      .take(pageSize);

    const [items, total] = await qb.getManyAndCount();
    const queue = items.length ? await this.dataSource.query<{
      appointment_id: string; serial: number; state: string;
    }[]>(
      `SELECT q.appointment_id, q.serial, q.state
       FROM appointment_queue q JOIN appointments a ON a.id = q.appointment_id
       WHERE a.id = ANY($1::uuid[]) AND a.tenant_id = $2
       AND a.status IN ('ACCEPTED', 'COMPLETED')
       AND a.scheduled_date = q.day AND a.chamber_id = q.chamber_id
       AND ($3::boolean OR EXISTS (
         SELECT 1 FROM appointment_desk_chambers d WHERE d.member_id = $4 AND d.chamber_id = a.chamber_id
       ))`,
      [items.map((item) => item.id), ctx.tenantId, owner, ctx.membershipId],
    ) : [];
    const byAppointment = new Map(queue.map(({ appointment_id, ...entry }) => [appointment_id, entry]));
    return { items: items.map((item) => ({ ...item, queue: byAppointment.get(item.id) ?? null })), total, page, pageSize };
  }

  async summary(user: AuthUser) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const today = this.today();
    const [pendingRequests, todayCount] = await Promise.all([
      this.appointmentsRepo.count({
        where: {
          tenantId: ctx.tenantId,
          status: In([
            AppointmentStatus.REQUESTED,
            AppointmentStatus.RESCHEDULED,
          ]),
        },
      }),
      this.appointmentsRepo.count({
        where: {
          tenantId: ctx.tenantId,
          scheduledDate: today,
          status: In([
            AppointmentStatus.REQUESTED,
            AppointmentStatus.RESCHEDULED,
            AppointmentStatus.ACCEPTED,
            AppointmentStatus.COMPLETED,
          ]),
        },
      }),
    ]);
    const fees = await this.appointmentsRepo
      .createQueryBuilder('a')
      .innerJoin('a.chamber', 'c')
      .select('COALESCE(SUM(c.consultation_fee), 0)', 'total')
      .where('a.tenant_id = :tenantId', { tenantId: ctx.tenantId })
      .andWhere('a.scheduled_date = :today', { today })
      .andWhere('a.status IN (:...booked)', {
        booked: [AppointmentStatus.ACCEPTED, AppointmentStatus.COMPLETED],
      })
      .getRawOne<{ total: string }>();
    return { today: todayCount, pendingRequests, feesToday: Number(fees?.total ?? 0) };
  }

  /** One row per phone number, most recently seen first. */
  async patients(user: AuthUser) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    return this.appointmentsRepo.query(
      `SELECT patient_phone AS phone,
              (array_agg(patient_name ORDER BY scheduled_date DESC))[1] AS name,
              COUNT(*)::int AS visits,
              to_char(MAX(scheduled_date), 'YYYY-MM-DD') AS "lastDate"
         FROM appointments
        WHERE tenant_id = $1
        GROUP BY patient_phone
        ORDER BY MAX(scheduled_date) DESC
        LIMIT 500`,
      [ctx.tenantId],
    );
  }

  /** Sends the patient an SMS reminder for an accepted, upcoming appointment. */
  async remind(user: AuthUser, id: string) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const found = await this.appointmentsRepo.findOne({
      where: { id, tenantId: ctx.tenantId },
    });
    if (!found) throw new NotFoundException('Appointment not found');
    if (found.status !== AppointmentStatus.ACCEPTED || found.scheduledDate < this.today()) {
      throw new BadRequestException('Reminders are only for upcoming accepted appointments.');
    }
    await this.notifications.appointmentEvent(found.id, 'reminder');
    return { sent: true };
  }

  /** Walk-in / phone booking entered by the doctor; confirmed straight away. */
  async createManual(user: AuthUser, dto: CreateManualAppointmentDto) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const startTime = this.normalizeTime(dto.startTime);

    return this.dataSource.transaction(async (manager) => {
      await manager.query(`SELECT id FROM chambers WHERE id = $1 FOR UPDATE`, [
        dto.chamberId,
      ]);
      const chamber = await manager.findOne(Chamber, {
        where: {
          id: dto.chamberId,
          tenantId: ctx.tenantId,
          isActive: true,
        },
      });
      if (!chamber) throw new BadRequestException('Invalid chamber');

      if (dto.allowExtra && !user.roles.includes('DOCTOR_OWNER')) {
        throw new ForbiddenException('Only the doctor may approve an extra booking.');
      }
      if (dto.visitKind !== undefined && !dto.allowExtra) {
        const weekday = new Date(dto.scheduledDate + 'T00:00:00Z').getUTCDay();
        const schedule = await manager.findOneBy(ChamberSchedule, { chamberId: chamber.id, dayOfWeek: weekday });
        const closed = !schedule || schedule.isClosed || chamber.closedDates?.includes(dto.scheduledDate);
        const taken = chamber.dailyLimit ? await manager.countBy(Appointment, {
          chamberId: chamber.id,
          scheduledDate: dto.scheduledDate,
          status: Not(In([AppointmentStatus.REJECTED, AppointmentStatus.CANCELLED])),
        }) : 0;
        if (closed || (chamber.dailyLimit && taken >= chamber.dailyLimit)) {
          throw new ConflictException('The chamber is closed or full. The doctor can approve an extra booking.');
        }
      }

      const clash = await manager
        .createQueryBuilder(Appointment, 'a')
        .where('a.chamber_id = :chamberId', { chamberId: dto.chamberId })
        .andWhere('a.scheduled_date = :date', { date: dto.scheduledDate })
        .andWhere('a.start_time = :startTime', { startTime })
        .andWhere('a.status NOT IN (:...excluded)', {
          excluded: [AppointmentStatus.CANCELLED, AppointmentStatus.REJECTED],
        })
        .getOne();
      if (clash) throw new ConflictException('Slot already booked');

      const appointment = await manager.save(
        manager.create(Appointment, {
          tenantId: ctx.tenantId,
          websiteId: null,
          doctorId: ctx.doctorId,
          chamberId: dto.chamberId,
          patientName: dto.patientName,
          patientPhone: dto.patientPhone,
          patientEmail: dto.patientEmail ?? null,
          scheduledDate: dto.scheduledDate,
          startTime,
          endTime: this.addMinutes(
            startTime,
            chamber.appointmentDurationMinutes || 30,
          ),
          status: AppointmentStatus.ACCEPTED,
          visitKind: dto.visitKind ?? null,
          notes: dto.notes ?? null,
        }),
      );
      await manager.save(
        manager.create(AppointmentStatusHistory, {
          appointmentId: appointment.id,
          fromStatus: null,
          toStatus: AppointmentStatus.ACCEPTED,
          changedByUserId: user.id,
          note: dto.allowExtra ? 'Extra booking approved by doctor' : 'Added from the appointment desk',
        }),
      );
      return appointment;
    });
  }

  private normalizeTime(t: string): string {
    return t.length === 5 ? `${t}:00` : t;
  }

  private addMinutes(time: string, minutes: number): string {
    const [h, m] = this.normalizeTime(time).split(':').map(Number);
    const total = h * 60 + m + minutes;
    const hh = Math.floor(total / 60) % 24;
    const mm = total % 60;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00`;
  }

  private timeToMinutes(time: string): number {
    const [h, m] = this.normalizeTime(time).split(':').map(Number);
    return h * 60 + m;
  }

  async getAvailableSlots(websiteId: string, chamberId: string, date: string) {
    const website = await this.websitesRepo.findOne({
      where: { id: websiteId, status: WebsiteStatus.PUBLISHED },
    });
    if (!website) throw new NotFoundException('Website not found');

    const chamber = await this.chambersRepo.findOne({
      where: {
        id: chamberId,
        doctorId: website.doctorId,
        isActive: true,
      },
    });
    if (!chamber) throw new NotFoundException('Chamber not found');

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
      throw new BadRequestException('Choose a valid date');
    }
    const today = this.today();
    const empty = (reason: 'past' | 'closed' | 'full') => ({
      date,
      chamberId,
      slots: [] as string[],
      reason,
    });
    if (date < today) return empty('past');

    // Weekday of the calendar date itself, independent of the server's timezone.
    const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay();
    const schedule = await this.schedulesRepo.findOne({
      where: { chamberId, dayOfWeek },
    });
    if (!schedule || schedule.isClosed) return empty('closed');
    if (chamber.closedDates?.includes(date)) return empty('closed');

    const duration = chamber.appointmentDurationMinutes || 30;
    const open = this.timeToMinutes(schedule.openTime);
    const close = this.timeToMinutes(schedule.closeTime);
    const allSlots: string[] = [];
    for (let t = open; t + duration <= close; t += duration) {
      const hh = String(Math.floor(t / 60)).padStart(2, '0');
      const mm = String(t % 60).padStart(2, '0');
      allSlots.push(`${hh}:${mm}`);
    }

    const booked = await this.appointmentsRepo.find({
      where: {
        chamberId,
        scheduledDate: date,
        status: Not(
          In([AppointmentStatus.CANCELLED, AppointmentStatus.REJECTED]),
        ),
      },
    });
    const bookedStarts = new Set(
      booked.map((b) => this.normalizeTime(b.startTime).slice(0, 5)),
    );

    // Today, hide start times that have already passed in Bangladesh.
    const nowMinutes =
      date === today ? this.timeToMinutes(this.nowClock()) : -1;
    const slots = allSlots.filter(
      (s) => !bookedStarts.has(s) && this.timeToMinutes(s) > nowMinutes,
    );
    const limitReached = !!chamber.dailyLimit && booked.length >= chamber.dailyLimit;
    if (!slots.length || limitReached) return empty('full');
    return { date, chamberId, slots, reason: null };
  }

  /** Current time as HH:MM in Bangladesh. */
  private nowClock(): string {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Dhaka',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(new Date());
  }

  async createPublic(websiteId: string, dto: CreatePublicAppointmentDto) {
    const website = await this.websitesRepo.findOne({
      where: { id: websiteId, status: WebsiteStatus.PUBLISHED },
    });
    if (!website) throw new NotFoundException('Website not found');

    const startTime = this.normalizeTime(dto.startTime);

    // Only times the site actually offers may be booked (hours, holidays, limit, past).
    const offered = await this.getAvailableSlots(websiteId, dto.chamberId, dto.scheduledDate);
    if (!offered.slots.includes(startTime.slice(0, 5))) {
      throw new ConflictException('That time is not available. Please choose another.');
    }

    const created = await this.dataSource.transaction(async (manager) => {
      // Lock chamber row to serialize bookings
      await manager.query(`SELECT id FROM chambers WHERE id = $1 FOR UPDATE`, [
        dto.chamberId,
      ]);

      const chamber = await manager.findOne(Chamber, {
        where: {
          id: dto.chamberId,
          doctorId: website.doctorId,
          isActive: true,
        },
      });
      if (!chamber) throw new BadRequestException('Invalid chamber');

      const endTime = this.addMinutes(
        startTime,
        chamber.appointmentDurationMinutes || 30,
      );

      const clash = await manager
        .createQueryBuilder(Appointment, 'a')
        .where('a.chamber_id = :chamberId', { chamberId: dto.chamberId })
        .andWhere('a.scheduled_date = :date', { date: dto.scheduledDate })
        .andWhere('a.start_time = :startTime', { startTime })
        .andWhere('a.status NOT IN (:...excluded)', {
          excluded: [AppointmentStatus.CANCELLED, AppointmentStatus.REJECTED],
        })
        .getOne();

      if (clash) {
        throw new ConflictException('Slot already booked');
      }
      if (chamber.dailyLimit) {
        const taken = await manager.count(Appointment, {
          where: {
            chamberId: dto.chamberId,
            scheduledDate: dto.scheduledDate,
            status: Not(In([AppointmentStatus.CANCELLED, AppointmentStatus.REJECTED])),
          },
        });
        if (taken >= chamber.dailyLimit) {
          throw new ConflictException('All places for that day are taken.');
        }
      }

      let appointment: Appointment;
      try {
        appointment = await manager.save(
          manager.create(Appointment, {
            tenantId: website.tenantId,
            websiteId: website.id,
            doctorId: website.doctorId,
            chamberId: dto.chamberId,
            patientName: dto.patientName,
            patientPhone: dto.patientPhone,
            patientEmail: dto.patientEmail ?? null,
            scheduledDate: dto.scheduledDate,
            startTime,
            endTime,
            status: AppointmentStatus.REQUESTED,
            notes: dto.notes ?? null,
          }),
        );
      } catch {
        throw new ConflictException('Slot already booked');
      }

      await manager.save(
        manager.create(AppointmentStatusHistory, {
          appointmentId: appointment.id,
          fromStatus: null,
          toStatus: AppointmentStatus.REQUESTED,
          changedByUserId: null,
          note: 'Public booking',
        }),
      );

      return appointment;
    });

    // Queue after commit so jobs never reference a rolled-back booking.
    await this.notifications.appointmentEvent(created.id, 'created');
    return created;
  }

  private async transition(
    user: AuthUser,
    id: string,
    toStatus: AppointmentStatus,
    note?: string,
    patch?: Partial<Appointment>,
  ) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const updated = await this.dataSource.transaction(async (manager) => {
      const appointment = await manager.findOne(Appointment, {
        where: { id, tenantId: ctx.tenantId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!appointment) throw new NotFoundException('Appointment not found');

      const fromStatus = appointment.status;
      if (!ALLOWED_TRANSITIONS[fromStatus]?.includes(toStatus)) {
        throw new BadRequestException(
          `A ${fromStatus.toLowerCase()} appointment cannot be ${toStatus.toLowerCase()}.`,
        );
      }
      Object.assign(appointment, patch ?? {});
      appointment.status = toStatus;
      await manager.save(appointment);
      if (toStatus === AppointmentStatus.COMPLETED) {
        await manager.query(
          `WITH updated AS (
             UPDATE appointment_queue SET state = 'SEEN'
             WHERE appointment_id = $1 AND chamber_id = $2 AND day = $3 AND state <> 'SEEN'
             RETURNING appointment_id, chamber_id, day
           )
           INSERT INTO appointment_queue_events (appointment_id, chamber_id, day, state, actor_id)
           SELECT appointment_id, chamber_id, day, 'SEEN', $4 FROM updated`,
          [appointment.id, appointment.chamberId, appointment.scheduledDate, user.id],
        );
      }

      await manager.save(
        manager.create(AppointmentStatusHistory, {
          appointmentId: appointment.id,
          fromStatus,
          toStatus,
          changedByUserId: user.id,
          note: note ?? null,
        }),
      );

      return appointment;
    });

    const event = STATUS_EVENTS[toStatus];
    if (event) await this.notifications.appointmentEvent(updated.id, event);
    return updated;
  }

  accept(user: AuthUser, id: string, note?: string) {
    return this.transition(user, id, AppointmentStatus.ACCEPTED, note);
  }

  reject(user: AuthUser, id: string, note?: string) {
    return this.transition(user, id, AppointmentStatus.REJECTED, note);
  }

  complete(user: AuthUser, id: string, note?: string) {
    return this.transition(user, id, AppointmentStatus.COMPLETED, note);
  }

  cancel(user: AuthUser, id: string, note?: string) {
    return this.transition(user, id, AppointmentStatus.CANCELLED, note);
  }

  async reschedule(user: AuthUser, id: string, dto: RescheduleAppointmentDto) {
    const startTime = this.normalizeTime(dto.startTime);
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const existing = await this.appointmentsRepo.findOne({
      where: { id, tenantId: ctx.tenantId },
      relations: { chamber: true },
    });
    if (!existing) throw new NotFoundException('Appointment not found');

    const endTime = this.addMinutes(
      startTime,
      existing.chamber?.appointmentDurationMinutes || 30,
    );

    return this.transition(user, id, AppointmentStatus.RESCHEDULED, dto.note, {
      scheduledDate: dto.scheduledDate,
      startTime,
      endTime,
    });
  }
}
