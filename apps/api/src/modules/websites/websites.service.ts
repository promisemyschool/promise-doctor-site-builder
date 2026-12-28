import { promises as dns } from 'dns';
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
import {
  isGoogleMapsKey,
  MAPS_KEY_PROBLEM,
  normalizeSectionType,
  validateSectionData,
  validateTheme,
} from '@doctorsite/template-engine/server';
import { randomBytes } from 'crypto';
import { DataSource, Not, Repository } from 'typeorm';
import { Website } from './entities/website.entity';
import { WebsiteDomain } from './entities/website-domain.entity';
import { WebsitePage } from './entities/website-page.entity';
import { WebsiteSection } from './entities/website-section.entity';
import { WebsiteNavigation } from './entities/website-navigation.entity';
import { WebsiteRevision } from './entities/website-revision.entity';
import { WebsiteSettings } from './entities/website-settings.entity';
import { Chamber } from '../chambers/entities/chamber.entity';
import { Template } from '../templates/entities/template.entity';
import { decryptSecret, encryptSecret } from '../../common/crypto/secret-box';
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
  SaveDraftDto,
  ApplyTemplateDto,
  CreateDomainDto,
  CreatePageDto,
  CreateWebsiteDto,
  UpdatePageDto,
  UpdateSectionsDto,
  UpdateSettingsDto,
  UpdateThemeDto,
  UpdateWebsiteDto,
} from './dto/website.dto';
import { RedisService } from '../../redis/redis.service';
import { BillingService } from '../billing/billing.service';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value: string) {
  return UUID_RE.test(value);
}

const EXTRA_SECTION_FALLBACKS: Array<{
  type: string;
  enabled: boolean;
  data: Record<string, unknown>;
}> = [
  {
    type: 'videos',
    enabled: true,
    data: {
      title: 'Patient guidance',
      description: 'Short explainers on common conditions, in plain language.',
      channelUrl: 'https://www.youtube.com/',
      items: [
        {
          title:
            'Gallbladder stones: delaying surgery can lead to pancreatitis',
          youtubeUrl: 'https://www.youtube.com/watch?v=VMUdhjy8jmw',
          category: 'Guide',
          duration: '3:05',
        },
        {
          title: 'Fatty liver, the silent killer many people ignore',
          youtubeUrl: 'https://www.youtube.com/watch?v=Hff0_5L4NjM',
          category: 'Guide',
          duration: '4:37',
        },
      ],
    },
  },
  {
    type: 'patient-guides',
    enabled: true,
    data: {
      title: 'Answers before your appointment',
      description:
        'Plain-language guides to common conditions and what to expect at a visit.',
      items: [
        {
          title: 'Understanding warning signs',
          category: 'Guide',
          excerpt:
            'What patients usually notice first, and when a consultation is useful.',
          slug: 'warning-signs',
          content:
            'This guide explains common warning signs, what to bring to a consultation, and which symptoms need urgent care. It is educational and does not replace a clinical assessment.',
        },
        {
          title: 'Preparing for your first visit',
          category: 'Visit',
          excerpt: 'Records, medicines, and questions to bring to the chamber.',
          slug: 'first-visit',
          content:
            'Bring previous prescriptions, recent reports, a list of current medicines, and the questions you want answered. Arrive a little early so the chamber can confirm your serial.',
        },
        {
          title: 'After the consultation',
          category: 'Follow-up',
          excerpt: 'How follow-up, reports, and serial booking usually work.',
          slug: 'after-visit',
          content:
            'Follow the written plan, keep reports for the next visit, and call the chamber serial number if symptoms change before the review date.',
        },
      ],
    },
  },
  {
    type: 'social-platforms',
    enabled: true,
    data: {
      title: 'Connect Online',
      description: 'Find updates, information, and direct platform access.',
      items: [
        {
          platform: 'Facebook',
          url: 'https://www.facebook.com/',
          label: 'Facebook',
        },
        {
          platform: 'YouTube',
          url: 'https://www.youtube.com/',
          label: 'YouTube',
        },
        {
          platform: 'Instagram',
          url: 'https://www.instagram.com/',
          label: 'Instagram',
        },
        {
          platform: 'LinkedIn',
          url: 'https://www.linkedin.com/',
          label: 'LinkedIn',
        },
      ],
    },
  },
];

