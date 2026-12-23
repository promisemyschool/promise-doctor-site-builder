import type { SpecialityKit } from '../types';
import type { SpecialityPack } from './pack';
import { DERMATOLOGY } from './dermatology';
import { PEDIATRICS } from './pediatrics';
import { GYNECOLOGY } from './gynecology';
import { ORTHOPEDIC } from './orthopedic';
import { MEDICINE } from './medicine';
import { GENERAL } from './general';
import { DENTAL } from './dental';
import { SURGERY } from './surgery';
import { OPHTHALMOLOGY } from './ophthalmology';
import { PSYCHIATRY } from './psychiatry';
import { ENT } from './ent';
import { NEUROLOGY } from './neurology';

export const PACKS: Record<SpecialityKit, SpecialityPack> = {
  dermatology: DERMATOLOGY,
  pediatrics: PEDIATRICS,
  gynecology: GYNECOLOGY,
  orthopedic: ORTHOPEDIC,
  medicine: MEDICINE,
  general: GENERAL,
  dental: DENTAL,
  surgery: SURGERY,
  ophthalmology: OPHTHALMOLOGY,
  psychiatry: PSYCHIATRY,
  ent: ENT,
  neurology: NEUROLOGY,
};
