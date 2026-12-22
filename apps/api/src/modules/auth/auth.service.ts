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
import { DataSource, IsNull, Repository } from 'typeorm';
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
import { AuthToken, AuthTokenType } from './entities/auth-token.entity';
import { NotificationsService } from '../queues/notifications.service';
import { OtpService } from './otp.service';
import type { OtpChannel, OtpPurpose } from './entities/otp-code.entity';
import { normalizeBdMobile } from '../../common/utils/phone';
import type {
  OtpLoginDto,
  OtpRequestDto,
  OtpTargetDto,
  ChangePasswordDto,
  ResetPasswordDto,
} from './dto/password.dto';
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
    @InjectRepository(AuthToken)
    private readonly authTokenRepo: Repository<AuthToken>,
    private readonly notifications: NotificationsService,
    private readonly otp: OtpService,
  ) {}

  /** Canonical destination for an OTP target, or a 400. */
  private otpDestination(dto: OtpTargetDto): {
    channel: OtpChannel;
    destination: string;
  } {
    if (dto.channel === 'sms') {
      const phone = normalizeBdMobile(dto.phone);
      if (!phone) {
        throw new BadRequestException(
          'Enter a valid Bangladesh mobile number (01XXXXXXXXX).',
        );
      }
      return { channel: 'sms', destination: phone };
    }
    const email = (dto.email || '').toLowerCase().trim();
    if (!email) throw new BadRequestException('Enter your email address.');
    return { channel: 'email', destination: email };
  }

  private findUserByDestination(channel: OtpChannel, destination: string) {
    return this.usersRepo.findOne({
      where:
        channel === 'sms' ? { phone: destination } : { email: destination },
      relations: {
        userRoles: { role: { rolePermissions: { permission: true } } },
      },
    });
  }

  async requestOtp(dto: OtpRequestDto) {
    const { channel, destination } = this.otpDestination(dto);
    const purpose: OtpPurpose = dto.purpose;
    if (purpose === 'register') {
      if (channel !== 'sms') {
        throw new BadRequestException(
          'Registration is verified by SMS to your mobile number.',
        );
      }
      const taken = await this.usersRepo.findOne({
        where: { phone: destination },
        withDeleted: true,
      });
      if (taken) {
        throw new ConflictException(
          'This mobile number already has an account. Sign in instead.',
        );
      }
      return this.otp.send(channel, destination, purpose);
    }
    const user = await this.findUserByDestination(channel, destination);
    if (!user || !user.isActive) {
      throw new BadRequestException(
        channel === 'sms'
          ? 'No account uses this mobile number. Check it or create an account.'
          : 'No account uses this email. Try your mobile number instead.',
      );
    }
    return this.otp.send(channel, destination, purpose);
  }

  async loginWithOtp(dto: OtpLoginDto, ip?: string) {
    const { channel, destination } = this.otpDestination(dto);
    await this.otp.verify(destination, 'login', dto.code);
    const user = await this.findUserByDestination(channel, destination);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Account not available');
    }
    if (channel === 'sms' && !user.phoneVerifiedAt) {
      user.phoneVerifiedAt = new Date();
      await this.usersRepo.save(user);
    } else if (channel === 'email' && !user.emailVerifiedAt) {
      user.emailVerifiedAt = new Date();
      await this.usersRepo.save(user);
    }
    if (user.twoFactorEnabled) {
      // A code alone is one factor; these accounts must also give the password.
      throw new BadRequestException(
        'Two-step sign-in is on. Sign in with your password, then enter the code.',
      );
    }
    return this.completeLogin(user, ip, `auth.login_otp_${channel}`);
  }

  private webUrl() {
    return (
      this.config.get<string>('api.webUrl') || 'http://localhost:3000'
    ).replace(/\/$/, '');
  }

  /** Creates a single-use token, invalidating earlier unused ones of that type. */
  private async createAuthToken(
    userId: string,
    type: AuthTokenType,
    ttlMs: number,
  ): Promise<string> {
    await this.authTokenRepo.update(
      { userId, type, usedAt: IsNull() },
      { usedAt: new Date() },
    );
    const raw = randomBytes(32).toString('base64url');
    await this.authTokenRepo.save(
      this.authTokenRepo.create({
        userId,
        type,
        tokenHash: this.hashToken(raw),
        expiresAt: new Date(Date.now() + ttlMs),
        usedAt: null,
      }),
    );
    return raw;
  }

  private async consumeAuthToken(raw: string, type: AuthTokenType) {
    const token = await this.authTokenRepo.findOne({
      where: { tokenHash: this.hashToken(raw), type },
      relations: { user: true },
    });
    if (
      !token ||
      token.usedAt ||
      token.expiresAt.getTime() < Date.now() ||
      !token.user?.isActive
    ) {
      throw new BadRequestException(
        'This link is invalid or has expired. Please request a new one.',
      );
    }
    token.usedAt = new Date();
    await this.authTokenRepo.save(token);
    return token.user;
  }

  async sendVerificationEmail(user: {
    id: string;
    email: string;
    fullName: string;
  }) {
    const raw = await this.createAuthToken(
      user.id,
      AuthTokenType.EMAIL_VERIFY,
      48 * 60 * 60 * 1000,
    );
    const link = `${this.webUrl()}/verify-email?token=${raw}`;
    await this.notifications.sendEmail(
      {
        to: user.email,
        subject: 'Verify your Doctor Pages email',
        body: `Hello ${user.fullName},\n\nPlease confirm your email address by opening this link (valid for 48 hours):\n${link}\n\nIf you did not create a Doctor Pages account, you can ignore this email.`,
      },
      'auth-verify-email',
    );
  }

  async resendVerification(authUser: AuthUser) {
    const user = await this.usersRepo.findOne({ where: { id: authUser.id } });
    if (!user) throw new UnauthorizedException();
    if (!user.email) {
      throw new BadRequestException('Add an email address first.');
    }
    if (user.emailVerifiedAt) return { success: true, alreadyVerified: true };
    await this.sendVerificationEmail({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
    });
    return { success: true };
  }

  async verifyEmail(raw: string) {
    const user = await this.consumeAuthToken(raw, AuthTokenType.EMAIL_VERIFY);
    if (!user.emailVerifiedAt) {
      user.emailVerifiedAt = new Date();
      await this.usersRepo.save(user);
    }
    return { success: true };
  }

  async resetPassword(dto: ResetPasswordDto, ip?: string) {
    const { channel, destination } = this.otpDestination(dto);
    await this.otp.verify(destination, 'reset', dto.code);
    const user = await this.findUserByDestination(channel, destination);
    if (!user || !user.isActive) {
      throw new BadRequestException('Account not available');
    }
    user.passwordHash = await bcrypt.hash(dto.password, 12);
    if (channel === 'sms') user.phoneVerifiedAt ??= new Date();
    else user.emailVerifiedAt ??= new Date();
    await this.usersRepo.save(user);
    // Sign out every existing session.
    await this.refreshTokenRepo.update(
      { userId: user.id, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
    await this.dataSource.getRepository(AuditLog).save({
      actorUserId: user.id,
      tenantId: null,
      action: `auth.password_reset_${channel}`,
      resource: 'user',
      resourceId: user.id,
      metadata: null,
      ip: ip ?? null,
    });
    return { success: true };
  }

  async changePassword(user: AuthUser, dto: ChangePasswordDto, ip?: string) {
    const record = await this.usersRepo.findOne({ where: { id: user.id } });
    if (!record || !record.isActive) {
      throw new BadRequestException('Account not available');
    }
    const ok = await bcrypt.compare(dto.currentPassword, record.passwordHash);
    if (!ok) throw new BadRequestException('Your current password is wrong.');
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'Choose a new password different from the current one.',
      );
    }
    record.passwordHash = await bcrypt.hash(dto.newPassword, 12);
    await this.usersRepo.save(record);
    // Sign out every existing session; the caller signs in again.
    await this.refreshTokenRepo.update(
      { userId: record.id, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
    await this.dataSource.getRepository(AuditLog).save({
      actorUserId: record.id,
      tenantId: null,
      action: 'auth.password_changed',
      resource: 'user',
      resourceId: record.id,
      metadata: null,
      ip: ip ?? null,
    });
    return { success: true };
  }

  async registerDoctor(dto: RegisterDoctorDto, ip?: string) {
    const phone = normalizeBdMobile(dto.phone);
    if (!phone) {
      throw new BadRequestException(
        'Enter a valid Bangladesh mobile number (01XXXXXXXXX).',
      );
    }
    const email = dto.email ? dto.email.toLowerCase().trim() : null;
    if (await this.usersRepo.findOne({ where: { phone }, withDeleted: true })) {
      throw new ConflictException(
        'This mobile number already has an account. Sign in instead.',
      );
    }
    if (
      email &&
      (await this.usersRepo.findOne({ where: { email }, withDeleted: true }))
    ) {
      throw new ConflictException('This email is already registered.');
    }
    await this.otp.verify(phone, 'register', dto.otpCode);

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
          email,
          passwordHash,
          fullName: dto.fullName,
          phone,
          phoneVerifiedAt: new Date(),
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
          metadata: { phone, email, specialtyId: specialty.id },
          ip: ip ?? null,
        }),
      );

      return { user, tenant, doctor };
    });

    const tokens = await this.issueTokens(result.user);
    if (result.user.email) {
      await this.sendVerificationEmail({
        id: result.user.id,
        email: result.user.email,
        fullName: result.user.fullName,
      });
    }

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
    const raw = dto.identifier.trim();
    const phone = raw.includes('@') ? null : normalizeBdMobile(raw);
    const user = await this.usersRepo.findOne({
      where: phone ? { phone } : { email: raw.toLowerCase() },
      relations: {
        userRoles: { role: { rolePermissions: { permission: true } } },
      },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Wrong mobile number, email or password');
    }
    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Wrong mobile number, email or password');
    }
    if (user.twoFactorEnabled && user.phone) {
      if (!dto.code) {
        await this.otp.send('sms', user.phone, 'login');
        return {
          twoFactorRequired: true as const,
          phoneHint: `•••••••${user.phone.slice(-4)}`,
        };
      }
      await this.otp.verify(user.phone, 'login', dto.code);
    }
    return this.completeLogin(user, ip, 'auth.login');
  }

  private async requirePassword(authUser: AuthUser, password: string) {
    const user = await this.usersRepo.findOne({ where: { id: authUser.id } });
    if (!user || !user.isActive) {
      throw new BadRequestException('Account not available');
    }
    if (!(await bcrypt.compare(password, user.passwordHash))) {
      throw new BadRequestException('Your password is wrong.');
    }
    return user;
  }

  async setTwoFactor(authUser: AuthUser, enabled: boolean, password: string) {
    const user = await this.requirePassword(authUser, password);
    if (enabled && !user.phone) {
      throw new BadRequestException('Add a mobile number first.');
    }
    user.twoFactorEnabled = enabled;
    await this.usersRepo.save(user);
    return { twoFactorEnabled: enabled };
  }

  /** Ends every session, including this one once its access token expires. */
  async signOutEverywhere(authUser: AuthUser) {
    await this.refreshTokenRepo.update(
      { userId: authUser.id, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
    return { success: true };
  }

  private async freePhone(raw: string) {
    const phone = normalizeBdMobile(raw);
    if (!phone) {
      throw new BadRequestException('Enter a valid Bangladesh mobile number (01XXXXXXXXX).');
    }
    if (await this.usersRepo.findOne({ where: { phone }, withDeleted: true })) {
      throw new ConflictException('This mobile number is already in use.');
    }
    return phone;
  }

  async requestPhoneChange(raw: string) {
    return this.otp.send('sms', await this.freePhone(raw), 'phone');
  }

  async confirmPhoneChange(authUser: AuthUser, raw: string, code: string, password: string) {
    const user = await this.requirePassword(authUser, password);
    const phone = await this.freePhone(raw);
    await this.otp.verify(phone, 'phone', code);
    user.phone = phone;
    user.phoneVerifiedAt = new Date();
    await this.usersRepo.save(user);
    await this.dataSource.getRepository(AuditLog).save({
      actorUserId: user.id,
      tenantId: null,
      action: 'auth.phone_changed',
      resource: 'user',
      resourceId: user.id,
      metadata: null,
      ip: null,
    });
    return { phone };
  }

  private async completeLogin(
    user: User,
    ip: string | undefined,
    action: string,
  ) {
    await this.dataSource.getRepository(AuditLog).save({
      actorUserId: user.id,
      tenantId: null,
      action,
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
      emailVerified: user.email ? !!user.emailVerifiedAt : null,
      phoneVerified: !!user.phoneVerifiedAt,
      twoFactorEnabled: !!user.twoFactorEnabled,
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
