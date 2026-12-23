/**
 * Create a doctor's account, profile and website from src/database/doctors/<name>.json.
 *
 *   pnpm --filter @doctorsite/api import-doctor <name>             # create an unpublished draft
 *   pnpm --filter @doctorsite/api import-doctor <name> --publish   # create if needed, then publish
 *   pnpm --filter @doctorsite/api import-doctor <name> --update    # replace the site's text and photo, keep its status
 *
 * --update overwrites edits made to the profile, chambers and sections in the dashboard.
 *
 * Only runs against a database on this same machine, so a .env pointing at a
 * remote server cannot be written to by accident. On the server, run it there.
 *
 * Put the doctor's photo beside the JSON file as <name>.webp, .jpg or .png.
 *
 * The account has no phone, email or usable password until one is added, so
 * nobody can sign in to it. Verification stays PENDING for an admin to review.
 */
import 'reflect-metadata';
import { randomBytes, randomUUID } from 'node:crypto';
import { chownSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import * as bcrypt from 'bcrypt';
import { SimpleConsoleLogger, type EntityManager } from 'typeorm';
import { normalizeSectionType, validateSectionData } from '@doctorsite/template-engine/server';
import { AppDataSource } from '../data-source';
import { AuditLog } from '../../modules/audit/entities/audit-log.entity';
import { Chamber } from '../../modules/chambers/entities/chamber.entity';
import { ChamberSchedule } from '../../modules/chambers/entities/chamber-schedule.entity';
import { Doctor } from '../../modules/doctors/entities/doctor.entity';
import { DoctorVerification } from '../../modules/doctors/entities/doctor-verification.entity';
import { VerificationStatus } from '../../modules/doctors/entities/verification-status.enum';
import { MediaAsset } from '../../modules/media/entities/media-asset.entity';
import { Role } from '../../modules/roles/entities/role.entity';
import { UserRole } from '../../modules/roles/entities/user-role.entity';
import { Specialty } from '../../modules/specialties/entities/specialty.entity';
import { Template } from '../../modules/templates/entities/template.entity';
import { TenantMember, TenantMemberRole } from '../../modules/tenants/entities/tenant-member.entity';
import { Tenant, TenantStatus } from '../../modules/tenants/entities/tenant.entity';
import { User } from '../../modules/users/entities/user.entity';
import { WebsiteDomain } from '../../modules/websites/entities/website-domain.entity';
import { WebsiteNavigation } from '../../modules/websites/entities/website-navigation.entity';
import { WebsitePage } from '../../modules/websites/entities/website-page.entity';
import { WebsiteRevision } from '../../modules/websites/entities/website-revision.entity';
import { WebsiteSection } from '../../modules/websites/entities/website-section.entity';
import { WebsiteSettings } from '../../modules/websites/entities/website-settings.entity';
import {
  DomainStatus,
  DomainType,
  SslStatus,
  WebsiteStatus,
} from '../../modules/websites/entities/website-status.enum';
import { Website } from '../../modules/websites/entities/website.entity';

type Json = Record<string, unknown>;
type DoctorFile = {
  source: string;
  subdomain: string;
  template: string;
  specialty: string;
  clinicName: string;
  doctor: Pick<
    Doctor,
    | 'professionalTitle'
    | 'bmdcNumber'
    | 'yearsExperience'
    | 'biography'
    | 'qualifications'
    | 'languages'
    | 'hospitalAffiliations'
  > & { fullName: string };
  chambers: Array<
    Pick<Chamber, 'name' | 'hospitalName' | 'address' | 'city' | 'mapsUrl' | 'phone'> & {
      days: number[];
      openTime: string;
      closeTime: string;
    }
  >;
  seo: Record<string, { title: string; description?: string }>;
  /** Sections to show. Every other type in the template is stored switched off and empty. */
  sections: Record<string, Json>;
};

const DOCTORS_DIR = join(__dirname, '../doctors');
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

function assertLocalDatabase() {
  const host = process.env.DATABASE_URL
    ? new URL(process.env.DATABASE_URL).hostname
    : process.env.DATABASE_HOST || 'localhost';
  if (!LOCAL_HOSTS.has(host)) {
    throw new Error(`DATABASE_HOST is ${host}. This script only writes to a database on this machine.`);
  }
}

/** Same address the upload endpoint would store (see MediaService.publicUrl). */
function apiUrl() {
  const url = (process.env.API_URL || 'http://localhost:4000').replace(/\/$/, '');
  if (process.env.NODE_ENV === 'production' && !url.startsWith('https://')) {
    throw new Error('Set API_URL to the public https:// address first; the photo link uses it.');
  }
  return url;
}

function siteHostname(subdomain: string) {
  const domain =
    process.env.NODE_ENV === 'production'
      ? process.env.PLATFORM_DOMAIN || 'doctorpages.site'
      : process.env.PLATFORM_LOCAL_DOMAIN || 'doctorsite.localhost';
  return `${subdomain}.${domain}`.toLowerCase();
}

function withPhoto(value: unknown, url: string): unknown {
  if (value === '{{photo}}') return url;
  if (Array.isArray(value)) return value.map((item) => withPhoto(item, url));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withPhoto(v, url)]));
  }
  return value;
}

