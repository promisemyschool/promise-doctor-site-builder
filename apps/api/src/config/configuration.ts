export default () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  platform: {
    name: process.env.PLATFORM_NAME || 'DoctorSite',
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
    sslMode: process.env.DB_SSL_MODE || process.env.DATABASE_SSL_MODE || 'disable',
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
  seed: {
    adminEmail: process.env.SEED_ADMIN_EMAIL,
    adminPassword: process.env.SEED_ADMIN_PASSWORD,
    adminName: process.env.SEED_ADMIN_NAME,
  },
});
