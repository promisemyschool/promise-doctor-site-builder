import type {
  LayoutStyle,
  PageConfig,
  SectionConfig,
  SiteRenderModel,
  ThemeConfig,
  TemplateDefinition,
} from '@doctorsite/template-engine';
import {
  getSpecialtyMedia,
  getTemplate,
  isSafeMediaUrl,
  layoutStyleFromTheme,
  ensureTemplateSections,
  mergeTheme,
  normalizeApiPage,
  normalizeApiSection,
  normalizeTheme,
  templatePreviewImage,
} from '@doctorsite/template-engine';
import { apiFetch } from './api';
import { getApiBaseUrl } from './api-base';

export type WebsiteSummary = {
  id: string;
  name: string;
  status?: string;
  subdomain?: string | null;
  customDomain?: string | null;
  publishedAt?: string | null;
  templateId?: string | null;
  template?: { id?: string; slug?: string } | null;
  theme?: Partial<ThemeConfig> | Record<string, unknown> | null;
  specialty?: string | null;
  domains?: Array<{
    id: string;
    hostname: string;
    type?: string;
    status?: string;
    isPrimary?: boolean;
    verificationToken?: string | null;
  }>;
};

export type WebsiteDetail = WebsiteSummary & {
  sections?: unknown[];
  pages?: unknown[];
  layoutStyle?: LayoutStyle;
  seoTitle?: string | null;
  seoDescription?: string | null;
  doctor?: {
    fullName?: string;
    professionalTitle?: string | null;
    specialtyName?: string | null;
    photoUrl?: string | null;
  } | null;
  settings?: {
    whatsappNumber?: string | null;
    whatsappEnabled?: boolean;
    phone?: string | null;
    email?: string | null;
    mapsEnabled?: boolean;
    mapsApiKey?: string | null;
    hasMapsApiKey?: boolean;
    defaultMapsKeyConfigured?: boolean;
    logoUrl?: string | null;
    faviconUrl?: string | null;
  } | null;
  navigation?: Array<{ label: string; href: string; isVisible?: boolean }>;
};

export type PublicSiteResolve = {
  website: WebsiteDetail & {
    publishedConfig?: unknown;
    /** Verified custom domain with active SSL; null when the subdomain is canonical. */
    primaryHost?: string | null;
  };
  doctor?: {
    fullName?: string | null;
    professionalTitle?: string | null;
    biography?: string | null;
    photoUrl?: string | null;
    yearsExperience?: number | null;
    languages?: string[] | null;
    specialty?: { name?: string; slug?: string } | null;
  } | null;
  theme?: ThemeConfig;
  sections?: unknown[];
  /** Section types the doctor switched off. */
  hiddenSectionTypes?: string[];
  pages?: unknown[];
  navigation?: Array<{ label: string; href: string }>;
  services?: Array<{ title?: string; description?: string; price?: string }>;
  chambers?: Array<{
    id: string;
    name: string;
    address?: string;
    phone?: string;
    hospitalName?: string;
    city?: string;
    consultationFee?: string | null;
    mapsUrl?: string | null;
    closedDates?: string[] | null;
    schedules?: Array<{
      dayOfWeek: number;
      openTime: string;
      closeTime: string;
      isClosed?: boolean;
    }>;
  }>;
    testimonials?: Array<{
    quote?: string;
    content?: string;
    patientName?: string;
    author?: string;
  }>;
  recentPosts?: Array<{
    title: string;
    excerpt?: string;
    slug: string;
    publishedAt?: string | null;
    featuredImageUrl?: string | null;
  }>;
  layoutStyle?: LayoutStyle;
  published?: boolean;
  analytics?: { measurementId?: string | null };
  settings?: {
    whatsappNumber?: string | null;
    whatsappEnabled?: boolean;
    phone?: string | null;
    email?: string | null;
    mapsEnabled?: boolean;
    mapsApiKey?: string | null;
    logoUrl?: string | null;
    faviconUrl?: string | null;
  } | null;
};

export async function serverApiFetch<T>(
  path: string,
  init?: RequestInit & { accessToken?: string },
): Promise<T> {
  const headers = new Headers(init?.headers || {});
  if (!headers.has('Content-Type') && init?.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (init?.accessToken) {
    headers.set('Authorization', `Bearer ${init.accessToken}`);
  }

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers,
    next: { revalidate: 0 },
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error(
      Array.isArray(data?.message)
        ? data.message.join(', ')
        : data?.message || res.statusText || 'Request failed',
    );
  }
  return data as T;
}