/** Stops without a real photo: the site would otherwise show a stock doctor's face. */
function loadPhoto(name: string) {
  const path = ['webp', 'jpg', 'jpeg', 'png']
    .map((ext) => join(DOCTORS_DIR, `${name}.${ext}`))
    .find((file) => existsSync(file));
  if (!path) throw new Error(`No photo. Save the doctor's photo as src/database/doctors/${name}.webp, .jpg or .png.`);
  const data = readFileSync(path);
  if (data.length > 5 * 1024 * 1024) throw new Error('The photo must be 5 MB or smaller.');
  if (data.toString('latin1', 0, 4) === 'RIFF' && data.toString('latin1', 8, 12) === 'WEBP') {
    return { data, ext: 'webp', mime: 'image/webp' };
  }
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return { data, ext: 'jpg', mime: 'image/jpeg' };
  if (data.toString('latin1', 1, 4) === 'PNG') return { data, ext: 'png', mime: 'image/png' };
  throw new Error(`${path} is not a WebP, JPG or PNG image.`);
}
type Photo = ReturnType<typeof loadPhoto>;

/** Writes the photo where the API serves uploads from, owned like the uploads folder. */
function storePhoto(websiteId: string, file: string, data: Buffer) {
  const root = resolve(process.env.UPLOAD_ROOT || 'uploads');
  mkdirSync(root, { recursive: true });
  const dir = join(root, 'sites', websiteId);
  mkdirSync(dir, { recursive: true });
  const path = join(dir, file);
  writeFileSync(path, data);
  const { uid, gid } = statSync(root);
  if (process.getuid?.() === 0) {
    for (const target of [dirname(dir), dir, path]) chownSync(target, uid, gid);
  }
  return dir;
}

