import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Website } from '../websites/entities/website.entity';
import { WebsiteDomain } from '../websites/entities/website-domain.entity';
import { WebsitePage } from '../websites/entities/website-page.entity';
import { WebsiteSection } from '../websites/entities/website-section.entity';
import { WebsiteNavigation } from '../websites/entities/website-navigation.entity';
import { WebsiteSettings } from '../websites/entities/website-settings.entity';
import { Doctor } from '../doctors/entities/doctor.entity';
import { DoctorService } from '../doctor-services/entities/doctor-service.entity';
import { Chamber } from '../chambers/entities/chamber.entity';
import { Testimonial } from '../testimonials/entities/testimonial.entity';
import { BlogPost } from '../blog/entities/blog-post.entity';
import { Inquiry } from '../inquiries/entities/inquiry.entity';
import { AuditLog } from '../audit/entities/audit-log.entity';
import {
  DomainStatus,
  DomainType,
  SslStatus,
  WebsiteStatus,
} from '../websites/entities/website-status.enum';
import { BlogPostStatus } from '../blog/entities/blog-status.enum';
import { RedisService } from '../../redis/redis.service';
import { AnalyticsService } from '../analytics/analytics.service';
import { ContactDto } from './dto/public.dto';
import { isGoogleMapsKey } from '@doctorsite/template-engine/server';
import { decryptSecret } from '../../common/crypto/secret-box';

type PublishedSnapshot = {
  name?: string;
  templateId?: string;
  theme: Website['theme'];
  pages: WebsitePage[];
  sections: WebsiteSection[];
  navigation: WebsiteNavigation[];
  settings: (WebsiteSettings & { mapsApiKey?: string }) | null;
};

@Injectable()
export class PublicService {
  constructor(
    private readonly redis: RedisService,
    private readonly analytics: AnalyticsService,
    private readonly config: ConfigService,
    @InjectRepository(Website)
    private readonly websitesRepo: Repository<Website>,
    @InjectRepository(WebsiteDomain)
    private readonly domainsRepo: Repository<WebsiteDomain>,
    @InjectRepository(WebsitePage)
    private readonly pagesRepo: Repository<WebsitePage>,
    @InjectRepository(WebsiteSection)
    private readonly sectionsRepo: Repository<WebsiteSection>,
    @InjectRepository(WebsiteNavigation)
    private readonly navRepo: Repository<WebsiteNavigation>,
    @InjectRepository(WebsiteSettings)
    private readonly settingsRepo: Repository<WebsiteSettings>,
    @InjectRepository(Doctor)
    private readonly doctorsRepo: Repository<Doctor>,
    @InjectRepository(DoctorService)
    private readonly servicesRepo: Repository<DoctorService>,
    @InjectRepository(Chamber)
    private readonly chambersRepo: Repository<Chamber>,
    @InjectRepository(Testimonial)
    private readonly testimonialsRepo: Repository<Testimonial>,
    @InjectRepository(BlogPost)
    private readonly postsRepo: Repository<BlogPost>,
    @InjectRepository(Inquiry)
    private readonly inquiriesRepo: Repository<Inquiry>,
    @InjectRepository(AuditLog)
    private readonly auditRepo: Repository<AuditLog>,
  ) {}

  private resolveMapsApiKey(encrypted: string | null | undefined) {
    const fallback = this.config.get<string>('maps.apiKey') || null;
    if (!encrypted) return fallback;
    const secret =
      this.config.get<string>('security.dataEncryptionKey') ||
      this.config.get<string>('jwt.accessSecret') ||
      '';
    try {
      const key = decryptSecret(encrypted, secret);
      // The key is sent to every visitor, so never pass on a value that is not one.
      return isGoogleMapsKey(key) ? key : fallback;
    } catch {
      return fallback;
    }
  }

  private platformSubdomain(host: string): string | null {
    const suffixes = [
      this.config.get<string>('platform.domain') || 'doctorpages.site',
      'doctorpages.site',
      'doctorsite.app',
      this.config.get<string>('platform.localDomain') || 'doctorsite.localhost',
    ];
    for (const suffix of suffixes) {
      const normalizedSuffix = suffix.toLowerCase();
      if (!host.endsWith(`.${normalizedSuffix}`)) continue;
      const sub = host.slice(0, -(normalizedSuffix.length + 1));
      if (!sub || sub.includes('.') || sub === 'www' || sub === 'app') return null;
      return sub;
    }
    return null;
  }

