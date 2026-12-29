import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import compression from 'compression';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { AuthController } from './auth';
import { checkEnv, db, env, isDesktop, isProd, limiter } from './core';
import { HealthController } from './health';
import { RecordsController } from './records';
import { PrescriptionsController } from './rx';
import { DeliveryController, PublicController } from './delivery';
import { WriterController } from './templates';
import { CatalogCopy } from './catalog';
import { ItemsController } from './items';
import { checkPartner } from './partner';
import { ChambersController } from './chambers';
import { DeskController } from './desk';
import { lockOldRows } from './locked';
import { canOpenPages } from './pdf';
import { Scribe } from './scribe';
import { SessionsController } from './sessions';
import { SyncGateway } from './sync';

import { CrmController, CrmProfileController } from './crm';
import { ModelsController } from './models';

const crm = process.env.DOCPRESS_CRM === '1';

@Module({ controllers: [HealthController, ItemsController, RecordsController, SessionsController, PrescriptionsController, DeliveryController, PublicController, WriterController, ...(crm ? [CrmController, CrmProfileController] : [AuthController, ChambersController, DeskController, ModelsController])], providers: [SyncGateway, Scribe, CatalogCopy] })
class AppModule {}

async function main() {
  checkEnv();
  if (crm && env('CRM_BRIDGE_SECRET').length < 32) throw new Error('CRM_BRIDGE_SECRET must be at least 32 characters');
  checkPartner();
  if (process.env.AI_PROVIDER === 'fake') console.warn('AI_PROVIDER=fake: AI output is dummy text. Do not use with patients.');
  else if (!process.env.GEMINI_API_KEY && !isDesktop) console.warn('GEMINI_API_KEY is empty: transcription and dictation will fail until it is set.');
  if (!process.env.AUDIO_KEY) console.warn('AUDIO_KEY is empty: recordings are stored unencrypted.');

  if (!canOpenPages()) console.warn('No Chrome or Chromium found: prescription PDFs and sending are off. Install one or set CHROME_PATH.');

  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ['error', 'warn'] });
  // Behind a reverse proxy the real client address is in X-Forwarded-For.
  if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
  app.use(compression());

  const general = limiter(Number(process.env.RATE_LIMIT ?? 600), 60_000);
  const auth = limiter(Number(process.env.AUTH_RATE_LIMIT ?? 30), 5 * 60_000);
  app.use((req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip ?? '';
    if (!general(ip) || (req.method === 'POST' && req.path.startsWith('/auth/') && !auth(ip))) return void res.status(429).json({ message: 'Too many requests. Please slow down.' });
    res.setHeader('Cache-Control', 'no-store');
    const started = Date.now();
    // Path only: query strings can contain patient names. Patient links are secrets.
    res.on('finish', () => { if (req.path !== '/health') console.log(`${req.method} ${req.path.replace(/^\/p\/.+/, '/p/***')} ${res.statusCode} ${Date.now() - started}ms`); });
    next();
  });
  app.useBodyParser('json', { limit: '6mb' });
  app.enableCors({ origin: env('WEB_ORIGIN').split(','), maxAge: 86400 });
  app.enableShutdownHooks();
  if (isProd && process.env.GOOGLE_CLIENT_ID) env('API_PUBLIC_URL');

  // Fake entries so a development install can be tried before a real list is imported.
  if (!isProd && !(await db.medicine.count({ where: { isSample: true } }))) {
    await db.medicine.createMany({
      data: [
        { brand: 'Sample Para', generic: 'Sample generic A', strength: '500 mg', form: 'Tablet', isSample: true },
        { brand: 'Sample Para', generic: 'Sample generic A', strength: '120 mg/5 ml', form: 'Syrup', isSample: true },
        { brand: 'Sample Cef', generic: 'Sample generic B', strength: '200 mg', form: 'Capsule', isSample: true },
      ],
    });
  }
  const locked = await lockOldRows(db);
  if (locked) console.log(`encrypted ${locked} older records`);
  await app.listen(Number(process.env.PORT || 4000), process.env.BIND_HOST || (isDesktop ? '127.0.0.1' : '0.0.0.0'));
  console.log(`API listening on ${process.env.PORT || 4000}`);
}
void main();