async function createDraft(manager: EntityManager, input: DoctorFile, photo: Photo, websiteId: string, photoFile: string) {
  const [specialty, role, template] = await Promise.all([
    manager.findOneByOrFail(Specialty, { slug: input.specialty, isActive: true }),
    manager.findOneByOrFail(Role, { code: 'DOCTOR_OWNER' }),
    manager.findOneByOrFail(Template, { slug: input.template, isPublished: true }),
  ]);
  if (await manager.findOneBy(Tenant, { slug: input.subdomain })) {
    throw new Error(`Tenant "${input.subdomain}" already exists without a website; check it by hand.`);
  }
  const photoUrl = `${apiUrl()}/v1/media/sites/${websiteId}/${photoFile}`;
  const sections = withPhoto(input.sections, photoUrl) as Record<string, Json>;

  const { fullName, ...profile } = input.doctor;
  const user = await manager.save(
    manager.create(User, {
      email: null,
      phone: null,
      passwordHash: await bcrypt.hash(randomBytes(32).toString('hex'), 12),
      fullName,
      isActive: true,
    }),
  );
  const tenant = await manager.save(
    manager.create(Tenant, { name: input.clinicName, slug: input.subdomain, status: TenantStatus.PENDING }),
  );
  await manager.save(
    manager.create(TenantMember, { tenantId: tenant.id, userId: user.id, role: TenantMemberRole.OWNER }),
  );
  await manager.save(manager.create(UserRole, { userId: user.id, roleId: role.id }));

  const doctor = await manager.save(
    manager.create(Doctor, {
      ...profile,
      userId: user.id,
      tenantId: tenant.id,
      specialtyId: specialty.id,
      photoUrl,
      verificationStatus: VerificationStatus.PENDING,
    }),
  );
  await manager.save(
    manager.create(DoctorVerification, {
      doctorId: doctor.id,
      status: VerificationStatus.PENDING,
      notes: `Imported from ${input.source}`,
    }),
  );

  for (const { days, openTime, closeTime, ...chamber } of input.chambers) {
    const saved = await manager.save(
      manager.create(Chamber, { ...chamber, doctorId: doctor.id, tenantId: tenant.id, isActive: true }),
    );
    await manager.save(
      days.map((dayOfWeek) =>
        manager.create(ChamberSchedule, { chamberId: saved.id, dayOfWeek, openTime, closeTime, isClosed: false }),
      ),
    );
  }

  // Pages and sections: the template supplies order and layout, never its sample text.
  const pages = (template.defaultPages as Json[]).map((page, i) => {
    const slug = String(page.slug);
    return {
      title: String(page.title),
      slug,
      path: String(page.path),
      isHome: page.isHome === true,
      navOrder: Number(page.navOrder ?? i),
      showInNav: page.showInNav !== false,
      seoTitle: input.seo[slug]?.title ?? `${String(page.title)} · ${fullName}`,
      seoDescription: input.seo[slug]?.description ?? null,
    };
  });
  const defaults = template.defaultSections as Json[];
  const unknown = Object.keys(sections).filter((type) => !defaults.some((s) => s.type === type));
  if (unknown.length) throw new Error(`Not in template ${input.template}: ${unknown.join(', ')}`);
  const siteSections = defaults.map((section, i) => {
    const type = String(section.type);
    const data = sections[type];
    if (data) {
      if (!normalizeSectionType(type)) throw new Error(`Unknown section type ${type}`);
      const check = validateSectionData(type, data);
      if (!check.ok) throw new Error(`${type}: ${check.errors.join('; ')}`);
    }
    return {
      type,
      sectionKey: String(section.sectionKey || type),
      enabled: Boolean(data),
      sortOrder: Number(section.sortOrder ?? i),
      data: data ?? { items: [] },
    };
  });

  const website = await manager.save(
    manager.create(Website, {
      id: websiteId,
      tenantId: tenant.id,
      doctorId: doctor.id,
      templateId: template.id,
      name: fullName,
      subdomain: input.subdomain,
      status: WebsiteStatus.DRAFT,
      theme: template.theme,
      draftConfig: { theme: template.theme, sections: siteSections, pages },
      publishedConfig: null,
    }),
  );
  await manager.save(
    manager.create(WebsiteSettings, {
      websiteId,
      showBranding: true,
      locale: 'en',
      bilingualEnabled: true,
      phone: input.chambers[0]?.phone ?? null,
    }),
  );
  for (const page of pages) {
    const saved = await manager.save(manager.create(WebsitePage, { ...page, websiteId, isPublished: true }));
    await manager.save(
      manager.create(WebsiteNavigation, {
        websiteId,
        label: page.title,
        href: page.path,
        pageId: saved.id,
        sortOrder: page.navOrder,
        isExternal: false,
        isVisible: true,
      }),
    );
  }
  await manager.save(siteSections.map((s) => manager.create(WebsiteSection, { ...s, websiteId, pageId: null })));
  await manager.save(
    manager.create(MediaAsset, {
      tenantId: tenant.id,
      websiteId,
      url: photoUrl,
      key: `sites/${websiteId}/${photoFile}`,
      mimeType: photo.mime,
      size: photo.data.length,
      alt: fullName,
      createdByUserId: user.id,
    }),
  );
  await manager.save(
    manager.create(AuditLog, {
      actorUserId: null,
      tenantId: tenant.id,
      action: 'doctor.import',
      resource: 'doctor',
      resourceId: doctor.id,
      metadata: { source: input.source },
      ip: null,
    }),
  );
  return website;
}

/** Replaces profile, chamber details, section content and photo. Account, schedules and bookings stay. */
async function updateSite(manager: EntityManager, input: DoctorFile, photo: Photo, website: Website, photoFile: string) {
  const photoUrl = `${apiUrl()}/v1/media/sites/${website.id}/${photoFile}`;
  const sections = withPhoto(input.sections, photoUrl) as Record<string, Json>;
  const { fullName, ...profile } = input.doctor;
  const doctor = await manager.findOneByOrFail(Doctor, { id: website.doctorId });
  await manager.save(Object.assign(doctor, profile, { photoUrl }));

  for (const { days: _days, openTime: _open, closeTime: _close, ...chamber } of input.chambers) {
    const found = await manager.findOneBy(Chamber, { doctorId: doctor.id, name: chamber.name });
    if (!found) throw new Error(`Chamber "${chamber.name}" is not on the site; add it in the dashboard.`);
    await manager.save(Object.assign(found, chamber));
  }

  const rows = await manager.find(WebsiteSection, { where: { websiteId: website.id }, order: { sortOrder: 'ASC' } });
  const missing = Object.keys(sections).filter((type) => !rows.some((row) => row.type === type));
  if (missing.length) throw new Error(`Sections not on the site: ${missing.join(', ')}`);
  for (const row of rows) {
    const data = sections[row.type];
    if (!data) continue;
    const check = validateSectionData(row.type, data);
    if (!check.ok) throw new Error(`${row.type}: ${check.errors.join('; ')}`);
    row.data = data;
    row.enabled = true;
  }
  await manager.save(rows);
  website.draftConfig = {
    ...website.draftConfig,
    sections: rows.map(({ type, sectionKey, enabled, sortOrder, data }) => ({ type, sectionKey, enabled, sortOrder, data })),
  };
  await manager.save(website);
  await manager.save(
    manager.create(MediaAsset, {
      tenantId: website.tenantId,
      websiteId: website.id,
      url: photoUrl,
      key: `sites/${website.id}/${photoFile}`,
      mimeType: photo.mime,
      size: photo.data.length,
      alt: fullName,
      createdByUserId: doctor.userId,
    }),
  );
  await manager.save(
    manager.create(AuditLog, {
      actorUserId: null,
      tenantId: website.tenantId,
      action: 'doctor.import_update',
      resource: 'doctor',
      resourceId: doctor.id,
      metadata: { source: input.source },
      ip: null,
    }),
  );
}

