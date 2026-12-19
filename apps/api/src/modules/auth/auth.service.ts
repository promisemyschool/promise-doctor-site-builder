import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { DataSource, Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Role } from '../roles/entities/role.entity';
import { UserRole } from '../roles/entities/user-role.entity';
import { Tenant, TenantStatus } from '../tenants/entities/tenant.entity';
import {
  TenantMember,
  TenantMemberRole,
} from '../tenants/entities/tenant-member.entity';
import { Doctor, VerificationStatus } from '../doctors/entities/doctor.entity';
import { DoctorVerification } from '../doctors/entities/doctor-verification.entity';
import { Specialty } from '../specialties/entities/specialty.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { RegisterDoctorDto } from './dto/register-doctor.dto';
import { LoginDto } from './dto/login.dto';
import type { AuthUser } from '../../common/decorators/current-user.decorator';

@Injectable()
export class AuthService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepo: Repository<RefreshToken>,
  ) {}

  async registerDoctor(dto: RegisterDoctorDto, ip?: string) {
    const existing = await this.usersRepo.findOne({
      where: { email: dto.email.toLowerCase() },
      withDeleted: true,
    });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const slugBase = this.slugify(dto.clinicName);

    const result = await this.dataSource.transaction(async (manager) => {
      const specialty = await manager.findOne(Specialty, {
        where: { id: dto.specialtyId, isActive: true },
      });
      if (!specialty) {
        throw new BadRequestException('Invalid or inactive specialty');
      }

      const doctorOwnerRole = await manager.findOne(Role, {
        where: { code: 'DOCTOR_OWNER' },
      });
      if (!doctorOwnerRole) {
        throw new BadRequestException(
          'DOCTOR_OWNER role missing; run database seed',
        );
      }

      const user = await manager.save(
        manager.create(User, {
          email: dto.email.toLowerCase(),
          passwordHash,
          fullName: dto.fullName,
          phone: dto.phone ?? null,
          isActive: true,
        }),
      );

      const slug = await this.ensureUniqueTenantSlug(manager, slugBase);
      const tenant = await manager.save(
        manager.create(Tenant, {
          name: dto.clinicName,
          slug,
          status: TenantStatus.PENDING,
        }),
      );

      await manager.save(
        manager.create(TenantMember, {
          tenantId: tenant.id,
          userId: user.id,
          role: TenantMemberRole.OWNER,
        }),
      );

      const doctor = await manager.save(
        manager.create(Doctor, {
          userId: user.id,
          tenantId: tenant.id,
          specialtyId: specialty.id,
          professionalTitle: dto.professionalTitle ?? null,
          bmdcNumber: dto.bmdcNumber ?? null,
          verificationStatus: VerificationStatus.PENDING,
        }),
      );

      await manager.save(
        manager.create(DoctorVerification, {
          doctorId: doctor.id,
          status: VerificationStatus.PENDING,
          notes: null,
          reviewedByUserId: null,
          reviewedAt: null,
        }),
      );

      await manager.save(
        manager.create(UserRole, {
          userId: user.id,
          roleId: doctorOwnerRole.id,
        }),
      );

      await manager.save(
        manager.create(AuditLog, {
          actorUserId: user.id,
          tenantId: tenant.id,
          action: 'doctor.register',
          resource: 'doctor',
          resourceId: doctor.id,
          metadata: { email: user.email, specialtyId: specialty.id },
          ip: ip ?? null,
        }),
      );

      return { user, tenant, doctor };
    });

    const tokens = await this.issueTokens(result.user);

    return {
      user: this.sanitizeUser(result.user),
      tenant: {
        id: result.tenant.id,
        name: result.tenant.name,
        slug: result.tenant.slug,
        status: result.tenant.status,
      },
      doctor: {
        id: result.doctor.id,
        verificationStatus: result.doctor.verificationStatus,
      },
      ...tokens,
    };
  }

  async login(dto: LoginDto, ip?: string) {
    const user = await this.usersRepo.findOne({
      where: { email: dto.email.toLowerCase() },
      relations: {
        userRoles: {
          role: {
            rolePermissions: {
              permission: true,
            },
          },
        },
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.dataSource.getRepository(AuditLog).save({
      actorUserId: user.id,
      tenantId: null,
      action: 'auth.login',
      resource: 'user',
      resourceId: user.id,
      metadata: null,
      ip: ip ?? null,
    });

    const tokens = await this.issueTokens(user);
    return {
      user: {
        ...this.sanitizeUser(user),
        roles: user.userRoles?.map((ur) => ur.role.code) ?? [],
      },
      ...tokens,
    };
  }

  async refresh(refreshToken: string) {
    const tokenHash = this.hashToken(refreshToken);
    const stored = await this.refreshTokenRepo.findOne({
      where: { tokenHash },
      relations: { user: true },
    });

    if (
      !stored ||
      stored.revokedAt ||
      stored.expiresAt.getTime() < Date.now() ||
      !stored.user?.isActive
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    let payload: { sub: string; email: string };
    try {
      payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.config.getOrThrow<string>('jwt.refreshSecret'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (payload.sub !== stored.userId) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    stored.revokedAt = new Date();
    await this.refreshTokenRepo.save(stored);

    return this.issueTokens(stored.user);
  }

  async logout(refreshToken: string) {
    const tokenHash = this.hashToken(refreshToken);
    const stored = await this.refreshTokenRepo.findOne({
      where: { tokenHash },
    });
    if (stored && !stored.revokedAt) {
      stored.revokedAt = new Date();
      await this.refreshTokenRepo.save(stored);
    }
    return { success: true };
  }

  async me(authUser: AuthUser) {
    const user = await this.usersRepo.findOne({
      where: { id: authUser.id },
      relations: {
        userRoles: { role: true },
        doctor: true,
        tenantMembers: { tenant: true },
      },
    });
    if (!user) {
      throw new UnauthorizedException();
    }

    return {
      ...this.sanitizeUser(user),
      roles: user.userRoles?.map((ur) => ur.role.code) ?? [],
      permissions: authUser.permissions,
      doctorId: user.doctor?.id ?? null,
      tenants:
        user.tenantMembers?.map((m) => ({
          id: m.tenant.id,
          name: m.tenant.name,
          slug: m.tenant.slug,
          status: m.tenant.status,
          role: m.role,
        })) ?? [],
    };
  }

  private async issueTokens(user: User) {
    const payload = { sub: user.id, email: user.email };
    const accessExpiresIn = (this.config.get<string>('jwt.accessExpiresIn') ||
      '15m') as `${number}m`;
    const refreshExpiresIn = (this.config.get<string>('jwt.refreshExpiresIn') ||
      '7d') as `${number}d`;

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.config.getOrThrow<string>('jwt.accessSecret'),
      expiresIn: accessExpiresIn,
    });

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.config.getOrThrow<string>('jwt.refreshSecret'),
      expiresIn: refreshExpiresIn,
    });

    const expiresIn = this.config.get<string>('jwt.refreshExpiresIn') || '7d';
    const expiresAt = new Date(Date.now() + this.parseDurationMs(expiresIn));

    await this.refreshTokenRepo.save(
      this.refreshTokenRepo.create({
        userId: user.id,
        tokenHash: this.hashToken(refreshToken),
        expiresAt,
        revokedAt: null,
      }),
    );

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.config.get<string>('jwt.accessExpiresIn') || '15m',
    };
  }

  private sanitizeUser(user: User) {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      isActive: user.isActive,
      createdAt: user.createdAt,
    };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private slugify(input: string): string {
    const base = input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 80);
    return base || `clinic-${randomBytes(3).toString('hex')}`;
  }

  private async ensureUniqueTenantSlug(
    manager: DataSource['manager'],
    base: string,
  ): Promise<string> {
    let slug = base;
    let attempt = 0;
    while (await manager.findOne(Tenant, { where: { slug } })) {
      attempt += 1;
      slug = `${base}-${attempt}`;
    }
    return slug;
  }

  private parseDurationMs(value: string): number {
    const match = /^(\d+)([smhd])$/.exec(value);
    if (!match) {
      return 7 * 24 * 60 * 60 * 1000;
    }
    const amount = parseInt(match[1], 10);
    const unit = match[2];
    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };
    return amount * multipliers[unit];
  }
}
