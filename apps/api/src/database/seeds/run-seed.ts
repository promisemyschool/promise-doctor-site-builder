import 'reflect-metadata';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as bcrypt from 'bcrypt';
import { AppDataSource } from '../data-source';
import { Role } from '../../modules/roles/entities/role.entity';
import { Permission } from '../../modules/permissions/entities/permission.entity';
import { RolePermission } from '../../modules/permissions/entities/role-permission.entity';
import { User } from '../../modules/users/entities/user.entity';
import { UserRole } from '../../modules/roles/entities/user-role.entity';
import { Specialty } from '../../modules/specialties/entities/specialty.entity';
import { SubscriptionPlan } from '../../modules/billing/entities/subscription-plan.entity';
import { Subscription } from '../../modules/billing/entities/subscription.entity';
import {
  PlanCode,
  SubscriptionStatus,
} from '../../modules/billing/entities/billing.enums';
import { Template } from '../../modules/templates/entities/template.entity';
import {
  TemplateFamily,
  TemplateVariant,
} from '../../modules/templates/entities/template-family.enum';
import { Tenant, TenantStatus } from '../../modules/tenants/entities/tenant.entity';
import {
  TenantMember,
  TenantMemberRole,
} from '../../modules/tenants/entities/tenant-member.entity';
import { Doctor } from '../../modules/doctors/entities/doctor.entity';
import { DoctorVerification } from '../../modules/doctors/entities/doctor-verification.entity';
import { VerificationStatus } from '../../modules/doctors/entities/verification-status.enum';
import { Website } from '../../modules/websites/entities/website.entity';
import { WebsitePage } from '../../modules/websites/entities/website-page.entity';
import { WebsiteSection } from '../../modules/websites/entities/website-section.entity';
import { WebsiteNavigation } from '../../modules/websites/entities/website-navigation.entity';
import { WebsiteSettings } from '../../modules/websites/entities/website-settings.entity';
import { WebsiteDomain } from '../../modules/websites/entities/website-domain.entity';
import { WebsiteRevision } from '../../modules/websites/entities/website-revision.entity';
import {
  DomainStatus,
  DomainType,
  SslStatus,
  WebsiteStatus,
} from '../../modules/websites/entities/website-status.enum';
import { Chamber } from '../../modules/chambers/entities/chamber.entity';
import { ChamberSchedule } from '../../modules/chambers/entities/chamber-schedule.entity';
import { DoctorService } from '../../modules/doctor-services/entities/doctor-service.entity';

const ROLES = [
  { code: 'SUPER_ADMIN', name: 'Super Admin' },
  { code: 'PLATFORM_ADMIN', name: 'Platform Admin' },
  { code: 'DOCTOR_OWNER', name: 'Doctor Owner' },
  { code: 'DOCTOR_STAFF', name: 'Doctor Staff' },
] as const;

const PERMISSIONS = [
  { code: 'admin:stats:read', name: 'View admin stats' },
  { code: 'admin:doctors:read', name: 'List doctors (admin)' },
  { code: 'admin:doctors:verify', name: 'Verify doctors' },
  { code: 'tenants:read', name: 'Read tenants' },
  { code: 'doctors:read', name: 'Read doctor profile' },
  { code: 'doctors:update', name: 'Update doctor profile' },
  { code: 'specialties:read', name: 'Read specialties' },
  { code: 'users:read', name: 'Read users' },
] as const;

const ROLE_PERMISSION_MAP: Record<string, string[]> = {
  SUPER_ADMIN: PERMISSIONS.map((p) => p.code),
  PLATFORM_ADMIN: [
    'admin:stats:read',
    'admin:doctors:read',
    'admin:doctors:verify',
    'tenants:read',
    'specialties:read',
    'users:read',
  ],
  DOCTOR_OWNER: [
    'tenants:read',
    'doctors:read',
    'doctors:update',
    'specialties:read',
  ],
  DOCTOR_STAFF: ['tenants:read', 'doctors:read', 'specialties:read'],
};

