import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createSign } from 'crypto';
import { Repository } from 'typeorm';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import {
  decryptSecret,
  encryptSecret,
} from '../../common/crypto/secret-box';
import { WebsiteAnalyticsCredential } from './entities/website-analytics-credential.entity';
import { WebsiteAnalyticsDaily } from './entities/website-analytics-daily.entity';
import { WebsitesService } from '../websites/websites.service';
import { UpdateAnalyticsConfigDto } from './dto/analytics.dto';
import { Website } from '../websites/entities/website.entity';
import { WebsiteStatus } from '../websites/entities/website-status.enum';

type ServiceAccount = {
  client_email: string;
  private_key: string;
};

import { trafficSource } from './traffic-source';

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly config: ConfigService,
    private readonly websitesService: WebsitesService,
    @InjectRepository(WebsiteAnalyticsCredential)
    private readonly credentialsRepo: Repository<WebsiteAnalyticsCredential>,
    @InjectRepository(WebsiteAnalyticsDaily)
    private readonly dailyRepo: Repository<WebsiteAnalyticsDaily>,
    @InjectRepository(Website)
    private readonly websitesRepo: Repository<Website>,
  ) {}

  private encryptionSecret(): string {
    return (
      this.config.get<string>('security.dataEncryptionKey') ||
      this.config.get<string>('jwt.accessSecret') ||
      ''
    );
  }

  private encrypt(value: string | null | undefined): string | null {
    const trimmed = value?.trim();
    if (!trimmed) return null;
    return encryptSecret(trimmed, this.encryptionSecret());
  }

  private decrypt(value: string | null | undefined): string | null {
    if (!value) return null;
    try {
      return decryptSecret(value, this.encryptionSecret());
    } catch {
      return null;
    }
  }

  async measurementIdForWebsite(websiteId: string): Promise<string | null> {
    const row = await this.credentialsRepo.findOne({ where: { websiteId } });
    return this.decrypt(row?.measurementIdEnc);
  }

  async getConfig(user: AuthUser, websiteId: string) {
    await this.websitesService.requireOwnedWebsite(websiteId, user);
    const row = await this.credentialsRepo.findOne({ where: { websiteId } });
    return {
      measurementId: this.decrypt(row?.measurementIdEnc) || '',
      propertyId: this.decrypt(row?.propertyIdEnc) || '',
      hasServiceAccount: Boolean(row?.serviceAccountEnc),
      trackingEnabled: Boolean(this.decrypt(row?.measurementIdEnc)),
      reportsEnabled: Boolean(
        this.decrypt(row?.propertyIdEnc) && row?.serviceAccountEnc,
      ),
    };
  }

  async updateConfig(
    user: AuthUser,
    websiteId: string,
    dto: UpdateAnalyticsConfigDto,
  ) {
    const { website, ctx } = await this.websitesService.requireOwnedWebsite(
      websiteId,
      user,
    );

    if (
      dto.measurementId !== undefined &&
      dto.measurementId.trim() &&
      !/^G-[A-Z0-9]+$/i.test(dto.measurementId.trim())
    ) {
      throw new BadRequestException('Measurement ID should look like G-XXXXXXXX');
    }
    if (
      dto.propertyId !== undefined &&
      dto.propertyId.trim() &&
      !/^\d+$/.test(dto.propertyId.trim())
    ) {
      throw new BadRequestException('Property ID should be numeric');
    }

    let serviceAccountEnc: string | null | undefined;
    if (dto.serviceAccountJson !== undefined) {
      const raw = dto.serviceAccountJson.trim();
      if (!raw) {
        serviceAccountEnc = null;
      } else {
        let parsed: ServiceAccount;
        try {
          parsed = JSON.parse(raw) as ServiceAccount;
        } catch {
          throw new BadRequestException('Service account must be valid JSON');
        }
        if (!parsed.client_email || !parsed.private_key) {
          throw new BadRequestException(
            'Service account JSON needs client_email and private_key',
          );
        }
        serviceAccountEnc = this.encrypt(raw);
      }
    }

    let row = await this.credentialsRepo.findOne({ where: { websiteId } });
    if (!row) {
      row = this.credentialsRepo.create({
        websiteId,
        tenantId: ctx.tenantId,
        measurementIdEnc: null,
        propertyIdEnc: null,
        serviceAccountEnc: null,
      });
    }
    if (dto.measurementId !== undefined) {
      row.measurementIdEnc = this.encrypt(dto.measurementId);
    }
    if (dto.propertyId !== undefined) {
      row.propertyIdEnc = this.encrypt(dto.propertyId);
    }
    if (serviceAccountEnc !== undefined) {
      row.serviceAccountEnc = serviceAccountEnc;
    }
    await this.credentialsRepo.save(row);
    await this.websitesService.invalidatePublicCache(website.id);
    return this.getConfig(user, websiteId);
  }

  async recordView(
    websiteId: string,
    visit: { unique?: boolean; referrer?: string; host?: string } = {},
  ) {
    const website = await this.websitesRepo.findOne({
      where: { id: websiteId, status: WebsiteStatus.PUBLISHED },
    });
    if (!website) throw new NotFoundException('Website not found');

    const date = new Date().toISOString().slice(0, 10);
    let row = await this.dailyRepo.findOne({ where: { websiteId, date } });
    if (!row) {
      row = this.dailyRepo.create({
        websiteId,
        date,
        visitors: 0,
        pageViews: 0,
        appointmentRequests: 0,
        sources: {},
      });
    }
    row.pageViews += 1;
    // The browser says whether this is its first view today.
    if (visit.unique !== false) {
      row.visitors += 1;
      const source = trafficSource(visit.referrer, visit.host);
      row.sources = { ...row.sources, [source]: (row.sources?.[source] ?? 0) + 1 };
    }
    await this.dailyRepo.save(row);
    return { ok: true };
  }

  async report(user: AuthUser, websiteId: string, days = 28) {
    await this.websitesService.requireOwnedWebsite(websiteId, user);
    const span = Math.min(Math.max(days, 7), 90);
    const since = new Date();
    since.setDate(since.getDate() - (span - 1));
    const sinceKey = since.toISOString().slice(0, 10);

    const firstParty = await this.dailyRepo
      .createQueryBuilder('row')
      .where('row.website_id = :websiteId', { websiteId })
      .andWhere('row.date >= :since', { since: sinceKey })
      .orderBy('row.date', 'ASC')
      .getMany();

    const totals = firstParty.reduce(
      (acc, row) => {
        acc.visitors += row.visitors;
        acc.pageViews += row.pageViews;
        acc.appointmentRequests += row.appointmentRequests;
        return acc;
      },
      { visitors: 0, pageViews: 0, appointmentRequests: 0 },
    );

    const credential = await this.credentialsRepo.findOne({
      where: { websiteId },
    });
    const propertyId = this.decrypt(credential?.propertyIdEnc);
    const serviceAccountJson = this.decrypt(credential?.serviceAccountEnc);

    let google: {
      available: boolean;
      error?: string;
      totals?: { users: number; sessions: number; pageViews: number };
      days?: Array<{
        date: string;
        users: number;
        sessions: number;
        pageViews: number;
      }>;
    } = { available: false };

    if (propertyId && serviceAccountJson) {
      try {
        google = await this.fetchGoogleReport(propertyId, serviceAccountJson, span);
      } catch (error) {
        google = {
          available: false,
          error:
            error instanceof Error
              ? error.message
              : 'Google Analytics report failed',
        };
      }
    }

    return {
      rangeDays: span,
      firstParty: {
        totals,
        days: firstParty.map((row) => ({
          date: row.date,
          visitors: row.visitors,
          pageViews: row.pageViews,
          appointmentRequests: row.appointmentRequests,
        })),
        sources: firstParty.reduce<Record<string, number>>((acc, row) => {
          for (const [name, count] of Object.entries(row.sources ?? {})) {
            acc[name] = (acc[name] ?? 0) + count;
          }
          return acc;
        }, {}),
      },
      google,
    };
  }

  private async fetchGoogleReport(
    propertyId: string,
    serviceAccountJson: string,
    days: number,
  ) {
    const account = JSON.parse(serviceAccountJson) as ServiceAccount;
    const token = await this.googleAccessToken(account);
    const res = await fetch(
      `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          dateRanges: [{ startDate: `${days}daysAgo`, endDate: 'today' }],
          dimensions: [{ name: 'date' }],
          metrics: [
            { name: 'activeUsers' },
            { name: 'sessions' },
            { name: 'screenPageViews' },
          ],
          orderBys: [{ dimension: { dimensionName: 'date' } }],
        }),
      },
    );
    const body = (await res.json()) as {
      error?: { message?: string };
      rows?: Array<{
        dimensionValues?: Array<{ value?: string }>;
        metricValues?: Array<{ value?: string }>;
      }>;
    };
    if (!res.ok) {
      throw new Error(body.error?.message || 'Google Analytics request failed');
    }

    const reportDays = (body.rows || []).map((row) => {
      const raw = row.dimensionValues?.[0]?.value || '';
      const date =
        raw.length === 8
          ? `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`
          : raw;
      return {
        date,
        users: Number(row.metricValues?.[0]?.value || 0),
        sessions: Number(row.metricValues?.[1]?.value || 0),
        pageViews: Number(row.metricValues?.[2]?.value || 0),
      };
    });
    const totals = reportDays.reduce(
      (acc, row) => {
        acc.users += row.users;
        acc.sessions += row.sessions;
        acc.pageViews += row.pageViews;
        return acc;
      },
      { users: 0, sessions: 0, pageViews: 0 },
    );
    return { available: true, totals, days: reportDays };
  }

  private async googleAccessToken(account: ServiceAccount): Promise<string> {
    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(
      JSON.stringify({ alg: 'RS256', typ: 'JWT' }),
    ).toString('base64url');
    const claim = Buffer.from(
      JSON.stringify({
        iss: account.client_email,
        scope: 'https://www.googleapis.com/auth/analytics.readonly',
        aud: 'https://oauth2.googleapis.com/token',
        iat: now,
        exp: now + 3600,
      }),
    ).toString('base64url');
    const signer = createSign('RSA-SHA256');
    signer.update(`${header}.${claim}`);
    const signature = signer.sign(account.private_key).toString('base64url');
    const assertion = `${header}.${claim}.${signature}`;

    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
    });
    const body = (await res.json()) as {
      access_token?: string;
      error_description?: string;
      error?: string;
    };
    if (!res.ok || !body.access_token) {
      throw new Error(
        body.error_description || body.error || 'Google token request failed',
      );
    }
    return body.access_token;
  }
}
