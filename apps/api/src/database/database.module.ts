import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { entities } from './entities';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = config.get<string>('database.url');
        const sslMode = (config.get<string>('database.sslMode') || 'disable')
          .toLowerCase()
          .replace(/\s+/g, '');
        const useSsl = !['disable', 'notrequire', 'false', '0'].includes(sslMode);
        const base = {
          type: 'postgres' as const,
          entities,
          synchronize: false,
          autoLoadEntities: false,
          logging: config.get<string>('nodeEnv') === 'development',
          ssl: useSsl ? { rejectUnauthorized: false } : false,
        };

        if (url) {
          return { ...base, url };
        }

        return {
          ...base,
          host: config.get<string>('database.host'),
          port: config.get<number>('database.port'),
          username: config.get<string>('database.username'),
          password: config.get<string>('database.password'),
          database: config.get<string>('database.name'),
        };
      },
    }),
  ],
})
export class DatabaseModule {}