const SPECIALTIES = [
  'Cardiologist',
  'Neurologist',
  'Dermatologist',
  'Gynecologist',
  'Pediatrician',
  'Orthopedic Surgeon',
  'Dentist',
  'General Physician',
  'Medicine Specialist',
  'Psychiatrist',
  'Oncologist',
  'Ophthalmologist',
  'ENT Specialist',
  'General Surgeon',
  'Urologist',
  'Nephrologist',
  'Gastroenterologist',
  'Endocrinologist',
  'Pulmonologist',
  'Rheumatologist',
  'Hepatologist',
  'Hematologist',
  'Physiotherapist',
  'Nutritionist',
  'Other',
];

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const ALL_PLAN_FEATURES = [
  'All templates',
  'Custom domain',
  'Unlimited blog',
  'Unlimited chambers',
  'WhatsApp CTA',
  'Analytics',
  'Bilingual content',
  'Advanced SEO',
  'Priority support',
];

const ALL_PLAN_LIMITS = {
  websites: -1,
  customDomains: -1,
  blogPosts: -1,
  chambers: -1,
  removeBranding: true,
  staffSeats: -1,
};

const PLANS = [
  {
    code: PlanCode.FREE,
    name: 'Free',
    priceMonthly: '0',
    priceYearly: '0',
    features: ['Draft website'],
    limits: {
      websites: 1,
      customDomains: 0,
      blogPosts: 0,
      chambers: 1,
      removeBranding: false,
    },
    isActive: false,
  },
  {
    code: PlanCode.PROFESSIONAL,
    name: 'Doctor Pages',
    priceMonthly: '1499',
    priceYearly: '14990',
    features: ALL_PLAN_FEATURES,
    limits: ALL_PLAN_LIMITS,
    isActive: true,
  },
  {
    code: PlanCode.PREMIUM,
    name: 'Premium',
    priceMonthly: '2999',
    priceYearly: '29990',
    features: ALL_PLAN_FEATURES,
    limits: ALL_PLAN_LIMITS,
    isActive: false,
  },
];

const FAMILY_SPECIALTY: Record<TemplateFamily, string[]> = {
  [TemplateFamily.CARDIOLOGY]: ['cardiologist'],
  [TemplateFamily.DERMATOLOGY]: ['dermatologist'],
  [TemplateFamily.PEDIATRICS]: ['pediatrician'],
  [TemplateFamily.GYNECOLOGY]: ['gynecologist'],
  [TemplateFamily.ORTHOPEDIC]: ['orthopedic-surgeon'],
  [TemplateFamily.MEDICINE]: ['medicine-specialist'],
  [TemplateFamily.GENERAL]: ['general-physician'],
  [TemplateFamily.DENTAL]: ['dentist'],
  [TemplateFamily.SURGERY]: ['general-surgeon'],
  [TemplateFamily.OPHTHALMOLOGY]: ['ophthalmologist'],
  [TemplateFamily.PSYCHIATRY]: ['psychiatrist'],
  [TemplateFamily.ENT]: ['ent-specialist'],
  [TemplateFamily.NEUROLOGY]: ['neurologist'],
};

type SpecialtyTemplateSeed = {
  slug: string;
  name: string;
  specialty: string;
  description: string;
  layoutStyle: string;
  previewImage: string;
  theme: Record<string, unknown>;
  defaultSections: Array<Record<string, unknown>>;
  defaultPages: Array<Record<string, unknown>>;
};

function loadSpecialtyTemplates(): SpecialtyTemplateSeed[] {
  const file = join(__dirname, 'specialty-templates.json');
  return JSON.parse(readFileSync(file, 'utf8')) as SpecialtyTemplateSeed[];
}

