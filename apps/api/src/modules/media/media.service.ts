import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { mkdir, readFile, writeFile } from 'fs/promises';
import { extname, join, resolve } from 'path';
import { Repository } from 'typeorm';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { MediaAsset } from './entities/media-asset.entity';
import { WebsitesService } from '../websites/websites.service';

const ALLOWED: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/x-icon': '.ico',
  'image/vnd.microsoft.icon': '.ico',
};

const MAX_BYTES = 5 * 1024 * 1024;

export type UploadedImageFile = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
};

@Injectable()
export class MediaService {
  constructor(
    private readonly config: ConfigService,
    private readonly websitesService: WebsitesService,
    @InjectRepository(MediaAsset)
    private readonly mediaRepo: Repository<MediaAsset>,
  ) {}

  uploadRoot(): string {
    const configured = this.config.get<string>('uploads.root');
    return resolve(configured || join(process.cwd(), 'uploads'));
  }

  siteDir(websiteId: string): string {
    return join(this.uploadRoot(), 'sites', websiteId);
  }

  publicUrl(websiteId: string, filename: string): string {
    const apiUrl = (this.config.get<string>('api.url') || 'http://localhost:4000')
      .replace(/\/$/, '');
    return `${apiUrl}/v1/media/sites/${websiteId}/${filename}`;
  }

  async list(user: AuthUser, websiteId: string) {
    await this.websitesService.requireOwnedWebsite(websiteId, user);
    const items = await this.mediaRepo.find({
      where: { websiteId },
      order: { createdAt: 'DESC' },
      take: 100,
    });
    return items.map((item) => ({
      id: item.id,
      url: item.url,
      mimeType: item.mimeType,
      size: item.size,
      alt: item.alt,
      createdAt: item.createdAt,
    }));
  }

  async upload(
    user: AuthUser,
    websiteId: string,
    file: UploadedImageFile | undefined,
    alt?: string,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Choose an image to upload');
    }
    if (file.size > MAX_BYTES) {
      throw new BadRequestException('Images must be 5 MB or smaller');
    }
    const ext =
      ALLOWED[file.mimetype] ||
      (file.originalname.toLowerCase().endsWith('.ico') ? '.ico' : '');
    if (!ext) {
      throw new BadRequestException('Use a JPG, PNG, WebP, GIF, or ICO image');
    }

    const { website, ctx } = await this.websitesService.requireOwnedWebsite(
      websiteId,
      user,
    );
    const filename = `${randomUUID()}${ext}`;
    const dir = this.siteDir(website.id);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, filename), file.buffer);

    const url = this.publicUrl(website.id, filename);
    const saved = await this.mediaRepo.save(
      this.mediaRepo.create({
        tenantId: ctx.tenantId,
        websiteId: website.id,
        url,
        key: `sites/${website.id}/${filename}`,
        mimeType: file.mimetype,
        size: file.size,
        alt: alt?.slice(0, 255) || file.originalname.slice(0, 255) || null,
        createdByUserId: user.id,
      }),
    );

    return {
      id: saved.id,
      url: saved.url,
      mimeType: saved.mimeType,
      size: saved.size,
      alt: saved.alt,
    };
  }

  async readPublic(websiteId: string, filename: string) {
    if (!/^[0-9a-f-]{36}$/i.test(websiteId)) {
      throw new NotFoundException('Image not found');
    }
    if (!/^[a-zA-Z0-9._-]+$/.test(filename) || filename.includes('..')) {
      throw new NotFoundException('Image not found');
    }
    const ext = extname(filename).toLowerCase();
    const mime =
      ext === '.png'
        ? 'image/png'
        : ext === '.webp'
          ? 'image/webp'
          : ext === '.gif'
            ? 'image/gif'
            : ext === '.jpg' || ext === '.jpeg'
              ? 'image/jpeg'
              : ext === '.ico'
                ? 'image/x-icon'
                : null;
    if (!mime) throw new NotFoundException('Image not found');

    const filePath = resolve(this.siteDir(websiteId), filename);
    if (!filePath.startsWith(resolve(this.siteDir(websiteId)))) {
      throw new NotFoundException('Image not found');
    }
    try {
      const buffer = await readFile(filePath);
      return { buffer, mime };
    } catch {
      throw new NotFoundException('Image not found');
    }
  }
}