@Injectable()
export class WebsitesService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly tenantContext: TenantContextService,
    private readonly config: ConfigService,
    private readonly redis: RedisService,
    private readonly billingService: BillingService,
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

  async requireOwnedWebsite(id: string, user: AuthUser) {
    return this.getOwnedWebsite(id, user);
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
    while (
      await this.websitesRepo.findOne({ where: { subdomain: candidate } })
    ) {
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
      const path = String(p.path || (slug === 'home' ? '/' : `/${slug}`));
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
          pageId: pageSlug ? (pageIdBySlug.get(pageSlug) ?? null) : null,
          type: String(s.type || 'content'),
          sectionKey: String(s.sectionKey || `section-${i}`),
          enabled: s.enabled !== false,
          sortOrder: Number(s.sortOrder ?? i),
          data: (s.data as Record<string, unknown>) ?? {},
        }),
      );
    }
  }

  private encryptionSecret() {
    return (
      this.config.get<string>('security.dataEncryptionKey') ||
      this.config.get<string>('jwt.accessSecret') ||
      ''
    );
  }

  presentSettings(settings: WebsiteSettings | null | undefined) {
    if (!settings) return null;
    let mapsApiKey = '';
    if (settings.mapsApiKeyEnc) {
      try {
        mapsApiKey = decryptSecret(
          settings.mapsApiKeyEnc,
          this.encryptionSecret(),
        );
      } catch {
        mapsApiKey = '';
      }
    }
    // Older saves could hold an autofilled password; treat those as no key.
    if (!isGoogleMapsKey(mapsApiKey)) mapsApiKey = '';
    const { mapsApiKeyEnc: _mapsApiKeyEnc, ...rest } = settings;
    return {
      ...rest,
      mapsEnabled: settings.mapsEnabled !== false,
      hasMapsApiKey: Boolean(mapsApiKey),
      mapsApiKey,
      defaultMapsKeyConfigured: Boolean(this.config.get<string>('maps.apiKey')),
    };
  }

  async getOne(user: AuthUser, id: string) {
    const { website } = await this.getOwnedWebsite(id, user);
    await this.ensureMissingSections(website);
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
    return {
      ...website,
      settings: this.presentSettings(website.settings),
      pages,
      sections,
      domains,
      navigation,
    };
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
    const saved = await this.websitesRepo.save(website);
    await this.invalidateSiteCache(id);
    return saved;
  }

  async applyTemplate(user: AuthUser, id: string, dto: ApplyTemplateDto) {
    const { website } = await this.getOwnedWebsite(id, user);
    const template = await this.templatesRepo.findOne({
      where: { id: dto.templateId, isPublished: true },
    });
    if (!template) throw new BadRequestException('Invalid template');

    // Apply template look without wiping doctor content entities
    const theme = {
      ...(template.theme || {}),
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

    const saved = await this.websitesRepo.save(website);
    await this.invalidateSiteCache(id);
    return saved;
  }

  async getTheme(user: AuthUser, id: string) {
    const { website } = await this.getOwnedWebsite(id, user);
    return { theme: website.theme };
  }

  async saveDraft(user: AuthUser, id: string, dto: SaveDraftDto) {
    await this.getOwnedWebsite(id, user);
    this.assertValid(validateTheme(dto.theme), 'Invalid theme');

    await this.dataSource.transaction(async (manager) => {
      const website = await manager.findOne(Website, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!website) throw new NotFoundException('Website not found');
      website.name = dto.name;
      website.theme = dto.theme;
      website.draftConfig = { ...website.draftConfig, theme: dto.theme };

      const settings = await manager.findOne(WebsiteSettings, { where: { websiteId: id } })
        || manager.create(WebsiteSettings, { websiteId: id, analytics: null });
      this.applySettings(settings, dto.settings);
      await manager.save(settings);

      for (const item of dto.sections) {
        let section = item.id && isUuid(item.id)
          ? await manager.findOne(WebsiteSection, { where: { id: item.id, websiteId: id } })
          : null;
        if (!section && item.type) {
          section = await manager.findOne(WebsiteSection, { where: { websiteId: id, type: item.type } });
        }
        if (!section) {
          if (!item.type || !normalizeSectionType(item.type)) {
            throw new BadRequestException('Unknown section type');
          }
          section = manager.create(WebsiteSection, {
            websiteId: id, type: item.type, sectionKey: item.type,
          });
        }
        if (item.data !== undefined && normalizeSectionType(section.type)) {
          this.assertValid(validateSectionData(section.type, item.data), 'Invalid section data');
        }
        if (item.data !== undefined) section.data = item.data;
        if (item.enabled !== undefined) section.enabled = item.enabled;
        if (item.sortOrder !== undefined) section.sortOrder = item.sortOrder;
        await manager.save(section);
      }

      for (const { id: pageId, ...patch } of dto.pages) {
        const page = await manager.findOne(WebsitePage, { where: { id: pageId, websiteId: id } });
        if (!page) throw new NotFoundException('Page not found');
        Object.assign(page, patch);
        await manager.save(page);
        let nav = await manager.findOne(WebsiteNavigation, { where: { websiteId: id, pageId } });
        if (!nav && page.showInNav) {
          nav = manager.create(WebsiteNavigation, { websiteId: id, pageId, isExternal: false });
        }
        if (nav) {
          nav.label = page.title;
          nav.href = page.path;
          nav.sortOrder = page.navOrder;
          nav.isVisible = page.showInNav && page.isPublished;
          await manager.save(nav);
        }
      }

      for (const item of dto.chambers) {
        const chamber = await manager.findOne(Chamber, {
          where: { id: item.id, doctorId: website.doctorId },
        });
        if (!chamber) throw new NotFoundException('Chamber not found');
        chamber.mapsUrl = item.mapsUrl || null;
        await manager.save(chamber);
      }
      await manager.save(website);
    });
    await this.invalidateSiteCache(id);
    return { saved: true };
  }

  async updateTheme(user: AuthUser, id: string, dto: UpdateThemeDto) {
    const { website } = await this.getOwnedWebsite(id, user);
    this.assertValid(validateTheme(dto.theme), 'Invalid theme');
    website.theme = dto.theme;
    website.draftConfig = { ...(website.draftConfig ?? {}), theme: dto.theme };
    const saved = await this.websitesRepo.save(website);
    await this.invalidateSiteCache(id);
    return saved;
  }

  private async loadSettingsEntity(user: AuthUser, id: string) {
    const { website } = await this.getOwnedWebsite(id, user);
    if (website.settings) return website.settings;
    return this.settingsRepo.save(
      this.settingsRepo.create({ websiteId: id, analytics: null }),
    );
  }

  async getSettings(user: AuthUser, id: string) {
    return this.presentSettings(await this.loadSettingsEntity(user, id));
  }

  private applySettings(settings: WebsiteSettings, dto: UpdateSettingsDto) {
    if (dto.whatsappNumber !== undefined) {
      settings.whatsappNumber = dto.whatsappNumber || null;
    }
    if (dto.whatsappEnabled !== undefined) {
      settings.whatsappEnabled = dto.whatsappEnabled;
    }
    if (dto.phone !== undefined) settings.phone = dto.phone || null;
    if (dto.email !== undefined) settings.email = dto.email || null;
    if (dto.showBranding !== undefined)
      settings.showBranding = dto.showBranding;
    if (dto.locale !== undefined) settings.locale = dto.locale;
    if (dto.bilingualEnabled !== undefined) {
      settings.bilingualEnabled = dto.bilingualEnabled;
    }
    if (dto.mapsEnabled !== undefined) {
      settings.mapsEnabled = dto.mapsEnabled;
    }
    if (dto.mapsApiKey !== undefined) {
      const trimmed = dto.mapsApiKey.trim();
      if (trimmed && !isGoogleMapsKey(trimmed)) {
        throw new BadRequestException(MAPS_KEY_PROBLEM);
      }
      settings.mapsApiKeyEnc = trimmed
        ? encryptSecret(trimmed, this.encryptionSecret())
        : null;
    }
    if (dto.logoUrl !== undefined) settings.logoUrl = dto.logoUrl || null;
    if (dto.faviconUrl !== undefined) {
      settings.faviconUrl = dto.faviconUrl || null;
    }
  }

  async updateSettings(user: AuthUser, id: string, dto: UpdateSettingsDto) {
    const settings = await this.loadSettingsEntity(user, id);
    this.applySettings(settings, dto);
    const saved = await this.settingsRepo.save(settings);
    await this.invalidateSiteCache(id);
    return this.presentSettings(saved);
  }

  async listPages(user: AuthUser, id: string) {
    await this.getOwnedWebsite(id, user);
    return this.pagesRepo.find({
      where: { websiteId: id },
      order: { navOrder: 'ASC' },
    });
  }

  private normalizePageSlug(raw: string) {
    return raw
      .toLowerCase()
      .trim()
      .replace(/^\//, '')
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  private assertCustomPageSlug(slug: string) {
    const reserved = new Set([
      'home',
      'about',
      'services',
      'contact',
      'blog',
      'preview',
      'dashboard',
    ]);
    if (!slug) throw new BadRequestException('Page slug is required');
    if (reserved.has(slug)) {
      throw new BadRequestException('That page slug is reserved');
    }
  }

  async createPage(user: AuthUser, id: string, dto: CreatePageDto) {
    await this.getOwnedWebsite(id, user);
    const slug = this.normalizePageSlug(dto.slug);
    this.assertCustomPageSlug(slug);
    const existing = await this.pagesRepo.findOne({
      where: { websiteId: id, slug },
    });
    if (existing) throw new ConflictException('Page slug already exists');

    const pageCount = await this.pagesRepo.count({ where: { websiteId: id } });
    const path = dto.path?.trim() || `/${slug}`;
    const saved = await this.pagesRepo.save(
      this.pagesRepo.create({
        websiteId: id,
        title: dto.title,
        slug,
        path: path.startsWith('/') ? path : `/${path}`,
        isHome: false,
        isPublished: dto.isPublished ?? true,
        showInNav: dto.showInNav ?? true,
        navOrder: dto.navOrder ?? pageCount,
        seoTitle: dto.seoTitle ?? null,
        seoDescription: dto.seoDescription ?? null,
        heading: dto.heading ?? dto.title,
        content: dto.content ?? null,
      }),
    );
    await this.navRepo.save(
      this.navRepo.create({
        websiteId: id,
        label: saved.title,
        href: saved.path,
        pageId: saved.id,
        sortOrder: saved.navOrder,
        isExternal: false,
        isVisible: saved.showInNav && saved.isPublished,
      }),
    );
    await this.invalidateSiteCache(id);
    return saved;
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
      ...(dto.heading !== undefined ? { heading: dto.heading } : {}),
      ...(dto.content !== undefined ? { content: dto.content } : {}),
    });
    const saved = await this.pagesRepo.save(page);
    const nav = await this.navRepo.findOne({
      where: { websiteId: id, pageId },
    });
    if (nav) {
      nav.label = saved.title;
      nav.href = saved.path;
      nav.sortOrder = saved.navOrder;
      nav.isVisible = saved.showInNav && saved.isPublished;
      await this.navRepo.save(nav);
    } else if (saved.showInNav) {
      await this.navRepo.save(
        this.navRepo.create({
          websiteId: id,
          label: saved.title,
          href: saved.path,
          pageId: saved.id,
          sortOrder: saved.navOrder,
          isExternal: false,
          isVisible: saved.isPublished,
        }),
      );
    }
    await this.invalidateSiteCache(id);
    return saved;
  }

  async deletePage(user: AuthUser, id: string, pageId: string) {
    await this.getOwnedWebsite(id, user);
    const page = await this.pagesRepo.findOne({
      where: { id: pageId, websiteId: id },
    });
    if (!page) throw new NotFoundException('Page not found');
    if (page.isHome)
      throw new BadRequestException('The home page cannot be deleted');
    await this.navRepo.delete({ websiteId: id, pageId });
    await this.pagesRepo.softRemove(page);
    await this.invalidateSiteCache(id);
    return { deleted: true };
  }

  async getSections(user: AuthUser, id: string) {
    const { website } = await this.getOwnedWebsite(id, user);
    await this.ensureMissingSections(website);
    return this.sectionsRepo.find({
      where: { websiteId: id },
      order: { sortOrder: 'ASC' },
    });
  }

  private async ensureMissingSections(website: Website) {
    const template = website.templateId
      ? await this.templatesRepo.findOne({
          where: { id: website.templateId },
        })
      : null;
    const defaults = Array.isArray(template?.defaultSections)
      ? (template?.defaultSections as Array<Record<string, unknown>>)
      : [];
    const existing = await this.sectionsRepo.find({
      where: { websiteId: website.id },
    });
    const types = new Set(existing.map((section) => section.type));
    let sortOrder = existing.reduce(
      (max, section) => Math.max(max, section.sortOrder),
      -1,
    );
    const pending = [
      ...defaults,
      ...EXTRA_SECTION_FALLBACKS.filter(
        (item) =>
          !defaults.some((entry) => String(entry.type || '') === item.type),
      ),
    ];
    for (const item of pending) {
      const type = String(item.type || '');
      if (!type || types.has(type)) continue;
      sortOrder += 1;
      await this.sectionsRepo.save(
        this.sectionsRepo.create({
          websiteId: website.id,
          type,
          sectionKey: String(
            ('sectionKey' in item && item.sectionKey) ||
              ('id' in item && item.id) ||
              type,
          ),
          enabled: item.enabled !== false,
          sortOrder,
          data: (item.data as Record<string, unknown>) ?? {},
        }),
      );
      types.add(type);
    }
    const current = await this.sectionsRepo.find({
      where: { websiteId: website.id },
    });
    for (const fallback of EXTRA_SECTION_FALLBACKS) {
      const section = current.find((item) => item.type === fallback.type);
      if (!section) continue;
      const items = section.data?.items;
      if (Array.isArray(items) && items.length > 0) continue;
      const source =
        defaults.find((item) => String(item.type || '') === fallback.type)
          ?.data || fallback.data;
      section.data = {
        ...fallback.data,
        ...(typeof source === 'object' && source
          ? (source as Record<string, unknown>)
          : {}),
        items: Array.isArray((source as Record<string, unknown>)?.items)
          ? (source as Record<string, unknown>).items
          : fallback.data.items,
      };
      await this.sectionsRepo.save(section);
    }
    const qualifications =
      current.find((section) => section.type === 'qualifications') ||
      existing.find((section) => section.type === 'qualifications');
    if (qualifications) {
      const data = { ...(qualifications.data || {}) };
      let changed = false;
      if (!data.title || data.title === 'Qualifications') {
        data.title = 'Educational Background & Achievements';
        changed = true;
      }
      if (!Array.isArray(data.achievements) || data.achievements.length === 0) {
        const fallback = defaults.find(
          (item) => item.type === 'qualifications',
        );
        const achievements = (
          fallback?.data as Record<string, unknown> | undefined
        )?.achievements;
        if (Array.isArray(achievements) && achievements.length) {
          data.achievements = achievements;
          changed = true;
        }
      }
      if (changed) {
        qualifications.data = data;
        await this.sectionsRepo.save(qualifications);
      }
    }
  }

  /** Rejects the request with the first few problems instead of storing bad data. */
  private assertValid(
    result: { ok: boolean; errors: string[] },
    message: string,
  ) {
    if (result.ok) return;
    throw new BadRequestException({
      message: `${message}: ${result.errors.slice(0, 5).join('; ')}`,
      errors: result.errors,
    });
  }

  async updateSections(user: AuthUser, id: string, dto: UpdateSectionsDto) {
    const { website } = await this.getOwnedWebsite(id, user);
    await this.ensureMissingSections(website);
    const pending: WebsiteSection[] = [];
    for (const item of dto.sections) {
      let section =
        item.id && isUuid(item.id)
          ? await this.sectionsRepo.findOne({
              where: { id: item.id, websiteId: id },
            })
          : null;
      if (!section && item.type) {
        section = await this.sectionsRepo.findOne({
          where: { websiteId: id, type: item.type },
        });
      }
      if (!section && item.type) {
        section = this.sectionsRepo.create({
          websiteId: id,
          type: item.type,
          sectionKey: item.type,
          enabled: item.enabled !== false,
          sortOrder: item.sortOrder ?? 0,
          data: item.data ?? {},
        });
      }
      if (!section) continue;
      if (item.enabled !== undefined) section.enabled = item.enabled;
      if (item.sortOrder !== undefined) section.sortOrder = item.sortOrder;
      if (item.data !== undefined) {
        // A new section must have a known type; existing ones keep whatever they were stored as.
        if (!section.id && !normalizeSectionType(section.type)) {
          throw new BadRequestException(`Unknown section type "${section.type}"`);
        }
        if (normalizeSectionType(section.type)) {
          this.assertValid(
            validateSectionData(section.type, item.data),
            'Invalid section data',
          );
        }
        section.data = item.data;
      }
      pending.push(section);
    }
    // Everything checked out: only now write, so a bad section can't leave the rest half-saved.
    for (const section of pending) await this.sectionsRepo.save(section);
    await this.invalidateSiteCache(id);
    return this.sectionsRepo.find({
      where: { websiteId: id },
      order: { sortOrder: 'ASC' },
    });
  }

  async publish(user: AuthUser, id: string) {
    await this.billingService.assertCanPublish(user);
    const { website: ownedWebsite, ctx } = await this.getOwnedWebsite(id, user);
    await this.ensureMissingSections(ownedWebsite);

    const published = await this.dataSource.transaction(async (manager) => {
      const website = await manager.findOne(Website, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!website) throw new NotFoundException('Website not found');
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
        name: website.name,
        templateId: website.templateId,
        theme: website.theme,
        draftConfig: website.draftConfig,
        pages,
        sections,
        navigation,
        settings: this.presentSettings(settings),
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

      return website;
    });
    await this.invalidateSiteCache(id);
    return published;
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
    const saved = await this.websitesRepo.save(website);
    await this.invalidateSiteCache(id);
    return saved;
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
        type:
          dto.type === 'SUBDOMAIN' ? DomainType.SUBDOMAIN : DomainType.CUSTOM,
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

  /**
   * Real ownership check: the doctor must publish a TXT record
   * `_doctorpages.<hostname>` containing the token, and the hostname must
   * point at our server (A/AAAA to PUBLIC_SERVER_IPS, or CNAME to the
   * platform domain) so the SSL certificate can be issued.
   */
  async verifyDomain(user: AuthUser, id: string, domainId: string) {
    await this.getOwnedWebsite(id, user);
    const domain = await this.domainsRepo.findOne({
      where: { id: domainId, websiteId: id },
    });
    if (!domain) throw new NotFoundException('Domain not found');
    if (domain.status === DomainStatus.VERIFIED) return domain;
    if (!domain.verificationToken) {
      throw new BadRequestException('Domain has no verification token');
    }

    const txtName = `_doctorpages.${domain.hostname}`;
    let txt: string[] = [];
    try {
      txt = (await dns.resolveTxt(txtName)).map((parts) => parts.join(''));
    } catch {
      txt = [];
    }
    if (!txt.some((v) => v.trim() === domain.verificationToken)) {
      domain.status = DomainStatus.FAILED;
      await this.domainsRepo.save(domain);
      throw new BadRequestException(
        `TXT record not found yet. Add a TXT record named ${txtName} with value ${domain.verificationToken}. DNS changes can take up to an hour.`,
      );
    }

    const pointing = await this.hostnamePointsToUs(domain.hostname);
    if (!pointing.ok) {
      domain.status = DomainStatus.FAILED;
      await this.domainsRepo.save(domain);
      throw new BadRequestException(pointing.message);
    }

    domain.status = DomainStatus.VERIFIED;
    domain.verifiedAt = new Date();
    domain.sslStatus = SslStatus.PENDING;
    domain.sslLastError = null;
    await this.domainsRepo.save(domain);
    await this.invalidateSiteCache(id);
    return domain;
  }

  private async hostnamePointsToUs(
    hostname: string,
  ): Promise<{ ok: boolean; message: string }> {
    const serverIps = this.config.get<string[]>('ssl.serverIps') ?? [];
    const platformDomain = (
      this.config.get<string>('platform.domain') || ''
    ).toLowerCase();
    try {
      const cnames = await dns.resolveCname(hostname);
      if (
        cnames.some((c) => {
          const v = c.toLowerCase().replace(/\.$/, '');
          return v === platformDomain || v.endsWith(`.${platformDomain}`);
        })
      ) {
        return { ok: true, message: '' };
      }
    } catch {
      // no CNAME: fall through to A/AAAA
    }
    if (serverIps.length === 0) return { ok: true, message: '' };
    const addrs: string[] = [];
    for (const fn of [dns.resolve4, dns.resolve6]) {
      try {
        addrs.push(...(await fn(hostname)));
      } catch {
        // ignore
      }
    }
    if (addrs.some((a) => serverIps.includes(a))) {
      return { ok: true, message: '' };
    }
    return {
      ok: false,
      message: `${hostname} does not point to Doctor Pages yet. Add an A record to ${serverIps[0]} (or a CNAME to ${platformDomain}).`,
    };
  }

  /** Hosts the SSL provisioner should issue or remove certificates for. */
  async sslWorkList() {
    const pending = await this.domainsRepo.find({
      where: {
        status: DomainStatus.VERIFIED,
        sslStatus: Not(SslStatus.ACTIVE),
      },
      select: { id: true, hostname: true, type: true },
      take: 50,
    });
    const removed = await this.domainsRepo.find({
      where: { status: DomainStatus.REMOVED },
      select: { id: true, hostname: true },
      take: 200,
    });
    return {
      pending: pending.map((d) => ({ hostname: d.hostname, type: d.type })),
      removed: removed.map((d) => d.hostname),
    };
  }

  async sslReport(hostname: string, ok: boolean, error?: string) {
    const domain = await this.domainsRepo.findOne({
      where: { hostname: hostname.toLowerCase() },
    });
    if (!domain) throw new NotFoundException('Domain not found');
    domain.sslStatus = ok ? SslStatus.ACTIVE : SslStatus.PENDING;
    domain.sslLastError = ok ? null : (error ?? 'unknown error').slice(0, 2000);
    domain.sslCheckedAt = new Date();
    await this.domainsRepo.save(domain);
    await this.invalidateSiteCache(domain.websiteId);
    return { success: true };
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

    await this.domainsRepo.update({ websiteId: id }, { isPrimary: false });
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

  async invalidatePublicCache(websiteId: string) {
    await this.invalidateSiteCache(websiteId);
  }

  private async invalidateSiteCache(websiteId: string) {
    const domains = await this.domainsRepo.find({ where: { websiteId } });
    try {
      await this.redis.del(`site:payload:${websiteId}`);
      await this.redis.deleteByPrefix(`site:page:${websiteId}:`);
      for (const d of domains) {
        await this.redis.del(`site:host:${d.hostname}`);
      }
    } catch {
      // ignore cache errors
    }
  }
}