async function run() {
  await AppDataSource.initialize();
  const queryRunner = AppDataSource.createQueryRunner();
  await queryRunner.connect();
  await queryRunner.startTransaction();

  try {
    const roleRepo = queryRunner.manager.getRepository(Role);
    const permissionRepo = queryRunner.manager.getRepository(Permission);
    const rolePermissionRepo =
      queryRunner.manager.getRepository(RolePermission);
    const userRepo = queryRunner.manager.getRepository(User);
    const userRoleRepo = queryRunner.manager.getRepository(UserRole);
    const specialtyRepo = queryRunner.manager.getRepository(Specialty);

    const roleByCode = new Map<string, Role>();
    for (const role of ROLES) {
      let existing = await roleRepo.findOne({ where: { code: role.code } });
      if (!existing) {
        existing = roleRepo.create(role);
        existing = await roleRepo.save(existing);
        console.log(`Created role ${role.code}`);
      }
      roleByCode.set(role.code, existing);
    }

    const permissionByCode = new Map<string, Permission>();
    for (const permission of PERMISSIONS) {
      let existing = await permissionRepo.findOne({
        where: { code: permission.code },
      });
      if (!existing) {
        existing = permissionRepo.create(permission);
        existing = await permissionRepo.save(existing);
        console.log(`Created permission ${permission.code}`);
      }
      permissionByCode.set(permission.code, existing);
    }

    for (const [roleCode, permissionCodes] of Object.entries(
      ROLE_PERMISSION_MAP,
    )) {
      const role = roleByCode.get(roleCode);
      if (!role) continue;
      for (const permissionCode of permissionCodes) {
        const permission = permissionByCode.get(permissionCode);
        if (!permission) continue;
        const existing = await rolePermissionRepo.findOne({
          where: { roleId: role.id, permissionId: permission.id },
        });
        if (!existing) {
          await rolePermissionRepo.save(
            rolePermissionRepo.create({
              roleId: role.id,
              permissionId: permission.id,
            }),
          );
        }
      }
    }

    for (let i = 0; i < SPECIALTIES.length; i++) {
      const name = SPECIALTIES[i];
      const slug = slugify(name);
      let existing = await specialtyRepo.findOne({ where: { slug } });
      if (!existing) {
        existing = specialtyRepo.create({
          slug,
          name,
          description: null,
          iconUrl: null,
          isActive: true,
          sortOrder: i + 1,
        });
        await specialtyRepo.save(existing);
        console.log(`Created specialty ${name}`);
      }
    }

    const adminEmail = process.env.SEED_ADMIN_EMAIL;
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    const adminName = process.env.SEED_ADMIN_NAME || 'Platform Admin';
    if (adminPassword) {
      assertSafeSeedPassword('SEED_ADMIN_PASSWORD', adminPassword);
    }

    if (adminEmail && adminPassword) {
      let admin = await userRepo.findOne({
        where: { email: adminEmail },
        withDeleted: true,
      });
      if (!admin) {
        const passwordHash = await bcrypt.hash(adminPassword, 12);
        admin = userRepo.create({
          email: adminEmail,
          passwordHash,
          fullName: adminName,
          phone: null,
          isActive: true,
        });
        admin = await userRepo.save(admin);
        console.log(`Created SUPER_ADMIN user ${adminEmail}`);
      }

      const superAdminRole = roleByCode.get('SUPER_ADMIN');
      if (superAdminRole) {
        const existingRole = await userRoleRepo.findOne({
          where: { userId: admin.id, roleId: superAdminRole.id },
        });
        if (!existingRole) {
          await userRoleRepo.save(
            userRoleRepo.create({
              userId: admin.id,
              roleId: superAdminRole.id,
            }),
          );
        }
      }
    } else {
      console.warn('SEED_ADMIN_EMAIL/PASSWORD not set; skipping admin user');
    }

    // Subscription plans
    const planRepo = queryRunner.manager.getRepository(SubscriptionPlan);
    for (const plan of PLANS) {
      let existing = await planRepo.findOne({ where: { code: plan.code } });
      if (!existing) {
        existing = await planRepo.save(planRepo.create(plan));
        console.log(`Created plan ${plan.code}`);
      } else if (plan.code === PlanCode.PROFESSIONAL) {
        existing.isActive = true;
        existing.currency = 'BDT';
        existing.name = plan.name;
        existing.limits = ALL_PLAN_LIMITS;
        if (!existing.features?.length) existing.features = plan.features;
        await planRepo.save(existing);
      } else {
        existing.isActive = false;
        await planRepo.save(existing);
      }
    }

    const paidPlan = await planRepo.findOne({
      where: { code: PlanCode.PROFESSIONAL },
    });
    const premiumPlan = await planRepo.findOne({
      where: { code: PlanCode.PREMIUM },
    });
    if (paidPlan && premiumPlan) {
      await queryRunner.manager
        .createQueryBuilder()
        .update(Subscription)
        .set({ planId: paidPlan.id })
        .where('plan_id = :premiumId', { premiumId: premiumPlan.id })
        .execute();
    }

    // 78 templates: 13 families × 6 layouts
    const templateRepo = queryRunner.manager.getRepository(Template);
    const allSpecialties = await specialtyRepo.find();
    const specialtyBySlug = new Map(allSpecialties.map((s) => [s.slug, s]));
    const specialtyTemplates = loadSpecialtyTemplates();
    const templateBySlug = new Map(
      specialtyTemplates.map((item) => [item.slug, item]),
    );

    const families = Object.values(TemplateFamily);
    const variants = Object.values(TemplateVariant);
    let templateCount = 0;

    for (const family of families) {
      for (const variant of variants) {
        const slug = `${family}-${variant}`;
        const content = templateBySlug.get(slug);
        if (!content) {
          throw new Error(`Missing specialty template seed for ${slug}`);
        }
        const specialtySlugs = FAMILY_SPECIALTY[family] ?? [];
        const primary = specialtyBySlug.get(specialtySlugs[0] ?? '');
        const linked = specialtySlugs
          .map((s) => specialtyBySlug.get(s))
          .filter((s): s is Specialty => !!s);

        let existing = await templateRepo.findOne({
          where: { slug },
          relations: { specialties: true },
        });

        if (!existing) {
          existing = templateRepo.create({
            slug,
            name: content.name,
            description: content.description,
            specialtyId: primary?.id ?? null,
            family,
            variant,
            previewImageUrl: content.previewImage,
            theme: content.theme,
            defaultSections: content.defaultSections,
            defaultPages: content.defaultPages,
            isPublished: true,
            isFeatured: variant === TemplateVariant.V01,
            version: 2,
            specialties: linked,
          });
          await templateRepo.save(existing);
          console.log(`Created template ${slug}`);
        } else {
          existing.name = content.name;
          existing.description = content.description;
          existing.isPublished = true;
          existing.isFeatured = variant === TemplateVariant.V01;
          existing.specialtyId = primary?.id ?? null;
          existing.specialties = linked;
          existing.previewImageUrl = content.previewImage;
          existing.theme = content.theme;
          existing.defaultSections = content.defaultSections;
          existing.defaultPages = content.defaultPages;
          existing.version = Math.max(existing.version || 1, 2);
          await templateRepo.save(existing);
        }
        templateCount += 1;
      }
    }
    console.log(`Templates ready: ${templateCount}`);

    await seedDemoDoctor(queryRunner);

    await queryRunner.commitTransaction();
    console.log('Seed completed successfully');
  } catch (error) {
    await queryRunner.rollbackTransaction();
    console.error('Seed failed', error);
    process.exitCode = 1;
  } finally {
    await queryRunner.release();
    await AppDataSource.destroy();
  }
}

