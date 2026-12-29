import { Controller, Get, Param, Res } from '@nestjs/common';
import type { Response } from 'express';
import { statSync } from 'node:fs';
import { resolve } from 'node:path';
import { fail } from './core';
import { MODEL_FILES, localSttInstalled, modelDir } from './local-stt';

/** The phone downloads the free speech model from here. The model is public, so no sign-in. */
@Controller('models/bn')
export class ModelsController {
  @Get()
  list() {
    if (!localSttInstalled()) throw fail(503, 'The speech model is not installed on the server');
    return { files: MODEL_FILES.map((name) => ({ name, size: statSync(resolve(modelDir(), name)).size })) };
  }

  @Get(':name')
  file(@Param('name') name: string, @Res() res: Response) {
    if (!MODEL_FILES.includes(name) || !localSttInstalled()) throw fail(404, 'Not found');
    res.sendFile(resolve(modelDir(), name));
  }
}
