export default () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  platform: {
    name: process.env.PLATFORM_NAME || 'Doctor Pages',
    domain: process.env.PLATFORM_DOMAIN || 'doctorsite.app',
    localDomain: process.env.PLATFORM_LOCAL_DOMAIN || 'doctorsite.localhost',
  },
  api: {
    port: parseInt(process.env.API_PORT || '4000', 10),
    url: process.env.API_URL || 'http://localhost:4000',
    webUrl: process.env.WEB_URL || 'http://localhost:3000',
    corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
  },
  database: {
    host: process.env.DATABASE_HOST || 'localhost',
    port: parseInt(process.env.DATABASE_PORT || '5432', 10),
    username: process.env.DATABASE_USER || 'doctorsite',
    password: process.env.DATABASE_PASSWORD || 'doctorsite',
    name: process.env.DATABASE_NAME || 'doctorsite',
    url: process.env.DATABASE_URL,
    sslMode:
      process.env.DB_SSL_MODE || process.env.DATABASE_SSL_MODE || 'disable',
  },
  redis: {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    url: process.env.REDIS_URL,
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  security: {
    dataEncryptionKey: process.env.DATA_ENCRYPTION_KEY,
  },
  uploads: {
    root: process.env.UPLOAD_ROOT || 'uploads',
  },
  maps: {
    apiKey: process.env.GOOGLE_MAPS_API_KEY || '',
  },
  seed: {
    adminEmail: process.env.SEED_ADMIN_EMAIL,
    adminPassword: process.env.SEED_ADMIN_PASSWORD,
    adminName: process.env.SEED_ADMIN_NAME,
  },
  mail: {
    smtpHost: process.env.SMTP_HOST || '',
    smtpPort: parseInt(process.env.SMTP_PORT || '587', 10),
    smtpSecure: process.env.SMTP_SECURE === 'true',
    smtpUser: process.env.SMTP_USER || '',
    smtpPassword: process.env.SMTP_PASSWORD || '',
    from: process.env.SMTP_FROM || 'Doctor Pages <noreply@doctorpages.site>',
  },
  captcha: {
    turnstileSecret: process.env.TURNSTILE_SECRET_KEY || '',
  },
  ssl: {
    provisionerToken: process.env.SSL_PROVISIONER_TOKEN || '',
    serverIps: (process.env.PUBLIC_SERVER_IPS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  },
  sms: {
    sendUrl:
      process.env.TELNET_SMS_SEND_URL ||
      'https://api.sms.telnet.com.bd/api/send-sms',
    apiToken: process.env.TELNET_SMS_API_TOKEN || '',
    cli: process.env.TELNET_SMS_CLI || '',
  },
  bkash: {
    baseUrl:
      process.env.BKASH_BASE_URL ||
      'https://tokenized.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout',
    username: process.env.BKASH_USER_NAME,
    password: process.env.BKASH_PASSWORD,
    appKey: process.env.BKASH_APP_KEY,
    appSecret: process.env.BKASH_APP_SECRET,
    tokenCacheKey: process.env.BKASH_TOKEN_CACHE_KEY || 'BKASH_ACCESS_TOKEN',
    mock: process.env.BKASH_MOCK === 'true',
    callbackBaseUrl: process.env.BKASH_CALLBACK_BASE_URL,
    callbackUrl: process.env.BKASH_CALLBACK_URL,
  },
});
