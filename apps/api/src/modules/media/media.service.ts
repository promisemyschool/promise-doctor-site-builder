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
const MAX_FILES_PER_SITE = 500;

/**
 * Detect the real image type from the file's first bytes. The browser-sent
 * MIME type and file name are not trusted. SVG is deliberately not allowed
 * (it can carry scripts).
 */
function sniffImage(buf: Buffer): { mime: string; ext: string } | null {
  const b = (i: number) => buf[i];
  if (buf.length < 12) return null;
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff)
    return { mime: 'image/jpeg', ext: '.jpg' };
  if (
    buf
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  )
    return { mime: 'image/png', ext: '.png' };
  if (
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  )
    return { mime: 'image/webp', ext: '.webp' };
  if (
    buf.toString('ascii', 0, 6) === 'GIF87a' ||
    buf.toString('ascii', 0, 6) === 'GIF89a'
  )
    return { mime: 'image/gif', ext: '.gif' };
  if (b(0) === 0 && b(1) === 0 && b(2) === 1 && b(3) === 0)
    return { mime: 'image/x-icon', ext: '.ico' };
  return null;
}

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
    const apiUrl = (
      this.config.get<string>('api.url') || 'http://localhost:4000'
    ).replace(/\/$/, '');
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
    const claimedOk =
      !!ALLOWED[file.mimetype] ||
      file.originalname.toLowerCase().endsWith('.ico');
    const sniffed = sniffImage(file.buffer);
    if (!claimedOk || !sniffed) {
      throw new BadRequestException('Use a JPG, PNG, WebP, GIF, or ICO image');
    }
    const ext = sniffed.ext;
    file.mimetype = sniffed.mime;

    const { website, ctx } = await this.websitesService.requireOwnedWebsite(
      websiteId,
      user,
    );
    const count = await this.mediaRepo.count({ where: { websiteId } });
    if (count >= MAX_FILES_PER_SITE) {
      throw new BadRequestException(
        `This site has reached its ${MAX_FILES_PER_SITE}-image limit. Delete unused images first.`,
      );
    }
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
