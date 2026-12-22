import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DoctorService } from './entities/doctor-service.entity';
import { TenantContextService } from '../../common/services/tenant-context.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { CreateServiceDto, UpdateServiceDto } from './dto/service.dto';

@Injectable()
export class DoctorServicesService {
  constructor(
    private readonly tenantContext: TenantContextService,
    @InjectRepository(DoctorService)
    private readonly servicesRepo: Repository<DoctorService>,
  ) {}

  async list(user: AuthUser) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    return this.servicesRepo.find({
      where: { tenantId: ctx.tenantId },
      order: { sortOrder: 'ASC' },
    });
  }

  async create(user: AuthUser, dto: CreateServiceDto) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    return this.servicesRepo.save(
      this.servicesRepo.create({
        doctorId: ctx.doctorId,
        tenantId: ctx.tenantId,
        title: dto.title,
        description: dto.description ?? null,
        price: dto.price ?? null,
        sortOrder: dto.sortOrder ?? 0,
        isActive: true,
      }),
    );
  }

  async update(user: AuthUser, id: string, dto: UpdateServiceDto) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const service = await this.servicesRepo.findOne({
      where: { id, tenantId: ctx.tenantId },
    });
    if (!service) throw new NotFoundException('Service not found');
    Object.assign(service, {
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.description !== undefined
        ? { description: dto.description }
        : {}),
      ...(dto.price !== undefined ? { price: dto.price.trim() || null } : {}),
      ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
      ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
    });
    return this.servicesRepo.save(service);
  }

  async remove(user: AuthUser, id: string) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const service = await this.servicesRepo.findOne({
      where: { id, tenantId: ctx.tenantId },
    });
    if (!service) throw new NotFoundException('Service not found');
    await this.servicesRepo.remove(service);
    return { deleted: true };
  }
}
