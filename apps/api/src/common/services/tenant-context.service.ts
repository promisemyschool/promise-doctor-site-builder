import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TenantMember } from '../../modules/tenants/entities/tenant-member.entity';
import { Doctor } from '../../modules/doctors/entities/doctor.entity';
import { AuthUser } from '../decorators/current-user.decorator';

export interface TenantContext {
  tenantId: string;
  doctorId: string;
  membershipId: string;
}

@Injectable()
export class TenantContextService {
  constructor(
    @InjectRepository(TenantMember)
    private readonly membersRepo: Repository<TenantMember>,
    @InjectRepository(Doctor)
    private readonly doctorsRepo: Repository<Doctor>,
  ) {}

  /**
   * Resolve tenant + doctor from JWT user membership — never from client body.
   */
  async requireDoctorTenant(user: AuthUser): Promise<TenantContext> {
    const membership = await this.membersRepo.findOne({
      where: { userId: user.id },
      order: { createdAt: 'ASC' },
    });
    if (!membership) {
      throw new ForbiddenException('No tenant membership for user');
    }

    const doctor = await this.doctorsRepo.findOne({
      where: { tenantId: membership.tenantId },
    });
    if (!doctor) {
      throw new NotFoundException('Doctor profile not found for tenant');
    }

    return {
      tenantId: membership.tenantId,
      doctorId: doctor.id,
      membershipId: membership.id,
    };
  }

  async assertWebsiteTenant(
    websiteTenantId: string,
    user: AuthUser,
  ): Promise<TenantContext> {
    const ctx = await this.requireDoctorTenant(user);
    if (ctx.tenantId !== websiteTenantId) {
      throw new ForbiddenException('Website does not belong to your tenant');
    }
    return ctx;
  }
}
