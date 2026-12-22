import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Doctor, VerificationStatus } from './entities/doctor.entity';
import { DoctorVerification } from './entities/doctor-verification.entity';
import { Tenant, TenantStatus } from '../tenants/entities/tenant.entity';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { AdminDoctorsQueryDto } from './dto/admin-doctors-query.dto';
import { UpdateVerificationDto } from './dto/update-verification.dto';
import { UpdateDoctorProfileDto } from './dto/update-profile.dto';
import { Website } from '../websites/entities/website.entity';
import { WebsiteDomain } from '../websites/entities/website-domain.entity';
import { Appointment } from '../appointments/entities/appointment.entity';
import { Subscription } from '../billing/entities/subscription.entity';
import {
  DomainStatus,
  WebsiteStatus,
} from '../websites/entities/website-status.enum';
import { SubscriptionStatus } from '../billing/entities/billing.enums';

import { TenantMember } from '../tenants/entities/tenant-member.entity';
@Injectable()
export class DoctorsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Doctor)
    private readonly doctorsRepo: Repository<Doctor>,
    @InjectRepository(Tenant)
    private readonly tenantsRepo: Repository<Tenant>,
    @InjectRepository(Website)
    private readonly websitesRepo: Repository<Website>,
    @InjectRepository(WebsiteDomain)
    private readonly domainsRepo: Repository<WebsiteDomain>,
    @InjectRepository(Appointment)
    private readonly appointmentsRepo: Repository<Appointment>,
    @InjectRepository(Subscription)
    private readonly subscriptionsRepo: Repository<Subscription>,
  ) {}

  private computeCompleteness(doctor: Doctor): number {
    const checks = [
      !!doctor.professionalTitle,
      !!doctor.bmdcNumber,
      !!doctor.biography,
      doctor.yearsExperience != null,
      !!doctor.photoUrl,
      !!doctor.subspecialty,
      Array.isArray(doctor.qualifications) && doctor.qualifications.length > 0,
      Array.isArray(doctor.languages) && doctor.languages.length > 0,
      Array.isArray(doctor.hospitalAffiliations) &&
        doctor.hospitalAffiliations.length > 0,
      doctor.socialLinks && Object.keys(doctor.socialLinks).length > 0,
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }

  private serializeDoctor(doctor: Doctor) {
    return {
      id: doctor.id,
      professionalTitle: doctor.professionalTitle,
      bmdcNumber: doctor.bmdcNumber,
      biography: doctor.biography,
      yearsExperience: doctor.yearsExperience,
      photoUrl: doctor.photoUrl,
      subspecialty: doctor.subspecialty,
      qualifications: doctor.qualifications,
      languages: doctor.languages,
      hospitalAffiliations: doctor.hospitalAffiliations,
      memberships: doctor.memberships,
      awards: doctor.awards,
      socialLinks: doctor.socialLinks,
      profileCompleteness: doctor.profileCompleteness,
      verificationStatus: doctor.verificationStatus,
      specialty: doctor.specialty
        ? {
            id: doctor.specialty.id,
            slug: doctor.specialty.slug,
            name: doctor.specialty.name,
          }
        : null,
      tenant: doctor.tenant
        ? {
            id: doctor.tenant.id,
            name: doctor.tenant.name,
            slug: doctor.tenant.slug,
            status: doctor.tenant.status,
          }
        : null,
      user: doctor.user
        ? {
            id: doctor.user.id,
            email: doctor.user.email,
            fullName: doctor.user.fullName,
            phone: doctor.user.phone,
          }
        : null,
      latestVerification: doctor.verifications?.[0]
        ? {
            id: doctor.verifications[0].id,
            status: doctor.verifications[0].status,
            notes: doctor.verifications[0].notes,
            reviewedAt: doctor.verifications[0].reviewedAt,
          }
        : null,
    };
  }

  async findMe(userId: string) {
    const doctor = await this.doctorsRepo.findOne({
      where: { userId },
      relations: {
        specialty: true,
        tenant: true,
        user: true,
        verifications: true,
      },
      order: { verifications: { createdAt: 'DESC' } },
    });

    if (!doctor) {
      throw new NotFoundException('Doctor profile not found');
    }

    return this.serializeDoctor(doctor);
  }

  async getProfile(userId: string) {
    if (await this.doctorsRepo.exists({ where: { userId } })) {
      return this.findMe(userId);
    }
    // Staff read the profile of the practice they belong to.
    const member = await this.dataSource
      .getRepository(TenantMember)
      .findOne({ where: { userId }, order: { createdAt: 'ASC' } });
    const owner = member
      ? await this.doctorsRepo.findOne({ where: { tenantId: member.tenantId } })
      : null;
    return this.findMe(owner?.userId ?? userId);
  }

  async updateProfile(userId: string, dto: UpdateDoctorProfileDto) {
    const doctor = await this.doctorsRepo.findOne({
      where: { userId },
      relations: {
        specialty: true,
        tenant: true,
        user: true,
        verifications: true,
      },
      order: { verifications: { createdAt: 'DESC' } },
    });
    if (!doctor) throw new NotFoundException('Doctor profile not found');

    const fields: (keyof UpdateDoctorProfileDto)[] = [
      'professionalTitle',
      'bmdcNumber',
      'biography',
      'yearsExperience',
      'photoUrl',
      'subspecialty',
      'qualifications',
      'languages',
      'hospitalAffiliations',
      'memberships',
      'awards',
      'socialLinks',
    ];
    for (const key of fields) {
      if (dto[key] !== undefined) {
        (doctor as unknown as Record<string, unknown>)[key] = dto[key];
      }
    }
    doctor.profileCompleteness = this.computeCompleteness(doctor);
    await this.doctorsRepo.save(doctor);
    return this.serializeDoctor(doctor);
  }

  async adminList(query: AdminDoctorsQueryDto) {
    const qb = this.doctorsRepo
      .createQueryBuilder('doctor')
      .leftJoinAndSelect('doctor.user', 'user')
      .leftJoinAndSelect('doctor.tenant', 'tenant')
      .leftJoinAndSelect('doctor.specialty', 'specialty')
      .where('doctor.deleted_at IS NULL');

    if (query.verificationStatus) {
      qb.andWhere('doctor.verification_status = :status', {
        status: query.verificationStatus,
      });
    }

    if (query.specialtyId) {
      qb.andWhere('doctor.specialty_id = :specialtyId', {
        specialtyId: query.specialtyId,
      });
    }

    if (query.search) {
      qb.andWhere(
        '(user.full_name ILIKE :search OR user.email ILIKE :search OR doctor.bmdc_number ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    qb.orderBy('doctor.created_at', 'DESC');
    const doctors = await qb.getMany();

    return doctors.map((doctor) => ({
      id: doctor.id,
      professionalTitle: doctor.professionalTitle,
      bmdcNumber: doctor.bmdcNumber,
      verificationStatus: doctor.verificationStatus,
      createdAt: doctor.createdAt,
      user: doctor.user
        ? {
            id: doctor.user.id,
            email: doctor.user.email,
            fullName: doctor.user.fullName,
            phone: doctor.user.phone,
          }
        : null,
      tenant: doctor.tenant
        ? {
            id: doctor.tenant.id,
            name: doctor.tenant.name,
            slug: doctor.tenant.slug,
            status: doctor.tenant.status,
          }
        : null,
      specialty: doctor.specialty
        ? {
            id: doctor.specialty.id,
            name: doctor.specialty.name,
            slug: doctor.specialty.slug,
          }
        : null,
    }));
  }

  async adminStats() {
    const [
      totalDoctors,
      pendingDoctors,
      activeTenants,
      websitesPublished,
      domainsVerified,
      appointmentsCount,
    ] = await Promise.all([
      this.doctorsRepo.count({ withDeleted: false }),
      this.doctorsRepo.count({
        where: { verificationStatus: VerificationStatus.PENDING },
      }),
      this.tenantsRepo.count({
        where: { status: TenantStatus.ACTIVE },
      }),
      this.websitesRepo.count({
        where: { status: WebsiteStatus.PUBLISHED },
      }),
      this.domainsRepo.count({
        where: { status: DomainStatus.VERIFIED },
      }),
      this.appointmentsRepo.count(),
    ]);

    const activeSubs = await this.subscriptionsRepo.find({
      where: { status: SubscriptionStatus.ACTIVE },
      relations: { plan: true },
    });
    const mrr = activeSubs.reduce((sum, sub) => {
      const monthly = parseFloat(sub.plan?.priceMonthly ?? '0');
      return sum + (Number.isFinite(monthly) ? monthly : 0);
    }, 0);

    return {
      totalDoctors,
      pendingDoctors,
      activeTenants,
      websitesPublished,
      domainsVerified,
      appointmentsCount,
      mrr,
    };
  }

  async updateVerification(
    doctorId: string,
    dto: UpdateVerificationDto,
    reviewerUserId: string,
    ip?: string,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const doctor = await manager.findOne(Doctor, {
        where: { id: doctorId },
        relations: { tenant: true },
      });
      if (!doctor) {
        throw new NotFoundException('Doctor not found');
      }

      doctor.verificationStatus = dto.status;
      await manager.save(doctor);

      if (
        dto.status === VerificationStatus.APPROVED &&
        doctor.tenant?.status === TenantStatus.PENDING
      ) {
        doctor.tenant.status = TenantStatus.ACTIVE;
        await manager.save(doctor.tenant);
      }

      if (
        (dto.status === VerificationStatus.REJECTED ||
          dto.status === VerificationStatus.SUSPENDED) &&
        doctor.tenant
      ) {
        doctor.tenant.status = TenantStatus.SUSPENDED;
        await manager.save(doctor.tenant);
      }

      const verification = await manager.save(
        manager.create(DoctorVerification, {
          doctorId: doctor.id,
          status: dto.status,
          notes: dto.notes ?? null,
          reviewedByUserId: reviewerUserId,
          reviewedAt: new Date(),
        }),
      );

      await manager.save(
        manager.create(AuditLog, {
          actorUserId: reviewerUserId,
          tenantId: doctor.tenantId,
          action: 'doctor.verification.update',
          resource: 'doctor',
          resourceId: doctor.id,
          metadata: { status: dto.status, notes: dto.notes ?? null },
          ip: ip ?? null,
        }),
      );

      return {
        doctorId: doctor.id,
        verificationStatus: doctor.verificationStatus,
        tenantStatus: doctor.tenant?.status ?? null,
        verification: {
          id: verification.id,
          status: verification.status,
          notes: verification.notes,
          reviewedAt: verification.reviewedAt,
        },
      };
    });
  }
}
