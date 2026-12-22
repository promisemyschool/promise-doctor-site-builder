import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';
import { IsNull, MoreThan, Repository } from 'typeorm';
import { NotificationsService } from '../queues/notifications.service';
import { OtpChannel, OtpCode, OtpPurpose } from './entities/otp-code.entity';

const CODE_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_SENDS_PER_HOUR = 5;
const MAX_ATTEMPTS = 5;

const PURPOSE_LABEL: Record<OtpPurpose, string> = {
  login: 'sign-in',
  register: 'registration',
  reset: 'password reset',
  phone: 'phone change',
};

@Injectable()
export class OtpService {
  constructor(
    private readonly config: ConfigService,
    private readonly notifications: NotificationsService,
    @InjectRepository(OtpCode)
    private readonly otpRepo: Repository<OtpCode>,
  ) {}

  private hash(destination: string, purpose: OtpPurpose, code: string) {
    const secret = this.config.getOrThrow<string>('jwt.accessSecret');
    return createHmac('sha256', secret)
      .update(`${destination}|${purpose}|${code}`)
      .digest('hex');
  }

  /** Creates and delivers a 4-digit code. Returns seconds until resend is allowed. */
  async send(channel: OtpChannel, destination: string, purpose: OtpPurpose) {
    const now = Date.now();
    const recent = await this.otpRepo.find({
      where: {
        destination,
        purpose,
        createdAt: MoreThan(new Date(now - 60 * 60 * 1000)),
      },
      order: { createdAt: 'DESC' },
    });
    const last = recent[0];
    if (last && now - last.createdAt.getTime() < RESEND_COOLDOWN_MS) {
      const wait = Math.ceil(
        (RESEND_COOLDOWN_MS - (now - last.createdAt.getTime())) / 1000,
      );
      throw new HttpException(
        `Please wait ${wait} seconds before requesting another code.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (recent.length >= MAX_SENDS_PER_HOUR) {
      throw new HttpException(
        'Too many codes requested. Please try again in an hour.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    await this.otpRepo.update(
      { destination, purpose, consumedAt: IsNull() },
      { consumedAt: new Date() },
    );
    const code = String(randomInt(0, 10000)).padStart(4, '0');
    await this.otpRepo.save(
      this.otpRepo.create({
        channel,
        destination,
        purpose,
        codeHash: this.hash(destination, purpose, code),
        attempts: 0,
        expiresAt: new Date(now + CODE_TTL_MS),
        consumedAt: null,
      }),
    );

    const label = PURPOSE_LABEL[purpose];
    if (channel === 'sms') {
      // Last line enables one-tap autofill (WebOTP) on Android Chrome.
      const host =
        this.config.get<string>('platform.domain') || 'doctorpages.site';
      await this.notifications.sendSms(
        {
          to: destination,
          message: `${code} is your Doctor Pages ${label} code. It expires in 5 minutes. Never share it.\n\n@${host} #${code}`,
        },
        `otp-${purpose}`,
      );
    } else {
      await this.notifications.sendEmail(
        {
          to: destination,
          // Subject + body wording lets Gmail/Apple Mail offer "Copy code".
          subject: `${code} is your Doctor Pages verification code`,
          body: `Your Doctor Pages ${label} code is: ${code}\n\nIt expires in 5 minutes. If you didn't ask for it, you can ignore this email. Never share this code with anyone.`,
          html: otpEmailHtml(code, label),
        },
        `otp-${purpose}`,
      );
    }
    return {
      resendIn: RESEND_COOLDOWN_MS / 1000,
      expiresIn: CODE_TTL_MS / 1000,
    };
  }

  /** Throws if the code is wrong or expired; consumes it on success. */
  async verify(destination: string, purpose: OtpPurpose, code: string) {
    const invalid = () =>
      new BadRequestException('That code is incorrect or has expired.');
    if (!/^\d{4}$/.test(code)) throw invalid();
    const otp = await this.otpRepo.findOne({
      where: { destination, purpose, consumedAt: IsNull() },
      order: { createdAt: 'DESC' },
    });
    if (!otp || otp.expiresAt.getTime() < Date.now()) throw invalid();
    if (otp.attempts >= MAX_ATTEMPTS) {
      throw new BadRequestException(
        'Too many wrong attempts. Please request a new code.',
      );
    }
    const expected = Buffer.from(otp.codeHash, 'hex');
    const given = Buffer.from(this.hash(destination, purpose, code), 'hex');
    if (!timingSafeEqual(expected, given)) {
      otp.attempts += 1;
      if (otp.attempts >= MAX_ATTEMPTS) otp.consumedAt = new Date();
      await this.otpRepo.save(otp);
      throw invalid();
    }
    otp.consumedAt = new Date();
    await this.otpRepo.save(otp);
  }
}

function otpEmailHtml(code: string, label: string) {
  const digits = code
    .split('')
    .map(
      (d) =>
        `<td style="width:52px;height:60px;border:1px solid #cfe3de;border-radius:10px;background:#f3faf8;font:700 30px/60px ui-monospace,Menlo,Consolas,monospace;color:#0f3d36;text-align:center">${d}</td>`,
    )
    .join('<td style="width:8px"></td>');
  return `<!doctype html><html><body style="margin:0;background:#f6f8f7;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1f2a2a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:460px;background:#fff;border-radius:16px;border:1px solid #e3ebe8" cellpadding="0" cellspacing="0">
<tr><td style="padding:28px 28px 8px;font-size:13px;font-weight:600;color:#0f766e;letter-spacing:.04em">DOCTOR PAGES</td></tr>
<tr><td style="padding:0 28px;font-size:20px;font-weight:700">Your ${label} code</td></tr>
<tr><td style="padding:12px 28px 4px;font-size:14px;color:#4b5a59">Enter this code to continue. It expires in 5 minutes.</td></tr>
<tr><td style="padding:18px 28px"><table role="presentation" cellpadding="0" cellspacing="0"><tr>${digits}</tr></table></td></tr>
<tr><td style="padding:0 28px 6px;font-size:13px;color:#4b5a59">To copy it, select the code below:</td></tr>
<tr><td style="padding:0 28px 22px"><div style="display:inline-block;padding:10px 16px;border:1px dashed #9cc9bf;border-radius:8px;font:700 22px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.3em;user-select:all;-webkit-user-select:all">${code}</div></td></tr>
<tr><td style="padding:16px 28px 26px;border-top:1px solid #eef3f1;font-size:12px;color:#7a8a88">Never share this code. Doctor Pages staff will never ask for it. If you didn't request it, you can ignore this email.</td></tr>
</table></td></tr></table></body></html>`;
}
