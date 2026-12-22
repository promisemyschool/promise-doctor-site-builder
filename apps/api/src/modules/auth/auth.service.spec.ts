import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { DataSource, Repository } from 'typeorm';
import { AuthService } from './auth.service';
import { User } from '../users/entities/user.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { Role } from '../roles/entities/role.entity';
import { Specialty } from '../specialties/entities/specialty.entity';
import { Tenant, TenantStatus } from '../tenants/entities/tenant.entity';
import { Doctor, VerificationStatus } from '../doctors/entities/doctor.entity';
import { RegisterDoctorDto } from './dto/register-doctor.dto';
import { AuthToken } from './entities/auth-token.entity';
import { NotificationsService } from '../queues/notifications.service';
import { OtpService } from './otp.service';

jest.mock('bcrypt');
// @nestjs/bullmq ships ESM that this Jest setup cannot load; the service is mocked anyway.
jest.mock('../queues/notifications.service', () => ({
  NotificationsService: class NotificationsService {},
}));

describe('AuthService', () => {
  let service: AuthService;
  let usersRepo: jest.Mocked<Partial<Repository<User>>>;
  let refreshTokenRepo: jest.Mocked<Partial<Repository<RefreshToken>>>;
  let jwtService: jest.Mocked<Partial<JwtService>>;
  let otp: { send: jest.Mock; verify: jest.Mock };
  let notifications: { sendEmail: jest.Mock; sendSms: jest.Mock };
  let dataSource: {
    transaction: jest.Mock;
    getRepository: jest.Mock;
  };

  const dto: RegisterDoctorDto = {
    email: 'dr@example.com',
    password: 'Password123!',
    fullName: 'Dr Example',
    clinicName: 'Example Clinic',
    specialtyId: '11111111-1111-1111-1111-111111111111',
    phone: '01712345678',
    otpCode: '1234',
    professionalTitle: 'MD',
    bmdcNumber: 'A-1',
  };

  beforeEach(async () => {
    usersRepo = {
      findOne: jest.fn(),
      save: jest.fn((u: unknown) => Promise.resolve(u)) as never,
    };
    otp = {
      send: jest.fn().mockResolvedValue({ resendIn: 60, expiresIn: 300 }),
      verify: jest.fn().mockResolvedValue(undefined),
    };
    notifications = { sendEmail: jest.fn(), sendSms: jest.fn() };
    refreshTokenRepo = {
      findOne: jest.fn(),
      save: jest.fn(),
      create: jest.fn(
        (value: unknown) => value,
      ) as unknown as Repository<RefreshToken>['create'],
    };
    jwtService = {
      signAsync: jest
        .fn()
        .mockResolvedValueOnce('access-token')
        .mockResolvedValueOnce('refresh-token'),
      verifyAsync: jest.fn(),
    };
    dataSource = {
      transaction: jest.fn(),
      getRepository: jest.fn().mockReturnValue({
        save: jest.fn(),
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: DataSource, useValue: dataSource },
        { provide: JwtService, useValue: jwtService },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn((key: string) => {
              if (key === 'jwt.accessSecret')
                return 'access-secret-min-32-chars-long!!';
              if (key === 'jwt.refreshSecret')
                return 'refresh-secret-min-32-chars-long!';
              throw new Error(`missing ${key}`);
            }),
            get: jest.fn((key: string) => {
              if (key === 'jwt.accessExpiresIn') return '15m';
              if (key === 'jwt.refreshExpiresIn') return '7d';
              return undefined;
            }),
          },
        },
        { provide: getRepositoryToken(User), useValue: usersRepo },
        {
          provide: getRepositoryToken(RefreshToken),
          useValue: refreshTokenRepo,
        },
        {
          provide: getRepositoryToken(AuthToken),
          useValue: {
            update: jest.fn(),
            save: jest.fn(),
            create: jest.fn((v: unknown) => v),
          },
        },
        { provide: NotificationsService, useValue: notifications },
        { provide: OtpService, useValue: otp },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  describe('registerDoctor', () => {
    it('creates user, tenant, doctor, verification and role in a transaction', async () => {
      (usersRepo.findOne as jest.Mock).mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password');

      const savedUser = {
        id: 'user-1',
        email: dto.email,
        fullName: dto.fullName,
        phone: dto.phone,
        isActive: true,
        createdAt: new Date(),
      } as User;
      const savedTenant = {
        id: 'tenant-1',
        name: dto.clinicName,
        slug: 'example-clinic',
        status: TenantStatus.PENDING,
      } as Tenant;
      const savedDoctor = {
        id: 'doctor-1',
        verificationStatus: VerificationStatus.PENDING,
      } as Doctor;

      const manager = {
        findOne: jest.fn(
          (entity: unknown, options?: { where?: Record<string, unknown> }) => {
            if (entity === Specialty) {
              return Promise.resolve({ id: dto.specialtyId, isActive: true });
            }
            if (entity === Role) {
              return Promise.resolve({
                id: 'role-owner',
                code: 'DOCTOR_OWNER',
              });
            }
            if (entity === Tenant && options?.where?.slug) {
              return Promise.resolve(null);
            }
            return Promise.resolve(null);
          },
        ),
        create: jest.fn((_entity: unknown, data: unknown) => data),
        save: jest
          .fn()
          .mockResolvedValueOnce(savedUser)
          .mockResolvedValueOnce(savedTenant)
          .mockResolvedValueOnce({})
          .mockResolvedValueOnce(savedDoctor)
          .mockResolvedValueOnce({})
          .mockResolvedValueOnce({})
          .mockResolvedValueOnce({}),
      };

      dataSource.transaction.mockImplementation(
        (cb: (m: typeof manager) => Promise<unknown>) => cb(manager),
      );

      const result = await service.registerDoctor(dto, '127.0.0.1');

      expect(dataSource.transaction).toHaveBeenCalledTimes(1);
      expect(bcrypt.hash).toHaveBeenCalledWith(dto.password, 12);
      expect(manager.save).toHaveBeenCalled();
      expect(otp.verify).toHaveBeenCalledWith(
        '+8801712345678',
        'register',
        '1234',
      );
      expect(result.user.email).toBe(dto.email);
      expect(result.tenant.slug).toBe('example-clinic');
      expect(result.doctor.verificationStatus).toBe(VerificationStatus.PENDING);
      expect(result.accessToken).toBe('access-token');
      expect(result.refreshToken).toBe('refresh-token');
    });

    it('rejects a non-Bangladesh mobile number', async () => {
      await expect(
        service.registerDoctor({ ...dto, phone: '12345' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('throws ConflictException when the phone already exists', async () => {
      (usersRepo.findOne as jest.Mock).mockResolvedValue({ id: 'existing' });
      await expect(service.registerDoctor(dto)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(dataSource.transaction).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('rejects invalid password', async () => {
      (usersRepo.findOne as jest.Mock).mockResolvedValue({
        id: 'user-1',
        email: dto.email,
        passwordHash: 'hashed',
        isActive: true,
        userRoles: [],
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.login({ identifier: dto.phone, password: 'wrong-password' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('returns tokens when password matches', async () => {
      (usersRepo.findOne as jest.Mock).mockResolvedValue({
        id: 'user-1',
        email: dto.email,
        fullName: 'Dr Example',
        phone: null,
        passwordHash: 'hashed',
        isActive: true,
        createdAt: new Date(),
        userRoles: [{ role: { code: 'DOCTOR_OWNER' } }],
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      (jwtService.signAsync as jest.Mock)
        .mockResolvedValueOnce('access-token')
        .mockResolvedValueOnce('refresh-token');

      const result = await service.login({
        identifier: dto.email!,
        password: 'Password123!',
      });

      expect(bcrypt.compare).toHaveBeenCalledWith('Password123!', 'hashed');
      expect(result.accessToken).toBe('access-token');
      expect(result.user.roles).toEqual(['DOCTOR_OWNER']);
    });
  });

  describe('OTP', () => {
    it('refuses to send a sign-in code to an unknown number', async () => {
      (usersRepo.findOne as jest.Mock).mockResolvedValue(null);
      await expect(
        service.requestOtp({
          channel: 'sms',
          phone: '01712345678',
          purpose: 'login',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(otp.send).not.toHaveBeenCalled();
    });

    it('sends a code in canonical +880 form', async () => {
      (usersRepo.findOne as jest.Mock).mockResolvedValue({
        id: 'u',
        isActive: true,
      });
      await service.requestOtp({
        channel: 'sms',
        phone: '+880 1712-345678',
        purpose: 'login',
      });
      expect(otp.send).toHaveBeenCalledWith('sms', '+8801712345678', 'login');
    });

    it('signs in with a valid code and marks the phone verified', async () => {
      const user = {
        id: 'user-1',
        email: null,
        fullName: 'Dr Example',
        phone: '+8801712345678',
        phoneVerifiedAt: null,
        isActive: true,
        createdAt: new Date(),
        userRoles: [{ role: { code: 'DOCTOR_OWNER' } }],
      };
      (usersRepo.findOne as jest.Mock).mockResolvedValue(user);
      const result = await service.loginWithOtp({
        channel: 'sms',
        phone: '01712345678',
        code: '1234',
      });
      expect(otp.verify).toHaveBeenCalledWith(
        '+8801712345678',
        'login',
        '1234',
      );
      expect(user.phoneVerifiedAt).toBeInstanceOf(Date);
      expect(result.accessToken).toBe('access-token');
    });
  });
});