export async function resolvePublicSite(
  host: string,
): Promise<PublicSiteResolve | null> {
  try {
    return await serverApiFetch<PublicSiteResolve>(
      `/public/sites/resolve?host=${encodeURIComponent(host)}`,
    );
  } catch {
    return null;
  }
}

export async function fetchPublicBlogPost(websiteId: string, slug: string) {
  try {
    return await serverApiFetch<{
      title: string;
      content: string;
      excerpt?: string;
      publishedAt?: string | null;
      seoTitle?: string | null;
      seoDescription?: string | null;
    }>(`/public/sites/${websiteId}/blog/${encodeURIComponent(slug)}`);
  } catch (err) {
    console.error(`blog post "${slug}" for site ${websiteId}:`, (err as Error).message);
    return null;
  }
}

function hydrateSections(
  sections: SectionConfig[],
  payload: PublicSiteResolve,
): SectionConfig[] {
  const doctor = payload.doctor;
  const services = payload.services || [];
  const chambers = payload.chambers || [];
  const testimonials = payload.testimonials || [];
  const posts = payload.recentPosts || [];

  const media = getSpecialtyMedia(
    payload.doctor?.specialty?.slug || payload.doctor?.specialty?.name,
  );

  return sections.map((section) => {
    const data = { ...section.data };
    if (section.type === 'hero') {
      data.headline =
        data.headline ||
        `${doctor?.fullName || payload.website.name}`;
      data.subheadline =
        data.subheadline ||
        doctor?.professionalTitle ||
        doctor?.biography ||
        data.subheadline;
      data.eyebrow = data.eyebrow || doctor?.specialty?.name || '';
      if (!data.imageUrl || !isSafeMediaUrl(String(data.imageUrl))) {
        data.imageUrl = media.portrait;
      }
    }
    if (section.type === 'doctor-profile') {
      data.name = data.name || doctor?.fullName || payload.website.name;
      data.title = data.title || doctor?.professionalTitle || '';
      data.bio = data.bio || doctor?.biography || '';
      data.photoUrl =
        data.photoUrl || doctor?.photoUrl || media.portrait;
      data.yearsExperience = data.yearsExperience ?? doctor?.yearsExperience ?? 0;
      data.languages = (data.languages as string[])?.length
        ? data.languages
        : doctor?.languages || [];
    }
    if (section.type === 'services' && services.length) {
      data.title = data.title || 'Services';
      data.items = services.map((s) => ({
        name: s.title || '',
        description: s.description || '',
        duration: '',
        fee: formatFee(s.price),
      }));
    }
    if (section.type === 'chambers' && chambers.length) {
      data.title = data.title || 'Chambers';
      data.items = chambers.map((c) => ({
        name: c.name,
        address: formatChamberAddress(c.address, c.city),
        phone: formatPhone(c.phone),
        schedule: formatSchedules(c.schedules),
        mapsUrl: c.mapsUrl || formatChamberAddress(c.address, c.city),
      }));
    }
    if (
      section.type === 'testimonials' &&
      !(data.items as unknown[])?.length &&
      testimonials.length
    ) {
      data.title = data.title || 'Patient stories';
      data.items = testimonials.map((t) => ({
        quote: t.quote || t.content || '',
        author: t.patientName || t.author || 'Patient',
      }));
    }
    if (section.type === 'blog-posts' && posts.length) {
      data.title = data.title || 'From the blog';
      data.items = posts.map((p) => ({
        title: p.title,
        excerpt: p.excerpt || '',
        slug: p.slug,
        publishedAt: p.publishedAt || '',
        coverUrl: p.featuredImageUrl || '',
      }));
    }
    if (section.type === 'contact') {
      const first = chambers[0];
      if (first) {
        data.phone = formatPhone(first.phone) || data.phone || '';
        data.address =
          formatChamberAddress(first.address, first.city) || data.address || '';
        data.hours = formatSchedules(first.schedules) || data.hours || '';
      }
    }
    return { ...section, data };
  });
}

function formatChamberAddress(address?: string, city?: string) {
  const street = (address || '').trim();
  const town = (city || '').trim();
  if (!street) return town;
  if (!town || street.toLowerCase().includes(town.toLowerCase())) return street;
  return `${street}, ${town}`;
}

function formatPhone(phone?: string | null) {
  const raw = (phone || '').trim();
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length === 13) {
    return `+880 ${digits.slice(3, 7)}-${digits.slice(7)}`;
  }
  return raw;
}

