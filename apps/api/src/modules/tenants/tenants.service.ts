import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TenantMember } from './entities/tenant-member.entity';

@Injectable()
export class TenantsService {
  constructor(
    @InjectRepository(TenantMember)
    private readonly tenantMembersRepo: Repository<TenantMember>,
  ) {}

  async findForUser(userId: string) {
    const memberships = await this.tenantMembersRepo.find({
      where: { userId },
      relations: { tenant: true },
      order: { createdAt: 'ASC' },
    });

    return memberships.map((m) => ({
      id: m.tenant.id,
      name: m.tenant.name,
      slug: m.tenant.slug,
      status: m.tenant.status,
      role: m.role,
      joinedAt: m.createdAt,
    }));
  }
}
