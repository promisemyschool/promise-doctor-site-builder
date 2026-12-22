import { BadRequestException, HttpException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { OtpService } from './otp.service';
import { OtpCode } from './entities/otp-code.entity';

jest.mock('../queues/notifications.service', () => ({
  NotificationsService: class NotificationsService {},
}));

describe('OtpService', () => {
  let rows: OtpCode[];
  let sms: jest.Mock<void, [{ message: string }]>;
  let email: jest.Mock<void, [{ subject: string; html: string }]>;
  let service: OtpService;

  beforeEach(() => {
    rows = [];
    sms = jest.fn<void, [{ message: string }]>();
    email = jest.fn<void, [{ subject: string; html: string }]>();
    const repo = {
      find: jest.fn(() =>
        Promise.resolve(
          [...rows].sort(
            (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
          ),
        ),
      ),
      findOne: jest.fn(() =>
        Promise.resolve(
          [...rows]
            .filter((r) => !r.consumedAt)
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0] ??
            null,
        ),
      ),
      update: jest.fn(() => {
        rows.forEach((r) => (r.consumedAt ??= new Date()));
        return Promise.resolve();
      }),
      create: jest.fn((v: Partial<OtpCode>) => ({ ...v }) as OtpCode),
      save: jest.fn((v: OtpCode) => {
        if (!rows.includes(v)) {
          v.createdAt = new Date();
          rows.push(v);
        }
        return Promise.resolve(v);
      }),
    } as unknown as Repository<OtpCode>;
    const config = {
      getOrThrow: () => 'test-secret-test-secret-test-secret',
      get: () => 'doctorpages.site',
    } as unknown as ConfigService;
    service = new OtpService(
      config,
      { sendSms: sms, sendEmail: email } as never,
      repo,
    );
  });

  const sentCode = () => {
    const msg = sms.mock.calls[0][0].message;
    return /^(\d{4}) /.exec(msg)![1];
  };

  it('sends a 4-digit SMS code with a WebOTP autofill line', async () => {
    await service.send('sms', '+8801712345678', 'login');
    const msg = sms.mock.calls[0][0].message;
    const code = sentCode();
    expect(code).toMatch(/^\d{4}$/);
    expect(msg.trim().endsWith(`@doctorpages.site #${code}`)).toBe(true);
  });

  it('emails a code with the code in the subject (for Copy code)', async () => {
    await service.send('email', 'a@b.com', 'reset');
    const payload = email.mock.calls[0][0];
    expect(payload.subject).toMatch(/^\d{4} is your Doctor Pages/);
    expect(payload.html).toContain('user-select:all');
  });

  it('accepts the right code once', async () => {
    await service.send('sms', '+8801712345678', 'login');
    const code = sentCode();
    await expect(
      service.verify('+8801712345678', 'login', code),
    ).resolves.toBeUndefined();
    await expect(
      service.verify('+8801712345678', 'login', code),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('locks the code after 5 wrong attempts', async () => {
    await service.send('sms', '+8801712345678', 'login');
    const code = sentCode();
    const wrong = code === '0000' ? '1111' : '0000';
    for (let i = 0; i < 5; i++) {
      await expect(
        service.verify('+8801712345678', 'login', wrong),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
    await expect(
      service.verify('+8801712345678', 'login', code),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('enforces a resend cooldown', async () => {
    await service.send('sms', '+8801712345678', 'login');
    await expect(
      service.send('sms', '+8801712345678', 'login'),
    ).rejects.toBeInstanceOf(HttpException);
  });
});
