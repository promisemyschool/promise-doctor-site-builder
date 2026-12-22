import { BadRequestException } from '@nestjs/common';
import { decryptSecret, encryptSecret } from '../../common/crypto/secret-box';
import { WebsitesService } from './websites.service';

// The queue package is ESM-only, which Jest cannot load here, and these tests do not use it.
jest.mock('@nestjs/bullmq', () => ({ InjectQueue: () => () => undefined }));

const secret = 'test-secret';
const key = `AIza${'x'.repeat(35)}`;

function setup(mapsApiKeyEnc: string | null) {
  const service = Object.create(WebsitesService.prototype) as WebsitesService;
  const settings = { mapsEnabled: true, mapsApiKeyEnc };
  Object.assign(service, {
    config: {
      get: (k: string) => (k === 'security.dataEncryptionKey' ? secret : ''),
    },
    settingsRepo: { save: jest.fn((s: unknown) => Promise.resolve(s)) },
    loadSettingsEntity: () => Promise.resolve(settings),
    invalidateSiteCache: () => Promise.resolve(),
  });
  return { service, settings };
}

describe('Google Maps key', () => {
  it('rejects a value that is not a Google key and keeps the saved one', async () => {
    const saved = encryptSecret(key, secret);
    const { service, settings } = setup(saved);
    await expect(
      service.updateSettings({} as never, 'id', { mapsApiKey: 'NotAKey123!' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(settings.mapsApiKeyEnc).toBe(saved);
  });

  it('saves a real key and clears it with a blank value', async () => {
    const { service, settings } = setup(null);
    await service.updateSettings({} as never, 'id', { mapsApiKey: ` ${key} ` });
    expect(decryptSecret(settings.mapsApiKeyEnc!, secret)).toBe(key);
    await service.updateSettings({} as never, 'id', { mapsApiKey: '' });
    expect(settings.mapsApiKeyEnc).toBeNull();
  });

  it('hides a bad value that was saved earlier', () => {
    const { service, settings } = setup(encryptSecret('NotAKey123!', secret));
    expect(service.presentSettings(settings as never)).toMatchObject({
      hasMapsApiKey: false,
      mapsApiKey: '',
    });
  });
});
