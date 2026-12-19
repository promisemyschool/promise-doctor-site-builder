import { ConflictException, UnauthorizedException } from '@nestjs/common';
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

jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;
  let usersRepo: jest.Mocked<Partial<Repository<User>>>;
  let refreshTokenRepo: jest.Mocked<Partial<Repository<RefreshToken>>>;
  let jwtService: jest.Mocked<Partial<JwtService>>;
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
    phone: '+8801000000000',
    professionalTitle: 'MD',
    bmdcNumber: 'A-1',
  };

  beforeEach(async () => {
    usersRepo = {
      findOne: jest.fn(),
    };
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
      expect(result.user.email).toBe(dto.email);
      expect(result.tenant.slug).toBe('example-clinic');
      expect(result.doctor.verificationStatus).toBe(VerificationStatus.PENDING);
      expect(result.accessToken).toBe('access-token');
      expect(result.refreshToken).toBe('refresh-token');
    });

    it('throws ConflictException when email already exists', async () => {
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
        service.login({ email: dto.email, password: 'wrong-password' }),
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
        email: dto.email,
        password: 'Password123!',
      });

      expect(bcrypt.compare).toHaveBeenCalledWith('Password123!', 'hashed');
      expect(result.accessToken).toBe('access-token');
      expect(result.user.roles).toEqual(['DOCTOR_OWNER']);
    });
  });
});
