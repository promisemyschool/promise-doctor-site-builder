import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { randomBytes } from 'crypto';
import { DataSource, Repository } from 'typeorm';
import { Website } from './entities/website.entity';
import { WebsiteDomain } from './entities/website-domain.entity';
import { WebsitePage } from './entities/website-page.entity';
import { WebsiteSection } from './entities/website-section.entity';
import { WebsiteNavigation } from './entities/website-navigation.entity';
import { WebsiteRevision } from './entities/website-revision.entity';
import { WebsiteSettings } from './entities/website-settings.entity';
import { Template } from '../templates/entities/template.entity';
import {
  DomainStatus,
  DomainType,
  SslStatus,
  WebsiteStatus,
} from './entities/website-status.enum';
import { TenantContextService } from '../../common/services/tenant-context.service';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { QUEUE_DOMAIN_VERIFY } from '../queues/queues.constants';
import type { DomainVerifyJobPayload } from '../queues/domain-verify.processor';
import {
  ApplyTemplateDto,
  CreateDomainDto,
  CreatePageDto,
  CreateWebsiteDto,
  UpdatePageDto,
  UpdateSectionsDto,
  UpdateThemeDto,
  UpdateWebsiteDto,
  VerifyDomainDto,
} from './dto/website.dto';
import { RedisService } from '../../redis/redis.service';

