import { Controller, Get } from '@nestjs/common';
import { db, fail } from './core';

@Controller('health')
export class HealthController {
  @Get()
  async health() {
    try {
      await db.$queryRaw`SELECT 1`;
    } catch {
      throw fail(503, 'Database unavailable');
    }
    return { ok: true };
  }
}
