import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Role } from '../roles/entities/role.entity';
import { UserRole } from '../roles/entities/user-role.entity';
import { TenantMember, TenantMemberRole } from '../tenants/entities/tenant-member.entity';
import { RefreshToken } from '../auth/entities/refresh-token.entity';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { TenantContextService } from '../../common/services/tenant-context.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { normalizeBdMobile } from '../../common/utils/phone';
import { CreateStaffDto } from './staff.dto';

const MAX_STAFF = 5;

/** Assistant logins: same practice, limited to what DOCTOR_STAFF may do. */
@Injectable()
export class StaffService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly tenantContext: TenantContextService,
  ) {}

  async list(user: AuthUser) {
    const { tenantId } = await this.tenantContext.requireDoctorTenant(user);
    const members = await this.dataSource.getRepository(TenantMember).find({
      where: { tenantId, role: TenantMemberRole.STAFF },
      relations: { user: true },
      order: { createdAt: 'ASC' },
    });
    return members
      .filter((m) => m.user)
      .map((m) => ({
        id: m.id,
        fullName: m.user.fullName,
        phone: m.user.phone,
        createdAt: m.createdAt,
      }));
  }

  async create(user: AuthUser, dto: CreateStaffDto) {
    const { tenantId } = await this.tenantContext.requireDoctorTenant(user);
    const phone = normalizeBdMobile(dto.phone);
    if (!phone) {
      throw new BadRequestException('Enter a valid Bangladesh mobile number (01XXXXXXXXX).');
    }
    const passwordHash = await bcrypt.hash(dto.password, 12);

    return this.dataSource.transaction(async (manager) => {
      if (await manager.findOne(User, { where: { phone }, withDeleted: true })) {
        throw new ConflictException('This mobile number already has an account.');
      }
      const count = await manager.count(TenantMember, {
        where: { tenantId, role: TenantMemberRole.STAFF },
      });
      if (count >= MAX_STAFF) {
        throw new BadRequestException(`You can add up to ${MAX_STAFF} staff accounts.`);
      }
      const role = await manager.findOne(Role, { where: { code: 'DOCTOR_STAFF' } });
      if (!role) throw new BadRequestException('Staff accounts are not set up yet.');

      const created = await manager.save(
        manager.create(User, {
          email: null,
          phone,
          fullName: dto.fullName.trim(),
          passwordHash,
          isActive: true,
        }),
      );
      await manager.save(manager.create(UserRole, { userId: created.id, roleId: role.id }));
      const member = await manager.save(
        manager.create(TenantMember, {
          tenantId,
          userId: created.id,
          role: TenantMemberRole.STAFF,
        }),
      );
      await manager.save(
        manager.create(AuditLog, {
          actorUserId: user.id,
          tenantId,
          action: 'staff.created',
          resource: 'user',
          resourceId: created.id,
          metadata: null,
          ip: null,
        }),
      );
      return { id: member.id, fullName: created.fullName, phone, createdAt: member.createdAt };
    });
  }

  /** Removes access: the account is disabled, signed out and its number freed. */
  async remove(user: AuthUser, memberId: string) {
    const { tenantId } = await this.tenantContext.requireDoctorTenant(user);
    return this.dataSource.transaction(async (manager) => {
      const member = await manager.findOne(TenantMember, {
        where: { id: memberId, tenantId, role: TenantMemberRole.STAFF },
      });
      if (!member) throw new NotFoundException('Staff account not found');
      await manager.delete(RefreshToken, { userId: member.userId });
      await manager.update(User, { id: member.userId }, { isActive: false, phone: null });
      await manager.delete(TenantMember, { id: member.id });
      await manager.save(
        manager.create(AuditLog, {
          actorUserId: user.id,
          tenantId,
          action: 'staff.removed',
          resource: 'user',
          resourceId: member.userId,
          metadata: null,
          ip: null,
        }),
      );
      return { removed: true };
    });
  }
}
