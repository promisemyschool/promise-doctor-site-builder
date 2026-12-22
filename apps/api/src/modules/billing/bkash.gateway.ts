import {
  Injectable,
  InternalServerErrorException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../../redis/redis.service';

type BkashCreateResult = {
  paymentID: string;
  bkashURL: string;
};

type BkashExecuteResult = {
  trxID: string;
  paymentID: string;
};

@Injectable()
export class BkashGateway {
  private readonly logger = new Logger(BkashGateway.name);

  constructor(
    private readonly config: ConfigService,
    private readonly redis: RedisService,
  ) {}

  private read(envKey: string, nestedKey: string): string {
    return (
      this.config.get<string>(nestedKey) ||
      this.config.get<string>(envKey) ||
      ''
    );
  }

  isConfigured(): boolean {
    return Boolean(
      this.read('BKASH_APP_KEY', 'bkash.appKey') &&
        this.read('BKASH_APP_SECRET', 'bkash.appSecret') &&
        this.read('BKASH_USER_NAME', 'bkash.username') &&
        this.read('BKASH_PASSWORD', 'bkash.password'),
    );
  }

  mockEnabled(): boolean {
    const mock =
      this.config.get<boolean>('bkash.mock') ??
      this.config.get<string>('BKASH_MOCK') === 'true';
    const nodeEnv =
      this.config.get<string>('nodeEnv') ||
      this.config.get<string>('NODE_ENV') ||
      'development';
    return Boolean(mock) && nodeEnv !== 'production';
  }

  private baseUrl(): string {
    return (
      this.read('BKASH_BASE_URL', 'bkash.baseUrl') ||
      'https://tokenized.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout'
    );
  }

  private async grantToken(skipCache = false): Promise<string> {
    const cacheKey =
      this.read('BKASH_TOKEN_CACHE_KEY', 'bkash.tokenCacheKey') ||
      'BKASH_ACCESS_TOKEN';
    if (!skipCache) {
      const cached = await this.redis.get(cacheKey);
      if (cached) return cached;
    }

    const response = await fetch(`${this.baseUrl()}/token/grant`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        username: this.read('BKASH_USER_NAME', 'bkash.username'),
        password: this.read('BKASH_PASSWORD', 'bkash.password'),
      },
      body: JSON.stringify({
        app_key: this.read('BKASH_APP_KEY', 'bkash.appKey'),
        app_secret: this.read('BKASH_APP_SECRET', 'bkash.appSecret'),
      }),
    });

    const data = await this.readJson(response);
    if (!response.ok || !data.id_token || (data.statusCode && data.statusCode !== '0000')) {
      this.logger.error(
        `bKash token grant failed: HTTP ${response.status} ${data.statusCode || ''} ${data.statusMessage || ''}`.trim(),
      );
      throw new InternalServerErrorException(
        data.statusMessage ||
          (response.status === 429
            ? 'bKash is rate limiting token requests. Try again shortly.'
            : 'Failed to grant bKash token'),
      );
    }

    await this.redis.set(cacheKey, data.id_token, 55 * 60);
    return data.id_token;
  }

  private async authHeaders(skipCache = false) {
    const token = await this.grantToken(skipCache);
    return {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      'X-APP-Key': this.read('BKASH_APP_KEY', 'bkash.appKey'),
    };
  }

  async createPayment(
    amount: number,
    orderId: string,
    callbackURL: string,
  ): Promise<BkashCreateResult> {
    if (this.mockEnabled()) {
      const paymentID = `MOCK${orderId.replace(/-/g, '').slice(0, 16)}`;
      return {
        paymentID,
        bkashURL: `${callbackURL}${callbackURL.includes('?') ? '&' : '?'}paymentID=${paymentID}&status=success`,
      };
    }

    if (!this.isConfigured()) {
      throw new ServiceUnavailableException(
        'bKash is not configured. Set BKASH_APP_KEY, BKASH_APP_SECRET, BKASH_USER_NAME, and BKASH_PASSWORD.',
      );
    }

    const payload = {
      mode: '0011',
      payerReference: orderId,
      callbackURL,
      amount: amount.toFixed(2),
      currency: 'BDT',
      intent: 'sale',
      merchantInvoiceNumber: orderId,
    };

    let headers = await this.authHeaders();
    let response = await fetch(`${this.baseUrl()}/create`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    if (response.status === 401) {
      headers = await this.authHeaders(true);
      response = await fetch(`${this.baseUrl()}/create`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
    }

    const data = await this.readJson(response);
    if (
      !response.ok ||
      !data.paymentID ||
      !data.bkashURL ||
      (data.statusCode && data.statusCode !== '0000')
    ) {
      this.logger.error(
        `bKash create failed: HTTP ${response.status} ${data.statusCode || ''} ${data.statusMessage || data.errorMessage || ''}`.trim(),
      );
      throw new InternalServerErrorException(
        data.statusMessage ||
          data.errorMessage ||
          'Failed to initialize bKash payment',
      );
    }

    return { paymentID: data.paymentID, bkashURL: data.bkashURL };
  }

  async executePayment(paymentID: string): Promise<BkashExecuteResult> {
    if (this.mockEnabled() && paymentID.startsWith('MOCK')) {
      return { paymentID, trxID: `MOCKTRX${paymentID.slice(-8)}` };
    }

    if (!this.isConfigured()) {
      throw new ServiceUnavailableException('bKash is not configured');
    }

    let headers = await this.authHeaders();
    let response = await fetch(`${this.baseUrl()}/execute`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ paymentID }),
    });

    if (response.status === 401) {
      headers = await this.authHeaders(true);
      response = await fetch(`${this.baseUrl()}/execute`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ paymentID }),
      });
    }

    const data = await this.readJson(response);
    if (
      !response.ok ||
      !data.trxID ||
      (data.statusCode && data.statusCode !== '0000')
    ) {
      this.logger.error(
        `bKash execute failed: HTTP ${response.status} ${data.statusCode || ''} ${data.statusMessage || ''}`.trim(),
      );
      throw new InternalServerErrorException(
        data.statusMessage || 'Failed to execute bKash payment',
      );
    }

    return { paymentID, trxID: data.trxID };
  }

  private async readJson(response: Response): Promise<{
    id_token?: string;
    paymentID?: string;
    bkashURL?: string;
    trxID?: string;
    statusCode?: string;
    statusMessage?: string;
    errorMessage?: string;
    transactionStatus?: string;
  }> {
    const raw = await response.text();
    try {
      return JSON.parse(raw) as {
        id_token?: string;
        paymentID?: string;
        bkashURL?: string;
        trxID?: string;
        statusCode?: string;
        statusMessage?: string;
        errorMessage?: string;
        transactionStatus?: string;
      };
    } catch {
      this.logger.error(
        `bKash returned a non-JSON response with HTTP ${response.status}`,
      );
      return {
        statusMessage:
          response.status === 429
            ? 'bKash is rate limiting requests. Try again shortly.'
            : 'bKash rejected the payment request',
      };
    }
  }
}
