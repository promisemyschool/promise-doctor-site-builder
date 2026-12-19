import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Chamber } from './entities/chamber.entity';
import { ChamberSchedule } from './entities/chamber-schedule.entity';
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
  ) {}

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

      return manager.findOneOrFail(Chamber, {
        where: { id: chamber.id },
        relations: { schedules: true },
      });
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
    });
    return this.chambersRepo.save(chamber);
  }

  async remove(user: AuthUser, id: string) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const chamber = await this.chambersRepo.findOne({
      where: { id, tenantId: ctx.tenantId },
    });
    if (!chamber) throw new NotFoundException('Chamber not found');
    await this.chambersRepo.remove(chamber);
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
      return manager.findOneOrFail(Chamber, {
        where: { id },
        relations: { schedules: true },
      });
    });
  }
}
