import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import type { Application, NextFunction, Request, Response } from 'express';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { friendlyValidationError } from './common/pipes/friendly-validation';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const config = app.get(ConfigService);
  const logger = app.get(Logger);
  app.useLogger(logger);

  app.use(cookieParser());
  const http = app.getHttpAdapter().getInstance() as Application;
  http.disable('x-powered-by');
  // Behind Nginx Proxy Manager (Docker bridge): trust private-network proxies
  // so rate limiting and audit logs see the real client IP.
  http.set('trust proxy', 'loopback, linklocal, uniquelocal');
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    next();
  });
  const corsOrigins = new Set(config.get<string[]>('api.corsOrigins') || []);
  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      if (!origin || corsOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      try {
        const host = new URL(origin).hostname;
        const allowedHost =
          host === 'localhost' ||
          host === '127.0.0.1' ||
          host === 'doctorsite.promiseschool.app' ||
          host === 'www.doctorsite.promiseschool.app' ||
          host === 'doctorpages.promiseschool.app' ||
          host === 'www.doctorpages.promiseschool.app' ||
          host === 'doctorpages.site' ||
          host === 'www.doctorpages.site' ||
          host.endsWith('.doctorsite.localhost') ||
          host.endsWith('.doctorsite.app') ||
          host.endsWith('.doctorpages.site');
        callback(null, allowedHost);
      } catch {
        callback(null, false);
      }
    },
    credentials: true,
  });

  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      exceptionFactory: friendlyValidationError,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());

  // Swagger only in explicit development (or when deliberately enabled).
  const swaggerEnabled =
    process.env.NODE_ENV === 'development' &&
    process.env.ENABLE_SWAGGER !== 'false';
  if (swaggerEnabled) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Doctor Pages API')
      .setDescription('Doctor Pages SaaS platform API')
      .setVersion('1.0')
      .addBearerAuth()
      .addServer('/v1')
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  const port = config.get<number>('api.port') ?? 4000;
  await app.listen(port);
  logger.log(`Doctor Pages API listening on http://localhost:${port}`);
  if (swaggerEnabled) {
    logger.log(`Swagger docs at http://localhost:${port}/api/docs`);
  }
}

void bootstrap();