@Injectable()
export class WebsitesService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly tenantContext: TenantContextService,
    private readonly config: ConfigService,
    private readonly redis: RedisService,
    @InjectQueue(QUEUE_DOMAIN_VERIFY)
    private readonly domainVerifyQueue: Queue<DomainVerifyJobPayload>,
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
    @InjectRepository(WebsiteRevision)
    private readonly revisionsRepo: Repository<WebsiteRevision>,
    @InjectRepository(WebsiteSettings)
    private readonly settingsRepo: Repository<WebsiteSettings>,
    @InjectRepository(Template)
    private readonly templatesRepo: Repository<Template>,
  ) {}

  private async getOwnedWebsite(id: string, user: AuthUser) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const website = await this.websitesRepo.findOne({
      where: { id, tenantId: ctx.tenantId },
      relations: { template: true, settings: true },
    });
    if (!website) throw new NotFoundException('Website not found');
    return { website, ctx };
  }

  async list(user: AuthUser) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    return this.websitesRepo.find({
      where: { tenantId: ctx.tenantId },
      order: { createdAt: 'DESC' },
    });
  }

  async create(user: AuthUser, dto: CreateWebsiteDto) {
    const ctx = await this.tenantContext.requireDoctorTenant(user);
    const subdomain =
      dto.subdomain?.toLowerCase().replace(/[^a-z0-9-]/g, '') ||
      (await this.suggestSubdomain(dto.name));

    const existing = await this.websitesRepo.findOne({
      where: { subdomain },
    });
    if (existing) throw new ConflictException('Subdomain already taken');

    return this.dataSource.transaction(async (manager) => {
      let template: Template | null = null;
      if (dto.templateId) {
        template = await manager.findOne(Template, {
          where: { id: dto.templateId, isPublished: true },
        });
        if (!template) throw new BadRequestException('Invalid template');
      }

      const draftConfig = template
        ? {
            theme: template.theme,
            sections: template.defaultSections,
            pages: template.defaultPages,
          }
        : { theme: {}, sections: [], pages: [] };

      const website = await manager.save(
        manager.create(Website, {
          tenantId: ctx.tenantId,
          doctorId: ctx.doctorId,
          templateId: template?.id ?? null,
          name: dto.name,
          subdomain,
          status: WebsiteStatus.DRAFT,
          theme: (template?.theme as Record<string, unknown>) ?? {},
          draftConfig,
          publishedConfig: null,
        }),
      );

      await manager.save(
        manager.create(WebsiteSettings, {
          websiteId: website.id,
          showBranding: true,
          locale: 'en',
          bilingualEnabled: true,
        }),
      );

      const localDomain =
        this.config.get<string>('platform.localDomain') ||
        'doctorsite.localhost';
      const platformDomain =
        this.config.get<string>('platform.domain') || 'doctorsite.app';
      const hostname = `${subdomain}.${
        process.env.NODE_ENV === 'production' ? platformDomain : localDomain
      }`;

      await manager.save(
        manager.create(WebsiteDomain, {
          websiteId: website.id,
          tenantId: ctx.tenantId,
          hostname: hostname.toLowerCase(),
          type: DomainType.SUBDOMAIN,
          status: DomainStatus.VERIFIED,
          isPrimary: true,
          verificationToken: null,
          verifiedAt: new Date(),
          sslStatus: SslStatus.NONE,
        }),
      );

      if (template) {
        await this.applyTemplatePages(
          manager,
          website.id,
          template.defaultPages as Array<Record<string, unknown>>,
          template.defaultSections as Array<Record<string, unknown>>,
        );
      } else {
        const home = await manager.save(
          manager.create(WebsitePage, {
            websiteId: website.id,
            title: 'Home',
            slug: 'home',
            path: '/',
            isHome: true,
            isPublished: true,
            showInNav: true,
            navOrder: 0,
          }),
        );
        await manager.save(
          manager.create(WebsiteNavigation, {
            websiteId: website.id,
            label: 'Home',
            href: '/',
            pageId: home.id,
            sortOrder: 0,
            isExternal: false,
            isVisible: true,
          }),
        );
      }

      return manager.findOneOrFail(Website, {
        where: { id: website.id },
        relations: { settings: true, domains: true },
      });
    });
  }

  private async suggestSubdomain(name: string) {
    const base = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 40);
    let candidate = base || 'clinic';
    let i = 0;
    while (await this.websitesRepo.findOne({ where: { subdomain: candidate } })) {
      i += 1;
      candidate = `${base}-${i}`;
    }
    return candidate;
  }

  private async applyTemplatePages(
    manager: DataSource['manager'],
    websiteId: string,
    pages: Array<Record<string, unknown>>,
    sections: Array<Record<string, unknown>>,
  ) {
    const pageIdBySlug = new Map<string, string>();
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      const rawSlug = String(p.slug || `page-${i}`);
      const slug = rawSlug === '/' ? 'home' : rawSlug.replace(/^\//, '');
      const path = String(
        p.path || (slug === 'home' ? '/' : `/${slug}`),
      );
      const page = await manager.save(
        manager.create(WebsitePage, {
          websiteId,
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
          websiteId,
          label: String(p.title || slug),
          href: String(p.path || `/${slug === 'home' ? '' : slug}`),
          pageId: page.id,
          sortOrder: Number(p.navOrder ?? i),
          isExternal: false,
          isVisible: true,
        }),
      );
    }

    for (let i = 0; i < sections.length; i++) {
      const s = sections[i];
      const pageSlug = s.pageSlug ? String(s.pageSlug) : null;
      await manager.save(
        manager.create(WebsiteSection, {
          websiteId,
          pageId: pageSlug ? pageIdBySlug.get(pageSlug) ?? null : null,
          type: String(s.type || 'content'),
          sectionKey: String(s.sectionKey || `section-${i}`),
          enabled: s.enabled !== false,
          sortOrder: Number(s.sortOrder ?? i),
          data: (s.data as Record<string, unknown>) ?? {},
        }),
      );
    }
  }

  async getOne(user: AuthUser, id: string) {
    const { website } = await this.getOwnedWebsite(id, user);
    const [pages, sections, domains, navigation] = await Promise.all([
      this.pagesRepo.find({
        where: { websiteId: id },
        order: { navOrder: 'ASC' },
      }),
      this.sectionsRepo.find({
        where: { websiteId: id },
        order: { sortOrder: 'ASC' },
      }),
      this.domainsRepo.find({ where: { websiteId: id } }),
      this.navRepo.find({
        where: { websiteId: id },
        order: { sortOrder: 'ASC' },
      }),
    ]);
    return { ...website, pages, sections, domains, navigation };
  }

  async update(user: AuthUser, id: string, dto: UpdateWebsiteDto) {
    const { website } = await this.getOwnedWebsite(id, user);
    if (dto.name !== undefined) website.name = dto.name;
    if (dto.subdomain !== undefined) {
      const subdomain = dto.subdomain.toLowerCase().replace(/[^a-z0-9-]/g, '');
      const clash = await this.websitesRepo.findOne({ where: { subdomain } });
      if (clash && clash.id !== id) {
        throw new ConflictException('Subdomain already taken');
      }
      website.subdomain = subdomain;
    }
    return this.websitesRepo.save(website);
  }

  async applyTemplate(user: AuthUser, id: string, dto: ApplyTemplateDto) {
    const { website } = await this.getOwnedWebsite(id, user);
    const template = await this.templatesRepo.findOne({
      where: { id: dto.templateId, isPublished: true },
    });
    if (!template) throw new BadRequestException('Invalid template');

    // Apply template look without wiping doctor content entities
    const theme = {
      ...((template.theme as Record<string, unknown>) || {}),
      layoutStyle:
        (template.theme as { layoutStyle?: string } | null)?.layoutStyle ||
        'split-hero',
    };
    website.templateId = template.id;
    website.template = template;
    website.theme = theme;
    website.draftConfig = {
      ...(website.draftConfig ?? {}),
      theme,
      sections: template.defaultSections,
      pages: template.defaultPages,
      appliedAt: new Date().toISOString(),
    };

    // Upsert pages/sections from template if website has none yet
    const pageCount = await this.pagesRepo.count({ where: { websiteId: id } });
    if (pageCount === 0) {
      await this.dataSource.transaction(async (manager) => {
        await this.applyTemplatePages(
          manager,
          id,
          template.defaultPages as Array<Record<string, unknown>>,
          template.defaultSections as Array<Record<string, unknown>>,
        );
      });
    }

    return this.websitesRepo.save(website);
  }

  async getTheme(user: AuthUser, id: string) {
    const { website } = await this.getOwnedWebsite(id, user);
    return { theme: website.theme };
  }

  async updateTheme(user: AuthUser, id: string, dto: UpdateThemeDto) {
    const { website } = await this.getOwnedWebsite(id, user);
    website.theme = dto.theme;
    website.draftConfig = { ...(website.draftConfig ?? {}), theme: dto.theme };
    return this.websitesRepo.save(website);
  }

  async listPages(user: AuthUser, id: string) {
    await this.getOwnedWebsite(id, user);
    return this.pagesRepo.find({
      where: { websiteId: id },
      order: { navOrder: 'ASC' },
    });
  }

  async createPage(user: AuthUser, id: string, dto: CreatePageDto) {
    await this.getOwnedWebsite(id, user);
    const existing = await this.pagesRepo.findOne({
      where: { websiteId: id, slug: dto.slug },
    });
    if (existing) throw new ConflictException('Page slug already exists');

    return this.pagesRepo.save(
      this.pagesRepo.create({
        websiteId: id,
        title: dto.title,
        slug: dto.slug,
        path: dto.path ?? `/${dto.slug === 'home' ? '' : dto.slug}`,
        isHome: dto.isHome ?? false,
        isPublished: dto.isPublished ?? true,
        showInNav: dto.showInNav ?? true,
        navOrder: dto.navOrder ?? 0,
        seoTitle: dto.seoTitle ?? null,
        seoDescription: dto.seoDescription ?? null,
      }),
    );
  }

  async updatePage(
    user: AuthUser,
    id: string,
    pageId: string,
    dto: UpdatePageDto,
  ) {
    await this.getOwnedWebsite(id, user);
    const page = await this.pagesRepo.findOne({
      where: { id: pageId, websiteId: id },
    });
    if (!page) throw new NotFoundException('Page not found');
    Object.assign(page, {
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
      ...(dto.path !== undefined ? { path: dto.path } : {}),
      ...(dto.isHome !== undefined ? { isHome: dto.isHome } : {}),
      ...(dto.isPublished !== undefined
        ? { isPublished: dto.isPublished }
        : {}),
      ...(dto.showInNav !== undefined ? { showInNav: dto.showInNav } : {}),
      ...(dto.navOrder !== undefined ? { navOrder: dto.navOrder } : {}),
      ...(dto.seoTitle !== undefined ? { seoTitle: dto.seoTitle } : {}),
      ...(dto.seoDescription !== undefined
        ? { seoDescription: dto.seoDescription }
        : {}),
      ...(dto.ogImage !== undefined ? { ogImage: dto.ogImage } : {}),
      ...(dto.featuredImageUrl !== undefined
        ? { featuredImageUrl: dto.featuredImageUrl }
        : {}),
    });
    return this.pagesRepo.save(page);
  }

  async deletePage(user: AuthUser, id: string, pageId: string) {
    await this.getOwnedWebsite(id, user);
    const page = await this.pagesRepo.findOne({
      where: { id: pageId, websiteId: id },
    });
    if (!page) throw new NotFoundException('Page not found');
    await this.pagesRepo.softRemove(page);
    return { deleted: true };
  }

  async getSections(user: AuthUser, id: string) {
    await this.getOwnedWebsite(id, user);
    return this.sectionsRepo.find({
      where: { websiteId: id },
      order: { sortOrder: 'ASC' },
    });
  }

  async updateSections(user: AuthUser, id: string, dto: UpdateSectionsDto) {
    await this.getOwnedWebsite(id, user);
    const updated = [];
    for (const item of dto.sections) {
      const section = await this.sectionsRepo.findOne({
        where: { id: item.id, websiteId: id },
      });
      if (!section) continue;
      if (item.enabled !== undefined) section.enabled = item.enabled;
      if (item.sortOrder !== undefined) section.sortOrder = item.sortOrder;
      if (item.data !== undefined) section.data = item.data;
      updated.push(await this.sectionsRepo.save(section));
    }
    return updated;
  }

  async publish(user: AuthUser, id: string) {
    const { website, ctx } = await this.getOwnedWebsite(id, user);

    return this.dataSource.transaction(async (manager) => {
      const pages = await manager.find(WebsitePage, {
        where: { websiteId: id },
      });
      const sections = await manager.find(WebsiteSection, {
        where: { websiteId: id },
        order: { sortOrder: 'ASC' },
      });
      const navigation = await manager.find(WebsiteNavigation, {
        where: { websiteId: id },
        order: { sortOrder: 'ASC' },
      });
      const settings = await manager.findOne(WebsiteSettings, {
        where: { websiteId: id },
      });

      const publishedConfig = {
        theme: website.theme,
        draftConfig: website.draftConfig,
        pages,
        sections,
        navigation,
        settings,
        publishedAt: new Date().toISOString(),
      };

      website.publishedConfig = publishedConfig;
      website.status = WebsiteStatus.PUBLISHED;
      website.publishedAt = new Date();
      await manager.save(website);

      await manager.save(
        manager.create(WebsiteRevision, {
          websiteId: id,
          label: `Publish ${new Date().toISOString()}`,
          config: publishedConfig,
          createdByUserId: user.id,
        }),
      );

      // Ensure subdomain domain is VERIFIED
      if (website.subdomain) {
        const localDomain =
          this.config.get<string>('platform.localDomain') ||
          'doctorsite.localhost';
        const platformDomain =
          this.config.get<string>('platform.domain') || 'doctorsite.app';
        const hostname = `${website.subdomain}.${
          process.env.NODE_ENV === 'production' ? platformDomain : localDomain
        }`.toLowerCase();

        let domain = await manager.findOne(WebsiteDomain, {
          where: { websiteId: id, hostname },
        });
        if (!domain) {
          domain = manager.create(WebsiteDomain, {
            websiteId: id,
            tenantId: ctx.tenantId,
            hostname,
            type: DomainType.SUBDOMAIN,
            status: DomainStatus.VERIFIED,
            isPrimary: true,
            verifiedAt: new Date(),
            sslStatus: SslStatus.NONE,
          });
        } else {
          domain.status = DomainStatus.VERIFIED;
          domain.verifiedAt = domain.verifiedAt ?? new Date();
        }
        await manager.save(domain);
      }

      await this.invalidateSiteCache(id);
      return website;
    });
  }

  async unpublish(user: AuthUser, id: string) {
    const { website } = await this.getOwnedWebsite(id, user);
    website.status = WebsiteStatus.UNPUBLISHED;
    await this.websitesRepo.save(website);
    await this.invalidateSiteCache(id);
    return website;
  }

  async listRevisions(user: AuthUser, id: string) {
    await this.getOwnedWebsite(id, user);
    return this.revisionsRepo.find({
      where: { websiteId: id },
      order: { createdAt: 'DESC' },
    });
  }

  async restoreRevision(user: AuthUser, id: string, revId: string) {
    const { website } = await this.getOwnedWebsite(id, user);
    const revision = await this.revisionsRepo.findOne({
      where: { id: revId, websiteId: id },
    });
    if (!revision) throw new NotFoundException('Revision not found');

    const config = revision.config;
    website.draftConfig = config;
    if (config.theme && typeof config.theme === 'object') {
      website.theme = config.theme as Record<string, unknown>;
    }
    return this.websitesRepo.save(website);
  }

  async listDomains(user: AuthUser, id: string) {
    await this.getOwnedWebsite(id, user);
    return this.domainsRepo.find({ where: { websiteId: id } });
  }

  async addDomain(user: AuthUser, id: string, dto: CreateDomainDto) {
    const { website, ctx } = await this.getOwnedWebsite(id, user);
    const hostname = dto.hostname.toLowerCase().trim();
    const existing = await this.domainsRepo.findOne({ where: { hostname } });
    if (existing) throw new ConflictException('Hostname already registered');

    const token = randomBytes(16).toString('hex');
    const domain = await this.domainsRepo.save(
      this.domainsRepo.create({
        websiteId: website.id,
        tenantId: ctx.tenantId,
        hostname,
        type: dto.type === 'SUBDOMAIN' ? DomainType.SUBDOMAIN : DomainType.CUSTOM,
        status: DomainStatus.PENDING,
        isPrimary: false,
        verificationToken: token,
        sslStatus: SslStatus.NONE,
      }),
    );

    await this.domainVerifyQueue.add('verify', {
      domainId: domain.id,
      hostname,
      token,
    });

    return domain;
  }

  async verifyDomain(
    user: AuthUser,
    id: string,
    domainId: string,
    dto: VerifyDomainDto,
  ) {
    await this.getOwnedWebsite(id, user);
    const domain = await this.domainsRepo.findOne({
      where: { id: domainId, websiteId: id },
    });
    if (!domain) throw new NotFoundException('Domain not found');

    if (
      !domain.verificationToken ||
      dto.token !== domain.verificationToken
    ) {
      domain.status = DomainStatus.FAILED;
      await this.domainsRepo.save(domain);
      throw new BadRequestException('Verification token mismatch');
    }

    domain.status = DomainStatus.VERIFIED;
    domain.verifiedAt = new Date();
    domain.sslStatus = SslStatus.PENDING;
    await this.domainsRepo.save(domain);
    await this.invalidateSiteCache(id);
    return domain;
  }

  async setPrimaryDomain(user: AuthUser, id: string, domainId: string) {
    await this.getOwnedWebsite(id, user);
    const domain = await this.domainsRepo.findOne({
      where: { id: domainId, websiteId: id },
    });
    if (!domain) throw new NotFoundException('Domain not found');
    if (domain.status !== DomainStatus.VERIFIED) {
      throw new BadRequestException('Only verified domains can be primary');
    }

    await this.domainsRepo.update(
      { websiteId: id },
      { isPrimary: false },
    );
    domain.isPrimary = true;
    return this.domainsRepo.save(domain);
  }

  async adminListWebsites() {
    return this.websitesRepo.find({
      relations: { tenant: true, doctor: true },
      order: { createdAt: 'DESC' },
      take: 200,
    });
  }

  async adminListDomains() {
    return this.domainsRepo.find({
      order: { createdAt: 'DESC' },
      take: 200,
    });
  }

  private async invalidateSiteCache(websiteId: string) {
    const domains = await this.domainsRepo.find({ where: { websiteId } });
    for (const d of domains) {
      try {
        await this.redis.del(`site:host:${d.hostname}`);
      } catch {
        // ignore cache errors
      }
    }
  }
}