function formatClock(value: string) {
  const [hourRaw, minuteRaw] = String(value).slice(0, 5).split(':');
  const hour = Number(hourRaw);
  const minute = Number(minuteRaw);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) {
    return String(value).slice(0, 5);
  }
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return minute
    ? `${hour12}:${String(minute).padStart(2, '0')} ${suffix}`
    : `${hour12}:00 ${suffix}`;
}

function formatFee(price?: string | null) {
  if (!price) return 'Consultation';
  const amount = Number(price);
  if (!Number.isFinite(amount)) return price;
  return `৳${amount.toLocaleString('en-BD', { maximumFractionDigits: 0 })}`;
}

function formatSchedules(
  schedules?: Array<{
    dayOfWeek: number;
    openTime: string;
    closeTime: string;
    isClosed?: boolean;
  }>,
) {
  if (!schedules?.length) return '';
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const groups = new Map<string, number[]>();
  for (const slot of schedules.filter((s) => !s.isClosed)) {
    const key = `${formatClock(slot.openTime)}–${formatClock(slot.closeTime)}`;
    const days = groups.get(key) || [];
    days.push(slot.dayOfWeek);
    groups.set(key, days);
  }
  return [...groups.entries()]
    .map(([time, days]) => {
      const week = [6, 0, 1, 2, 3, 4, 5];
      const labels = [...new Set(days)]
        .sort((a, b) => week.indexOf(a) - week.indexOf(b))
        .map((day) => names[day] || String(day));
      return `${labels.join(', ')} · ${time}`;
    })
    .join(' · ');
}

function mapSections(raw: unknown[] | undefined): SectionConfig[] {
  if (!raw?.length) return [];
  return raw
    .map((item, i) =>
      normalizeApiSection(item as Record<string, unknown>, i),
    )
    .filter((s): s is SectionConfig => !!s);
}

function mapPages(raw: unknown[] | undefined): PageConfig[] {
  if (!raw?.length) return [];
  return raw.map((item) => normalizeApiPage(item as Record<string, unknown>));
}

export function toSiteRenderModel(
  resolved: PublicSiteResolve,
  currentPath: string,
  opts?: { isPreview?: boolean },
): SiteRenderModel {
  const website = resolved.website;
  const template =
    getTemplate(website.template?.slug || '') ||
    (website.templateId ? getTemplate(website.templateId) : undefined);
  const themeSource = resolved.theme || website.theme || template?.theme;
  const theme = mergeTheme(normalizeTheme(themeSource));

  const pages = mapPages(resolved.pages as unknown[]).length
    ? mapPages(resolved.pages as unknown[])
    : mapPages(website.pages).length
      ? mapPages(website.pages)
      : template?.defaultPages || [
          { id: 'home', slug: '/', title: 'Home', isHome: true },
        ];

  let sections = mapSections(resolved.sections as unknown[]);
  if (!sections.length) sections = mapSections(website.sections);
  if (!sections.length) sections = template?.defaultSections || [];
  sections = ensureTemplateSections(
    sections,
    website.template?.slug || website.templateId || template?.slug,
    resolved.hiddenSectionTypes,
  );

  sections = hydrateSections(sections, resolved);

  const navSource = resolved.navigation?.length
    ? resolved.navigation
    : resolved.website.navigation;
  const nav = navSource?.length
    ? navSource.map((n) => ({ label: n.label, href: n.href }))
    : pages.map((p) => ({
        label: p.title,
        href: p.slug === '/' ? '/' : p.slug,
      }));
  for (const page of pages) {
    if (page.showInNav === false) continue;
    const href = page.slug === '/' || page.isHome ? '/' : page.slug;
    if (!nav.some((item) => item.href === href || item.href === page.slug)) {
      nav.push({ label: page.title, href });
    }
  }

  return {
    websiteId: website.id,
    name: website.name,
    subdomain: website.subdomain,
    doctorName:
      resolved.doctor?.fullName ||
      website.doctor?.fullName ||
      website.name,
    professionalTitle:
      resolved.doctor?.professionalTitle ||
      website.doctor?.professionalTitle,
    specialtyName:
      resolved.doctor?.specialty?.name ||
      website.doctor?.specialtyName ||
      website.specialty,
    logoUrl:
      resolved.settings?.logoUrl ||
      website.settings?.logoUrl ||
      resolved.doctor?.photoUrl ||
      website.doctor?.photoUrl ||
      undefined,
    faviconUrl:
      resolved.settings?.faviconUrl || website.settings?.faviconUrl || undefined,
    theme,
    layoutStyle: layoutStyleFromTheme(
      themeSource,
      resolved.layoutStyle || template?.layoutStyle,
    ),
    sections,
    pages,
    nav,
    currentPath,
    seo: (() => {
      const current =
        pages.find((page) =>
          page.isHome || page.slug === '/'
            ? currentPath === '/' || currentPath === ''
            : currentPath === page.slug || currentPath.startsWith(`${page.slug}/`),
        ) || pages[0];
      const isHome = !current || current.isHome || current.slug === '/';
      return {
        title:
          current?.seoTitle ||
          (isHome
            ? website.seoTitle || current?.title || website.name
            : `${current.title} | ${website.name}`),
        description:
          current?.seoDescription ||
          website.seoDescription ||
          undefined,
        ogImage: current?.ogImage || current?.featuredImageUrl,
      };
    })(),
    isPreview: opts?.isPreview,
    apiUrl: getApiBaseUrl(),
    whatsappEnabled: Boolean(
      resolved.settings?.whatsappEnabled ?? website.settings?.whatsappEnabled,
    ),
    whatsappNumber:
      resolved.settings?.whatsappNumber || website.settings?.whatsappNumber || null,
    mapsEnabled:
      (resolved.settings?.mapsEnabled ?? website.settings?.mapsEnabled) !== false,
    mapsApiKey:
      resolved.settings?.mapsApiKey || website.settings?.mapsApiKey || null,
    contactPhone: resolved.settings?.phone || website.settings?.phone || null,
    chambers: (resolved.chambers || []).map((c) => ({
      id: c.id,
      name: c.name,
      fee: c.consultationFee ? formatFee(c.consultationFee) : null,
      openDays: (c.schedules || [])
        .filter((s) => !s.isClosed)
        .map((s) => s.dayOfWeek),
      hours: (c.schedules || [])
        .filter((s) => !s.isClosed)
        .map((s) => ({ day: s.dayOfWeek, open: s.openTime.slice(0, 5), close: s.closeTime.slice(0, 5) })),
      closedDates: c.closedDates || [],
    })),
  };
}