/** Passwords once published in the README; never allowed in production. */
const LEAKED_PASSWORDS = new Set(['ChangeMeAdmin123!', 'DoctorSite123!']);

function assertSafeSeedPassword(name: string, value: string) {
  if (process.env.NODE_ENV !== 'production') return;
  if (LEAKED_PASSWORDS.has(value) || value.length < 12) {
    throw new Error(
      `${name} is a published default or shorter than 12 characters; refusing to seed production`,
    );
  }
}

async function seedDemoDoctor(
  queryRunner: ReturnType<typeof AppDataSource.createQueryRunner>,
) {
  const email = (
    process.env.SEED_DOCTOR_EMAIL || 'doctor@doctorsite.app'
  ).toLowerCase();
  const password = process.env.SEED_DOCTOR_PASSWORD;
  if (!password) {
    console.warn('SEED_DOCTOR_PASSWORD not set; skipping demo doctor');
    return;
  }
  assertSafeSeedPassword('SEED_DOCTOR_PASSWORD', password);
  const manager = queryRunner.manager;

  const specialty = await manager.findOne(Specialty, {
    where: { slug: 'cardiologist' },
  });
  const ownerRole = await manager.findOne(Role, {
    where: { code: 'DOCTOR_OWNER' },
  });
  const template = await manager.findOne(Template, {
    where: { slug: 'cardiology-01' },
  });
  if (!specialty || !ownerRole || !template) {
    console.warn('Skipping demo doctor seed; specialty, role, or template missing');
    return;
  }

  let user = await manager.findOne(User, {
    where: { email },
    withDeleted: true,
  });
  if (!user) {
    user = await manager.save(
      manager.create(User, {
        email,
        passwordHash: await bcrypt.hash(password, 12),
        fullName: 'Dr. Rahim Chowdhury',
        phone: '+8801700000001',
        isActive: true,
      }),
    );
    console.log(`Created demo doctor user ${email}`);
  } else {
    user.fullName = 'Dr. Rahim Chowdhury';
    user.isActive = true;
    user.deletedAt = null;
    await manager.save(user);
  }

  const existingRole = await manager.findOne(UserRole, {
    where: { userId: user.id, roleId: ownerRole.id },
  });
  if (!existingRole) {
    await manager.save(
      manager.create(UserRole, { userId: user.id, roleId: ownerRole.id }),
    );
  }

  let tenant = await manager.findOne(Tenant, {
    where: { slug: 'ayesha-cardiology' },
  });
  if (!tenant) {
    tenant = await manager.save(
      manager.create(Tenant, {
        name: 'Rahim Cardiology',
        slug: 'ayesha-cardiology',
        status: TenantStatus.ACTIVE,
      }),
    );
  } else {
    tenant.status = TenantStatus.ACTIVE;
    tenant.name = 'Rahim Cardiology';
    await manager.save(tenant);
  }

  const membership = await manager.findOne(TenantMember, {
    where: { tenantId: tenant.id, userId: user.id },
  });
  if (!membership) {
    await manager.save(
      manager.create(TenantMember, {
        tenantId: tenant.id,
        userId: user.id,
        role: TenantMemberRole.OWNER,
      }),
    );
  }

  let doctor = await manager.findOne(Doctor, { where: { userId: user.id } });
  if (!doctor) {
    doctor = await manager.save(
      manager.create(Doctor, {
        userId: user.id,
        tenantId: tenant.id,
        specialtyId: specialty.id,
        professionalTitle: 'Consultant Cardiologist',
        bmdcNumber: 'A-12345',
        biography:
          'Dr. Rahim Chowdhury provides preventive cardiology, hypertension care, and long-term follow-up in Bangla and English.',
        yearsExperience: 14,
        photoUrl: '/templates/cardiology/portrait.webp?v=20261219',
        qualifications: [
          { degree: 'MBBS', institution: 'Dhaka Medical College', year: '2008' },
          { degree: 'MD (Cardiology)', institution: 'NICVD', year: '2014' },
        ],
        languages: ['Bangla', 'English'],
        hospitalAffiliations: [
          {
            name: 'National Heart Foundation Hospital',
            role: 'Consultant',
            location: 'Dhaka',
          },
        ],
        verificationStatus: VerificationStatus.APPROVED,
        profileCompleteness: 90,
      }),
    );
  } else {
    doctor.specialtyId = specialty.id;
    doctor.professionalTitle =
      doctor.professionalTitle || 'Consultant Cardiologist';
    doctor.biography =
      'Dr. Rahim Chowdhury provides preventive cardiology, hypertension care, and long-term follow-up in Bangla and English.';
    doctor.photoUrl =
      doctor.photoUrl || '/templates/cardiology/portrait.webp?v=20261219';
    doctor.verificationStatus = VerificationStatus.APPROVED;
    doctor.yearsExperience = doctor.yearsExperience || 14;
    await manager.save(doctor);
  }

  const verification = await manager.findOne(DoctorVerification, {
    where: { doctorId: doctor.id },
  });
  if (!verification) {
    await manager.save(
      manager.create(DoctorVerification, {
        doctorId: doctor.id,
        status: VerificationStatus.APPROVED,
        notes: 'Seeded demo doctor',
        reviewedByUserId: null,
        reviewedAt: new Date(),
      }),
    );
  }

  const chamberSeeds = [
    {
      name: 'Dhanmondi chamber',
      address: 'Road 8, Dhanmondi, Dhaka · Floor 2, Room 205',
      mapsUrl: 'Road 8, Dhanmondi, Dhaka',
      phone: '+8801700000001',
      days: [6, 1, 3],
      openTime: '17:00:00',
      closeTime: '21:00:00',
    },
    {
      name: 'Uttara chamber',
      address: 'Road 7, Sector 4, Uttara, Dhaka · Floor 3, Room 302',
      mapsUrl: 'Road 7, Sector 4, Uttara, Dhaka',
      phone: '+8801700000002',
      days: [0, 2, 4],
      openTime: '16:00:00',
      closeTime: '19:00:00',
    },
  ];
  for (const seed of chamberSeeds) {
    let chamber = await manager.findOne(Chamber, {
      where: { doctorId: doctor.id, name: seed.name },
    });
    if (!chamber) {
      chamber = await manager.save(
        manager.create(Chamber, {
          doctorId: doctor.id,
          tenantId: tenant.id,
          name: seed.name,
          hospitalName: 'Rahim Cardiology',
          address: seed.address,
          city: 'Dhaka',
          mapsUrl: seed.mapsUrl,
          phone: seed.phone,
          consultationFee: '1500.00',
          appointmentDurationMinutes: 30,
          isActive: true,
        }),
      );
      for (const day of seed.days) {
        await manager.save(
          manager.create(ChamberSchedule, {
            chamberId: chamber.id,
            dayOfWeek: day,
            openTime: seed.openTime,
            closeTime: seed.closeTime,
            isClosed: false,
          }),
        );
      }
    } else if (chamber.address !== seed.address || !chamber.mapsUrl) {
      chamber.address = seed.address;
      chamber.mapsUrl = seed.mapsUrl;
      await manager.save(chamber);
    }
  }

  const serviceSeeds = [
    {
      title: 'Heart failure management',
      description: 'Personalized heart failure management with clear next steps.',
    },
    {
      title: 'Hypertension clinics',
      description: 'Personalized hypertension clinics with clear next steps.',
    },
    {
      title: 'Preventive cardiology',
      description: 'Personalized preventive cardiology with clear next steps.',
    },
  ];
  for (const [index, seed] of serviceSeeds.entries()) {
    const existing = await manager.findOne(DoctorService, {
      where: { doctorId: doctor.id, title: seed.title },
    });
    if (!existing) {
      await manager.save(
        manager.create(DoctorService, {
          doctorId: doctor.id,
          tenantId: tenant.id,
          title: seed.title,
          description: seed.description,
          price: '1500.00',
          sortOrder: index,
          isActive: true,
        }),
      );
    }
  }

  let website = await manager.findOne(Website, {
    where: { doctorId: doctor.id },
  });
  if (!website) {
    website = await manager.save(
      manager.create(Website, {
        tenantId: tenant.id,
        doctorId: doctor.id,
        templateId: template.id,
        name: 'Dr. Rahim Chowdhury',
        subdomain: 'ayesha-cardiology',
        status: WebsiteStatus.DRAFT,
        theme: template.theme,
        draftConfig: {
          theme: template.theme,
          sections: template.defaultSections,
          pages: template.defaultPages,
        },
        publishedConfig: null,
      }),
    );

    await manager.save(
      manager.create(WebsiteSettings, {
        websiteId: website.id,
        showBranding: true,
        locale: 'en',
        bilingualEnabled: true,
        phone: '+8801700000001',
        email: email,
      }),
    );

    const hostname = 'ayesha-cardiology.doctorsite.localhost';
    await manager.save(
      manager.create(WebsiteDomain, {
        websiteId: website.id,
        tenantId: tenant.id,
        hostname,
        type: DomainType.SUBDOMAIN,
        status: DomainStatus.VERIFIED,
        isPrimary: true,
        verificationToken: null,
        verifiedAt: new Date(),
        sslStatus: SslStatus.NONE,
      }),
    );

    const pages = template.defaultPages as Array<Record<string, unknown>>;
    const sections = template.defaultSections as Array<Record<string, unknown>>;
    const pageIdBySlug = new Map<string, string>();
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      const rawSlug = String(p.slug || `page-${i}`);
      const slug = rawSlug === '/' ? 'home' : rawSlug.replace(/^\//, '');
      const path = String(p.path || (slug === 'home' ? '/' : `/${slug}`));
      const page = await manager.save(
        manager.create(WebsitePage, {
          websiteId: website.id,
          title: String(p.title || slug),
          slug,
          path,
          isHome: Boolean(p.isHome) || slug === 'home' || path === '/',
          isPublished: true,
          showInNav: p.showInNav !== false,
          navOrder: Number(p.navOrder ?? i),
          seoTitle: (p.seoTitle as string) ?? null,
          seoDescription: (p.seoDescription as string) ?? null,
        }),
      );
      pageIdBySlug.set(slug, page.id);
      await manager.save(
        manager.create(WebsiteNavigation, {
          websiteId: website.id,
          label: String(p.title || slug),
          href: path,
          pageId: page.id,
          sortOrder: Number(p.navOrder ?? i),
          isExternal: false,
          isVisible: true,
        }),
      );
    }

    for (let i = 0; i < sections.length; i++) {
      const s = sections[i];
      await manager.save(
        manager.create(WebsiteSection, {
          websiteId: website.id,
          pageId: null,
          type: String(s.type || 'content'),
          sectionKey: String(s.sectionKey || `section-${i}`),
          enabled: s.enabled !== false,
          sortOrder: Number(s.sortOrder ?? i),
          data: (s.data as Record<string, unknown>) ?? {},
        }),
      );
    }
    console.log('Created demo doctor website');
  }

  const renameDemoDoctor = (value: unknown): unknown => {
    if (typeof value === 'string') {
      return value
        .replaceAll('Dr. Ayesha Rahman', 'Dr. Rahim Chowdhury')
        .replaceAll('Ayesha Rahman', 'Rahim Chowdhury')
        .replaceAll('Ayesha Cardiology', 'Rahim Cardiology')
        .replaceAll('ডা. আয়েশা রহমান', 'ডা. রহিম চৌধুরী')
        .replaceAll('আয়েশা রহমান', 'রহিম চৌধুরী');
    }
    if (Array.isArray(value)) return value.map(renameDemoDoctor);
    if (value && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value as Record<string, unknown>).map(([key, item]) => [
          key,
          renameDemoDoctor(item),
        ]),
      );
    }
    return value;
  };

  website.name = 'Dr. Rahim Chowdhury';
  website.draftConfig = renameDemoDoctor(website.draftConfig) as Record<string, unknown>;
  const existingSections = await manager.find(WebsiteSection, {
    where: { websiteId: website.id },
  });
  for (const section of existingSections) {
    section.data = renameDemoDoctor(section.data) as Record<string, unknown>;
    await manager.save(section);
  }
  const existingPages = await manager.find(WebsitePage, {
    where: { websiteId: website.id },
  });
  for (const page of existingPages) {
    page.title = String(renameDemoDoctor(page.title));
    page.seoTitle = page.seoTitle ? String(renameDemoDoctor(page.seoTitle)) : page.seoTitle;
    page.seoDescription = page.seoDescription
      ? String(renameDemoDoctor(page.seoDescription))
      : page.seoDescription;
    await manager.save(page);
  }
  const existingNavigation = await manager.find(WebsiteNavigation, {
    where: { websiteId: website.id },
  });
  for (const item of existingNavigation) {
    item.label = String(renameDemoDoctor(item.label));
    await manager.save(item);
  }
  const existingChambers = await manager.find(Chamber, {
    where: { doctorId: doctor.id },
  });
  for (const chamber of existingChambers) {
    if (chamber.hospitalName === 'Ayesha Cardiology') {
      chamber.hospitalName = 'Rahim Cardiology';
      await manager.save(chamber);
    }
  }

  const publishedPages = await manager.find(WebsitePage, {
    where: { websiteId: website.id },
  });
  const publishedSections = await manager.find(WebsiteSection, {
    where: { websiteId: website.id },
    order: { sortOrder: 'ASC' },
  });
  const navigation = await manager.find(WebsiteNavigation, {
    where: { websiteId: website.id },
    order: { sortOrder: 'ASC' },
  });
  const settings = await manager.findOne(WebsiteSettings, {
    where: { websiteId: website.id },
  });
  const publishedConfig = {
    theme: website.theme,
    draftConfig: website.draftConfig,
    pages: publishedPages,
    sections: publishedSections,
    navigation,
    settings,
    publishedAt: new Date().toISOString(),
  };
  website.status = WebsiteStatus.PUBLISHED;
  website.publishedAt = new Date();
  website.theme = template.theme;
  website.draftConfig = {
    ...(website.draftConfig || {}),
    theme: template.theme,
  };
  website.publishedConfig = {
    ...publishedConfig,
    theme: template.theme,
  };
  website.templateId = template.id;
  await manager.save(website);
  await manager.save(
    manager.create(WebsiteRevision, {
      websiteId: website.id,
      label: 'Seed publish',
      config: publishedConfig,
      createdByUserId: user.id,
    }),
  );
  console.log('Demo doctor website published at ayesha-cardiology.doctorsite.localhost');

  const professional = await manager.findOne(SubscriptionPlan, {
    where: { code: PlanCode.PROFESSIONAL },
  });
  if (professional) {
    const now = new Date();
    const periodEnd = new Date(now);
    periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    let subscription = await manager.findOne(Subscription, {
      where: { tenantId: tenant.id },
      order: { currentPeriodEnd: 'DESC' },
    });
    if (!subscription) {
      subscription = manager.create(Subscription, {
        tenantId: tenant.id,
        planId: professional.id,
        status: SubscriptionStatus.ACTIVE,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        cancelAt: null,
      });
    } else {
      subscription.planId = professional.id;
      subscription.status = SubscriptionStatus.ACTIVE;
      subscription.currentPeriodStart = now;
      subscription.currentPeriodEnd = periodEnd;
      subscription.cancelAt = null;
    }
    await manager.save(subscription);
    console.log('Demo doctor professional subscription is active');
  }
}

void run();
