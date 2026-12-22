import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PLATFORM_NAME: z.string().default('Doctor Pages'),
  PLATFORM_DOMAIN: z.string().default('doctorsite.app'),
  PLATFORM_LOCAL_DOMAIN: z.string().default('doctorsite.localhost'),

  API_PORT: z.coerce.number().default(4000),
  API_URL: z.string().default('http://localhost:4000'),
  WEB_URL: z.string().default('http://localhost:3000'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),

  DATABASE_HOST: z.string().default('localhost'),
  DATABASE_PORT: z.coerce.number().default(5432),
  DATABASE_USER: z.string().default('doctorsite'),
  DATABASE_PASSWORD: z.string().default('doctorsite'),
  DATABASE_NAME: z.string().default('doctorsite'),
  DATABASE_URL: z.string().optional(),
  DB_SSL_MODE: z.string().optional(),
  DATABASE_SSL_MODE: z.string().optional(),

  REDIS_HOST: z.string().default('127.0.0.1'),
  REDIS_PORT: z.coerce.number().default(6379),
  REDIS_URL: z.string().optional(),

  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  DATA_ENCRYPTION_KEY: z.string().min(32).optional(),
  UPLOAD_ROOT: z.string().optional(),

  SEED_ADMIN_EMAIL: z.string().email().optional(),
  SEED_ADMIN_PASSWORD: z.string().optional(),
  SEED_ADMIN_NAME: z.string().optional(),

  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_SECURE: z.string().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_FROM: z.string().optional(),
  TURNSTILE_SECRET_KEY: z.string().optional(),
  SSL_PROVISIONER_TOKEN: z.string().min(32).optional(),
  PUBLIC_SERVER_IPS: z.string().optional(),
  ENABLE_SWAGGER: z.string().optional(),
  TELNET_SMS_SEND_URL: z.string().optional(),
  TELNET_SMS_API_TOKEN: z.string().optional(),
  TELNET_SMS_CLI: z.string().optional(),

  BKASH_BASE_URL: z.string().optional(),
  BKASH_USER_NAME: z.string().optional(),
  BKASH_PASSWORD: z.string().optional(),
  BKASH_APP_KEY: z.string().optional(),
  BKASH_APP_SECRET: z.string().optional(),
  BKASH_TOKEN_CACHE_KEY: z.string().optional(),
  BKASH_MOCK: z.string().optional(),
  BKASH_CALLBACK_BASE_URL: z.string().optional(),
  BKASH_CALLBACK_URL: z.string().optional(),
  GOOGLE_MAPS_API_KEY: z.string().optional(),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const formatted = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Environment validation failed:\n${formatted}`);
  }
  return result.data;
}
