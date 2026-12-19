export type SpecialtyMediaKey =
  | 'cardiology'
  | 'dermatology'
  | 'pediatrics'
  | 'gynecology'
  | 'orthopedic'
  | 'medicine';

export interface SpecialtyMedia {
  portrait: string;
  hero: string;
  clinic: string;
  consult: string;
  portraitAlt: string;
  heroAlt: string;
}

const MEDIA_VERSION = '20261219';
const PREVIEW_VERSION = '20261219p';

function asset(path: string): string {
  return `${path}?v=${MEDIA_VERSION}`;
}

export function templatePreviewImage(slug: string): string {
  return `/templates/previews/${slug}.webp?v=${PREVIEW_VERSION}`;
}

const MEDIA: Record<SpecialtyMediaKey, SpecialtyMedia> = {
  cardiology: {
    portrait: asset('/templates/cardiology/portrait.webp'),
    hero: asset('/templates/cardiology/hero.webp'),
    clinic: asset('/templates/cardiology/clinic.webp'),
    consult: asset('/templates/cardiology/consult.webp'),
    portraitAlt: 'Cardiologist in a clinical portrait',
    heroAlt: 'Blood pressure and heart health check',
  },
  dermatology: {
    portrait: asset('/templates/dermatology/portrait.webp'),
    hero: asset('/templates/dermatology/hero.webp'),
    clinic: asset('/templates/dermatology/clinic.webp'),
    consult: asset('/templates/dermatology/consult.webp'),
    portraitAlt: 'Dermatologist in a clinical portrait',
    heroAlt: 'Skin treatment in a dermatology clinic',
  },
  pediatrics: {
    portrait: asset('/templates/pediatrics/portrait.webp'),
    hero: asset('/templates/pediatrics/hero.webp'),
    clinic: asset('/templates/pediatrics/clinic.webp'),
    consult: asset('/templates/pediatrics/consult.webp'),
    portraitAlt: 'Pediatrician in a clinical portrait',
    heroAlt: 'Pediatrician examining a child in clinic',
  },
  gynecology: {
    portrait: asset('/templates/gynecology/portrait.webp'),
    hero: asset('/templates/gynecology/hero.webp'),
    clinic: asset('/templates/gynecology/clinic.webp'),
    consult: asset('/templates/gynecology/consult.webp'),
    portraitAlt: 'Gynecologist in a clinical portrait',
    heroAlt: 'Obstetric ultrasound scans in a women’s health clinic',
  },
  orthopedic: {
    portrait: asset('/templates/orthopedic/portrait.webp'),
    hero: asset('/templates/orthopedic/hero.webp'),
    clinic: asset('/templates/orthopedic/clinic.webp'),
    consult: asset('/templates/orthopedic/consult.webp'),
    portraitAlt: 'Orthopedic clinician in a clinical portrait',
    heroAlt: 'Orthopedic review of a knee X-ray',
  },
  medicine: {
    portrait: asset('/templates/medicine/portrait.webp'),
    hero: asset('/templates/medicine/hero.webp'),
    clinic: asset('/templates/medicine/clinic.webp'),
    consult: asset('/templates/medicine/consult.webp'),
    portraitAlt: 'Internal medicine physician in a clinical portrait',
    heroAlt: 'Internal medicine consultation',
  },
};

export function specialtyMediaKey(value?: string | null): SpecialtyMediaKey {
  const key = (value || '').toLowerCase();
  if (key.includes('cardio')) return 'cardiology';
  if (key.includes('derm')) return 'dermatology';
  if (key.includes('pedia')) return 'pediatrics';
  if (key.includes('gyne') || key.includes('obs')) return 'gynecology';
  if (key.includes('ortho')) return 'orthopedic';
  return 'medicine';
}

export function getSpecialtyMedia(value?: string | null): SpecialtyMedia {
  return MEDIA[specialtyMediaKey(value)];
}

export function isSafeMediaUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/templates/') || url.startsWith('/uploads/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
