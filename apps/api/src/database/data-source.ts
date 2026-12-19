import 'reflect-metadata';
import { config as loadEnv } from 'dotenv';
import { DataSource } from 'typeorm';
import { join } from 'path';
import { entities } from './entities';

loadEnv({ path: join(__dirname, '../../.env') });

const databaseUrl = process.env.DATABASE_URL;
const sslMode = (process.env.DB_SSL_MODE || process.env.DATABASE_SSL_MODE || 'disable')
  .toLowerCase()
  .replace(/\s+/g, '');
const useSsl = !['disable', 'notrequire', 'false', '0'].includes(sslMode);
const ssl = useSsl ? { rejectUnauthorized: false } : false;

export const AppDataSource = new DataSource(
  databaseUrl
    ? {
        type: 'postgres',
        url: databaseUrl,
        entities,
        migrations: [join(__dirname, 'migrations/*.{ts,js}')],
        synchronize: false,
        logging: process.env.NODE_ENV === 'development',
        ssl,
      }
    : {
        type: 'postgres',
        host: process.env.DATABASE_HOST || 'localhost',
        port: parseInt(process.env.DATABASE_PORT || '5432', 10),
        username: process.env.DATABASE_USER || 'doctorsite',
        password: process.env.DATABASE_PASSWORD || 'doctorsite',
        database: process.env.DATABASE_NAME || 'doctorsite',
        entities,
        migrations: [join(__dirname, 'migrations/*.{ts,js}')],
        synchronize: false,
        logging: process.env.NODE_ENV === 'development',
        ssl,
      },
);