/** Mirrors WebsitesService.publish. The domain row is what gets the subdomain its certificate. */
async function publish(manager: EntityManager, website: Website) {
  const where = { websiteId: website.id };
  const pages = await manager.findBy(WebsitePage, where);
  const sections = await manager.find(WebsiteSection, { where, order: { sortOrder: 'ASC' } });
  const navigation = await manager.find(WebsiteNavigation, { where, order: { sortOrder: 'ASC' } });
  const settings = await manager.findOneByOrFail(WebsiteSettings, where);
  const { mapsApiKeyEnc: _mapsApiKeyEnc, ...publicSettings } = settings;
  const config = {
    theme: website.theme,
    draftConfig: website.draftConfig,
    pages,
    sections,
    navigation,
    settings: publicSettings,
    publishedAt: new Date().toISOString(),
  };
  website.publishedConfig = config;
  website.status = WebsiteStatus.PUBLISHED;
  website.publishedAt = new Date();
  await manager.save(website);
  await manager.save(
    manager.create(WebsiteRevision, { websiteId: website.id, label: 'Import publish', config, createdByUserId: null }),
  );
  await manager.update(Tenant, { id: website.tenantId }, { status: TenantStatus.ACTIVE });

  const hostname = siteHostname(String(website.subdomain));
  if (!(await manager.findOneBy(WebsiteDomain, { hostname }))) {
    await manager.save(
      manager.create(WebsiteDomain, {
        websiteId: website.id,
        tenantId: website.tenantId,
        hostname,
        type: DomainType.SUBDOMAIN,
        status: DomainStatus.VERIFIED,
        isPrimary: true,
        verifiedAt: new Date(),
        sslStatus: SslStatus.NONE,
      }),
    );
  }
  return hostname;
}

async function main() {
  const [name, ...flags] = process.argv.slice(2);
  if (!name || !/^[a-z0-9-]+$/.test(name) || flags.length > 1 || flags.some((f) => f !== '--publish' && f !== '--update')) {
    throw new Error('Usage: import-doctor <name> [--publish | --update]');
  }
  // Development query logs would print every row, including the password hash.
  AppDataSource.logger = new SimpleConsoleLogger(false);
  assertLocalDatabase();
  const input = JSON.parse(readFileSync(join(DOCTORS_DIR, `${name}.json`), 'utf8')) as DoctorFile;
  const photo = loadPhoto(name);

  await AppDataSource.initialize();
  let newDir: string | null = null;
  let newFile: string | null = null;
  try {
    const message = await AppDataSource.transaction(async (manager) => {
      let website = await manager.findOneBy(Website, { subdomain: input.subdomain });
      const existed = Boolean(website);
      if (flags.includes('--update')) {
        if (!website) throw new Error(`${input.subdomain} does not exist yet.`);
        const file = `${randomUUID()}.${photo.ext}`;
        await updateSite(manager, input, photo, website, file);
        newFile = join(storePhoto(website.id, file, photo.data), file);
        if (website.status === WebsiteStatus.PUBLISHED) await publish(manager, website);
        return `Updated ${input.subdomain} (${website.status}). The public site can take 5 minutes to change.`;
      }
      if (!website) {
        const id = randomUUID();
        const file = `${randomUUID()}.${photo.ext}`;
        website = await createDraft(manager, input, photo, id, file);
        newDir = storePhoto(id, file, photo.data);
      }
      if (!flags.includes('--publish')) {
        return existed
          ? `${input.subdomain} already exists; nothing changed.`
          : `Draft created for ${input.doctor.fullName} (${website.id}). Not published.`;
      }
      if (website.status === WebsiteStatus.PUBLISHED) return `${input.subdomain} is already published.`;
      return `Published at ${await publish(manager, website)}`;
    });
    console.log(message);
  } catch (err) {
    if (newFile) rmSync(newFile, { force: true });
    if (newDir) rmSync(newDir, { recursive: true, force: true });
    throw err;
  } finally {
    await AppDataSource.destroy();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