  private async findPublishedByPlatformSubdomain(host: string) {
    const subdomain = this.platformSubdomain(host);
    if (!subdomain) return null;
    return this.websitesRepo.findOne({
      where: { subdomain, status: WebsiteStatus.PUBLISHED },
    });
  }

  /**
   * Canonical custom domain for SEO: a verified custom domain with active SSL,
   * preferring the one marked primary. Null means the platform subdomain is canonical.
   */
  private async findPrimaryCustomHost(websiteId: string): Promise<string | null> {
    const domains = await this.domainsRepo.find({
      where: {
        websiteId,
        type: DomainType.CUSTOM,
        status: DomainStatus.VERIFIED,
        sslStatus: SslStatus.ACTIVE,
      },
      order: { createdAt: 'ASC' },
    });
    const chosen = domains.find((d) => d.isPrimary) ?? domains[0];
    return chosen ? this.normalizeHost(chosen.hostname) : null;
  }

  private normalizeHost(host: string): string {
    return host
      .toLowerCase()
      .trim()
      .replace(/^https?:\/\//, '')
      .split('/')[0]
      .split(':')[0];
  }

  async resolveByHost(host: string) {
    const normalized = this.normalizeHost(host);
    const cacheKey = `site:host:${normalized}`;

    try {
      const cached = await this.redis.get(cacheKey);
      if (cached) return JSON.parse(cached);
    } catch {
      // cache miss / redis down
    }

    const domain = await this.domainsRepo.findOne({
      where: {
        hostname: normalized,
        status: DomainStatus.VERIFIED,
      },
    });

    const website = domain
      ? await this.websitesRepo.findOne({
          where: {
            id: domain.websiteId,
            status: WebsiteStatus.PUBLISHED,
          },
        })
      : await this.findPublishedByPlatformSubdomain(normalized);
    if (!website) throw new NotFoundException('Site not found for host');

    const payload = await this.loadPublishedPayload(website.id);
    try {
      await this.redis.set(cacheKey, JSON.stringify(payload), 300);
    } catch {
      // ignore
    }
    return payload;
  }

  private async loadPublishedPayload(websiteId: string) {
    const payloadKey = `site:payload:${websiteId}`;
    try {
      const cached = await this.redis.get(payloadKey);
      if (cached) return JSON.parse(cached);
    } catch {
      // cache miss / redis down
    }

    const payload = await this.buildPublishedPayload(websiteId);
    try {
      await this.redis.set(payloadKey, JSON.stringify(payload), 300);
    } catch {
      // ignore
    }
    return payload;
  }

  private async buildPublishedPayload(websiteId: string) {
    const website = await this.websitesRepo.findOneOrFail({
      where: { id: websiteId },
      relations: { template: true },
    });

    const snapshot = website.publishedConfig as unknown as PublishedSnapshot | null;
    if (!snapshot || !Array.isArray(snapshot.pages) || !Array.isArray(snapshot.sections)) {
      throw new NotFoundException('Published website content not found');
    }
    const pages = snapshot.pages.filter((page) => page.isPublished);
    const allSections = snapshot.sections;
    const navigation = (snapshot.navigation || []).filter((item) => item.isVisible);
    const settings = snapshot.settings;
    const [
      doctor,
      services,
      chambers,
      testimonials,
      recentPosts,
    ] = await Promise.all([
      this.doctorsRepo.findOne({
        where: { id: website.doctorId },
        relations: { specialty: true, user: true },
      }),
      this.servicesRepo.find({
        where: { doctorId: website.doctorId, isActive: true },
        order: { sortOrder: 'ASC' },
      }),
      this.chambersRepo.find({
        where: { doctorId: website.doctorId, isActive: true },
        relations: { schedules: true },
        order: { createdAt: 'ASC' },
      }),
      this.testimonialsRepo.find({
        where: {
          doctorId: website.doctorId,
          isPublished: true,
          consentConfirmed: true,
        },
        order: { sortOrder: 'ASC' },
      }),
      this.postsRepo.find({
        where: { websiteId, status: BlogPostStatus.PUBLISHED },
        order: { publishedAt: 'DESC' },
        take: 5,
      }),
    ]);

    // The site fills in types it has never seen, so tell it which are switched off.
    const sections = allSections.filter((section) => section.enabled);
    const shownTypes = new Set(sections.map((section) => section.type));
    const hiddenSectionTypes = [
      ...new Set(allSections.map((section) => section.type)),
    ].filter((type) => !shownTypes.has(type));

    const measurementId = await this.analytics.measurementIdForWebsite(
      website.id,
    );
    const primaryHost = await this.findPrimaryCustomHost(website.id);

    return {
      website: {
        id: website.id,
        name: snapshot.name || doctor?.user?.fullName || 'Doctor website',
        subdomain: website.subdomain,
        templateId: snapshot.templateId || null,
        template: website.template && snapshot.templateId === website.templateId
          ? { id: website.template.id, slug: website.template.slug }
          : null,
        theme: snapshot.theme,
        publishedAt: website.publishedAt,
        primaryHost,
      },
      analytics: {
        measurementId,
      },
      doctor: doctor
        ? {
            id: doctor.id,
            professionalTitle: doctor.professionalTitle,
            biography: doctor.biography,
            yearsExperience: doctor.yearsExperience,
            photoUrl: doctor.photoUrl,
            subspecialty: doctor.subspecialty,
            qualifications: doctor.qualifications,
            languages: doctor.languages,
            hospitalAffiliations: doctor.hospitalAffiliations,
            awards: doctor.awards,
            socialLinks: doctor.socialLinks,
            specialty: doctor.specialty
              ? {
                  id: doctor.specialty.id,
                  name: doctor.specialty.name,
                  slug: doctor.specialty.slug,
                }
              : null,
            fullName: doctor.user?.fullName ?? null,
          }
        : null,
      pages,
      sections,
      hiddenSectionTypes,
      navigation,
      settings: settings
        ? {
            whatsappNumber: settings.whatsappNumber,
            whatsappEnabled: settings.whatsappEnabled,
            mapsEnabled: settings.mapsEnabled !== false,
            mapsApiKey: settings.mapsApiKey || this.resolveMapsApiKey(null),
            phone: settings.phone,
            email: settings.email,
            showBranding: settings.showBranding,
            logoUrl: settings.logoUrl,
            faviconUrl: settings.faviconUrl,
            locale: settings.locale,
            bilingualEnabled: settings.bilingualEnabled,
            customCss: settings.customCss,
          }
        : {
            mapsEnabled: true,
            mapsApiKey: this.resolveMapsApiKey(null),
          },
      services,
      chambers,
      testimonials,
      recentPosts,
    };
  }

  async getPage(websiteId: string, slug?: string) {
    const cacheKey = `site:page:${websiteId}:${slug || '_home'}`;
    try {
      const cached = await this.redis.get(cacheKey);
      if (cached) return JSON.parse(cached);
    } catch {
      // cache miss / redis down
    }

    const website = await this.websitesRepo.findOne({
      where: { id: websiteId, status: WebsiteStatus.PUBLISHED },
    });
    if (!website) throw new NotFoundException('Website not found');

    const snapshot = website.publishedConfig as unknown as PublishedSnapshot | null;
    if (!snapshot || !Array.isArray(snapshot.pages) || !Array.isArray(snapshot.sections)) {
      throw new NotFoundException('Published website content not found');
    }
    const page = snapshot.pages.find((item) =>
      item.isPublished && (slug ? item.slug === slug : item.isHome),
    );

    if (!page) throw new NotFoundException('Page not found');

    const sections = snapshot.sections.filter(
      (section) => section.enabled && (!section.pageId || section.pageId === page.id),
    );

    const payload = { page, sections, theme: snapshot.theme };
    try {
      await this.redis.set(cacheKey, JSON.stringify(payload), 300);
    } catch {
      // ignore
    }
    return payload;
  }

  async contact(websiteId: string, dto: ContactDto) {
    const website = await this.websitesRepo.findOne({
      where: { id: websiteId, status: WebsiteStatus.PUBLISHED },
    });
    if (!website) throw new NotFoundException('Website not found');

    const inquiry = await this.inquiriesRepo.save(
      this.inquiriesRepo.create({
        tenantId: website.tenantId,
        websiteId,
        name: dto.name,
        email: dto.email ?? null,
        phone: dto.phone ?? null,
        message: dto.message,
      }),
    );

    await this.auditRepo.save(
      this.auditRepo.create({
        actorUserId: null,
        tenantId: website.tenantId,
        action: 'public.contact',
        resource: 'inquiry',
        resourceId: inquiry.id,
        metadata: { name: dto.name, email: dto.email ?? null },
        ip: null,
      }),
    );

    return { ok: true, id: inquiry.id };
  }
}
