import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

export const CAPTCHA_HEADER = 'x-captcha-token';

/**
 * Cloudflare Turnstile check. The browser sends the widget token in the
 * `x-captcha-token` header. When TURNSTILE_SECRET_KEY is unset (local dev)
 * the check is skipped; in production a missing key is logged loudly.
 */
@Injectable()
export class CaptchaGuard implements CanActivate {
  private readonly logger = new Logger(CaptchaGuard.name);
  private warned = false;

  constructor(private readonly config: ConfigService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const secret = this.config.get<string>('captcha.turnstileSecret');
    if (!secret) {
      if (process.env.NODE_ENV === 'production' && !this.warned) {
        this.warned = true;
        this.logger.error(
          'TURNSTILE_SECRET_KEY is not set: public forms have no CAPTCHA',
        );
      }
      return true;
    }

    const req = context.switchToHttp().getRequest<Request>();
    const token = req.header(CAPTCHA_HEADER);
    if (!token || token.length > 2048) {
      throw new ForbiddenException('Please complete the security check.');
    }

    try {
      const res = await fetch(
        'https://challenges.cloudflare.com/turnstile/v0/siteverify',
        {
          method: 'POST',
          body: new URLSearchParams({
            secret,
            response: token,
            remoteip: req.ip ?? '',
          }),
          signal: AbortSignal.timeout(8000),
        },
      );
      const data = (await res.json()) as { success?: boolean };
      if (data.success) return true;
    } catch (err) {
      this.logger.warn(`Turnstile verify failed: ${String(err)}`);
    }
    throw new ForbiddenException(
      'Security check failed. Please refresh and try again.',
    );
  }
}