export function mapApiTemplate(raw: Record<string, unknown>): TemplateDefinition {
  const local = getTemplate(String(raw.slug || ''));
  const specialtyRel = raw.specialty as { slug?: string; name?: string } | undefined;
  const family = String(raw.family || local?.specialty || 'medicine');
  const themeRaw = raw.theme || local?.theme;
  return {
    id: String(raw.id || raw.slug),
    slug: String(raw.slug),
    name: String(raw.name || local?.name || raw.slug),
    specialty: specialtyRel?.slug || family,
    description: String(raw.description || local?.description || ''),
    layoutStyle: layoutStyleFromTheme(themeRaw, local?.layoutStyle),
    previewImage:
      local?.previewImage ||
      (typeof raw.previewImageUrl === 'string' &&
      raw.previewImageUrl.includes('/templates/previews/')
        ? raw.previewImageUrl
        : templatePreviewImage(String(raw.slug))),
    theme: normalizeTheme(themeRaw),
    defaultSections: mapSections(raw.defaultSections as unknown[]).length
      ? mapSections(raw.defaultSections as unknown[])
      : local?.defaultSections || [],
    defaultPages:
      mapPages(raw.defaultPages as unknown[]).length
        ? mapPages(raw.defaultPages as unknown[])
        : local?.defaultPages || [],
  };
}

export async function listTemplatesClient(): Promise<TemplateDefinition[]> {
  try {
    const data = await apiFetch<
      Record<string, unknown>[] | { items: Record<string, unknown>[] }
    >('/templates');
    const items = Array.isArray(data) ? data : data.items || [];
    if (items.length) return items.map(mapApiTemplate);
  } catch {
    /* local fallback */
  }
  const { templates } = await import('@doctorsite/template-engine');
  return templates;
}

export async function listAdminTemplatesClient(): Promise<TemplateDefinition[]> {
  try {
    const data = await apiFetch<Record<string, unknown>[]>('/admin/templates');
    if (Array.isArray(data) && data.length) {
      return data
        .filter((item) => !item.archivedAt)
        .map(mapApiTemplate);
    }
  } catch {
    /* fall through */
  }
  return listTemplatesClient();
}

export async function listWebsitesClient(): Promise<WebsiteSummary[]> {
  const data = await apiFetch<WebsiteSummary[] | { items: WebsiteSummary[] }>(
    '/websites',
  );
  if (Array.isArray(data)) return data;
  return data.items || [];
}

export function mapWebsiteSections(raw: unknown): SectionConfig[] {
  if (!Array.isArray(raw)) return [];
  return mapSections(raw);
}

export function mapWebsitePages(raw: unknown): PageConfig[] {
  if (!Array.isArray(raw)) return [];
  return mapPages(raw);
}
