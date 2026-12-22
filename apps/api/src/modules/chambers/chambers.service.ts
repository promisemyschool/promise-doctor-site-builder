import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Chamber } from './entities/chamber.entity';
import { ChamberSchedule } from './entities/chamber-schedule.entity';
import { Website } from '../websites/entities/website.entity';
import { WebsiteDomain } from '../websites/entities/website-domain.entity';
import { RedisService } from '../../redis/redis.service';
import { TenantContextService } from '../../common/services/tenant-context.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import {
  CreateChamberDto,
  ReplaceSchedulesDto,
  UpdateChamberDto,
} from './dto/chamber.dto';

@Injectable()
export class ChambersService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly tenantContext: TenantContextService,
    @InjectRepository(Chamber)
    private readonly chambersRepo: Repository<Chamber>,
    @InjectRepository(ChamberSchedule)
    private readonly schedulesRepo: Repository<ChamberSchedule>,
    @InjectRepository(Website)
    private readonly websitesRepo: Repository<Website>,
    @InjectRepository(WebsiteDomain)
    private readonly domainsRepo: Repository<WebsiteDomain>,
    private readonly redis: RedisService,
  ) {}

  private async invalidateDoctorSites(doctorId: string) {
    const websites = await this.websitesRepo.find({ where: { doctorId } });
    for (const website of websites) {
      const domains = await this.domainsRepo.find({
        where: { websiteId: website.id },
      });
      try {
        await this.redis.del(`site:payload:${website.id}`);
        await this.redis.deleteByPrefix(`site:page:${website.id}:`);
        for (const domain of domains) {
          await this.redis.del(`site:host:${domain.hostname}`);
        }
      } catch {
        // ignore cache errors
      }
    }
  }

  async list(user: AuthUser) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    return this.chambersRepo.find({
      where: { tenantId: ctx.tenantId },
      relations: { schedules: true },
      order: { createdAt: 'DESC' },
    });
  }

  async create(user: AuthUser, dto: CreateChamberDto) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    return this.dataSource.transaction(async (manager) => {
      const chamber = await manager.save(
        manager.create(Chamber, {
          doctorId: ctx.doctorId,
          tenantId: ctx.tenantId,
          name: dto.name,
          hospitalName: dto.hospitalName,
          address: dto.address,
          city: dto.city,
          mapsUrl: dto.mapsUrl ?? null,
          phone: dto.phone,
          consultationFee: dto.consultationFee ?? null,
          appointmentDurationMinutes: dto.appointmentDurationMinutes ?? 30,
          isActive: true,
          closedDates: dto.closedDates ?? [],
          dailyLimit: dto.dailyLimit ?? null,
        }),
      );

      if (dto.schedules?.length) {
        for (const s of dto.schedules) {
          await manager.save(
            manager.create(ChamberSchedule, {
              chamberId: chamber.id,
              dayOfWeek: s.dayOfWeek,
              openTime: s.openTime,
              closeTime: s.closeTime,
              isClosed: s.isClosed ?? false,
            }),
          );
        }
      }

      const saved = await manager.findOneOrFail(Chamber, {
        where: { id: chamber.id },
        relations: { schedules: true },
      });
      await this.invalidateDoctorSites(ctx.doctorId);
      return saved;
    });
  }

  async update(user: AuthUser, id: string, dto: UpdateChamberDto) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const chamber = await this.chambersRepo.findOne({
      where: { id, tenantId: ctx.tenantId },
      relations: { schedules: true },
    });
    if (!chamber) throw new NotFoundException('Chamber not found');
    Object.assign(chamber, {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.hospitalName !== undefined
        ? { hospitalName: dto.hospitalName }
        : {}),
      ...(dto.address !== undefined ? { address: dto.address } : {}),
      ...(dto.city !== undefined ? { city: dto.city } : {}),
      ...(dto.mapsUrl !== undefined ? { mapsUrl: dto.mapsUrl } : {}),
      ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
      ...(dto.consultationFee !== undefined
        ? { consultationFee: dto.consultationFee }
        : {}),
      ...(dto.appointmentDurationMinutes !== undefined
        ? { appointmentDurationMinutes: dto.appointmentDurationMinutes }
        : {}),
      ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      ...(dto.closedDates !== undefined ? { closedDates: dto.closedDates } : {}),
      ...(dto.dailyLimit !== undefined ? { dailyLimit: dto.dailyLimit } : {}),
    });
    const saved = await this.chambersRepo.save(chamber);
    await this.invalidateDoctorSites(ctx.doctorId);
    return saved;
  }

  async remove(user: AuthUser, id: string) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const chamber = await this.chambersRepo.findOne({
      where: { id, tenantId: ctx.tenantId },
    });
    if (!chamber) throw new NotFoundException('Chamber not found');
    await this.chambersRepo.remove(chamber);
    await this.invalidateDoctorSites(ctx.doctorId);
    return { deleted: true };
  }

  async replaceSchedules(
    user: AuthUser,
    id: string,
    dto: ReplaceSchedulesDto,
  ) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const chamber = await this.chambersRepo.findOne({
      where: { id, tenantId: ctx.tenantId },
    });
    if (!chamber) throw new NotFoundException('Chamber not found');

    return this.dataSource.transaction(async (manager) => {
      await manager.delete(ChamberSchedule, { chamberId: id });
      for (const s of dto.schedules) {
        await manager.save(
          manager.create(ChamberSchedule, {
            chamberId: id,
            dayOfWeek: s.dayOfWeek,
            openTime: s.openTime,
            closeTime: s.closeTime,
            isClosed: s.isClosed ?? false,
          }),
        );
      }
      const saved = await manager.findOneOrFail(Chamber, {
        where: { id },
        relations: { schedules: true },
      });
      await this.invalidateDoctorSites(ctx.doctorId);
      return saved;
    });
  }
}
