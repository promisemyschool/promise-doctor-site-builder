import {
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  Get,
  Injectable,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { timingSafeEqual } from 'crypto';
import type { Request } from 'express';
import { WebsitesService } from './websites.service';

class SslReportDto {
  @IsString()
  @MaxLength(255)
  hostname!: string;

  @IsBoolean()
  ok!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  error?: string;
}

/**
 * Only the host-side provisioner script may call these: it must connect
 * directly over loopback (not through the public proxy) and present
 * SSL_PROVISIONER_TOKEN.
 */
@Injectable()
class ProvisionerGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const expected = this.config.get<string>('ssl.provisionerToken') || '';
    const remote = req.socket.remoteAddress || '';
    const loopback =
      remote === '127.0.0.1' ||
      remote === '::1' ||
      remote === '::ffff:127.0.0.1';
    const given = (req.header('authorization') || '').replace(/^Bearer /, '');
    const ok =
      expected.length >= 32 &&
      loopback &&
      !req.header('x-forwarded-for') &&
      given.length === expected.length &&
      timingSafeEqual(Buffer.from(given), Buffer.from(expected));
    if (!ok) throw new UnauthorizedException();
    return true;
  }
}

@ApiExcludeController()
@SkipThrottle()
@UseGuards(ProvisionerGuard)
@Controller('internal/ssl')
export class SslProvisioningController {
  constructor(private readonly websites: WebsitesService) {}

  @Get('work')
  work() {
    return this.websites.sslWorkList();
  }

  @Post('report')
  report(@Body() dto: SslReportDto) {
    return this.websites.sslReport(dto.hostname, dto.ok, dto.error);
  }
}
