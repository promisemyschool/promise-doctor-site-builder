import type { Kit } from '../../types';
import type { KitModule } from './types';
import { cardio } from '../cardio';
import { dermatology } from '../dermatology';
import { pediatrics } from '../pediatrics';
import { gynecology } from '../gynecology';
import { orthopedic } from '../orthopedic';
import { medicine } from '../medicine';
import { general } from '../general';
import { dental } from '../dental';
import { surgery } from '../surgery';
import { ophthalmology } from '../ophthalmology';
import { psychiatry } from '../psychiatry';
import { ent } from '../ent';
import { neurology } from '../neurology';

export const KITS: Record<Kit, KitModule> = {
  cardio,
  dermatology,
  pediatrics,
  gynecology,
  orthopedic,
  medicine,
  general,
  dental,
  surgery,
  ophthalmology,
  psychiatry,
  ent,
  neurology,
};
