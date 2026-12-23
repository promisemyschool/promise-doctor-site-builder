export type SpecialtyMediaKey =
  | 'cardiology'
  | 'dermatology'
  | 'pediatrics'
  | 'gynecology'
  | 'orthopedic'
  | 'medicine'
  | 'general'
  | 'dental'
  | 'surgery'
  | 'ophthalmology'
  | 'psychiatry'
  | 'ent'
  | 'neurology';

export interface SpecialtyMedia {
  portrait: string;
  hero: string;
  clinic: string;
  consult: string;
  portraitAlt: string;
  heroAlt: string;
  /** CSS object-position that keeps the face in frame when the portrait is cropped. */
  portraitFocus?: string;
}

const MEDIA_VERSION = '20261219';
const PREVIEW_VERSION = '20261224a';

function asset(path: string): string {
  return `${path}?v=${MEDIA_VERSION}`;
}

export function templatePreviewImage(slug: string): string {
  return `/templates/previews/${slug}.webp?v=${PREVIEW_VERSION}`;
}

function mediaFor(
  key: SpecialtyMediaKey,
  portraitAlt: string,
  heroAlt: string,
  /** Whose portrait to show; must suit the demo doctor's name. */
  portraitOf: SpecialtyMediaKey = key,
): SpecialtyMedia {
  return {
    portrait: asset(`/templates/${portraitOf}/portrait.webp`),
    hero: asset(`/templates/${key}/hero.webp`),
    clinic: asset(`/templates/${key}/clinic.webp`),
    consult: asset(`/templates/${key}/consult.webp`),
    portraitAlt,
    heroAlt,
  };
}

const MEDIA: Record<SpecialtyMediaKey, SpecialtyMedia> = {
  cardiology: mediaFor(
    'cardiology',
    'Cardiologist in a clinical portrait',
    'Blood pressure and heart health check',
  ),
  dermatology: mediaFor(
    'dermatology',
    'Dermatologist in a clinical portrait',
    'Skin treatment in a dermatology clinic',
  ),
  pediatrics: {
    ...mediaFor(
      'pediatrics',
      'Pediatrician in a clinical portrait',
      'Pediatrician examining a child in clinic',
    ),
    portraitFocus: '66% 12%',
  },
  gynecology: mediaFor(
    'gynecology',
    'Gynecologist in a clinical portrait',
    'Obstetric ultrasound scans in a women’s health clinic',
  ),
  orthopedic: mediaFor(
    'orthopedic',
    'Orthopedic clinician in a clinical portrait',
    'Orthopedic review of a knee X-ray',
  ),
  medicine: mediaFor(
    'medicine',
    'Internal medicine physician in a clinical portrait',
    'Internal medicine consultation',
  ),
  general: mediaFor(
    'general',
    'Family physician in a clinical portrait',
    'General practice consultation',
  ),
  dental: mediaFor(
    'dental',
    'Dentist in a clinical portrait',
    'Dental clinic consultation',
    'gynecology',
  ),
  surgery: mediaFor(
    'surgery',
    'Surgeon in a clinical portrait',
    'Surgical consultation',
  ),
  ophthalmology: mediaFor(
    'ophthalmology',
    'Ophthalmologist in a clinical portrait',
    'Eye clinic consultation',
    'gynecology',
  ),
  psychiatry: mediaFor(
    'psychiatry',
    'Psychiatrist in a clinical portrait',
    'Calm psychiatric consultation room',
    'gynecology',
  ),
  ent: mediaFor(
    'ent',
    'ENT specialist in a clinical portrait',
    'ENT clinic consultation',
  ),
  neurology: mediaFor(
    'neurology',
    'Neurologist in a clinical portrait',
    'Neurology consultation',
  ),
};

export function specialtyMediaKey(value?: string | null): SpecialtyMediaKey {
  const key = (value || '').toLowerCase();
  if (key.includes('cardio')) return 'cardiology';
  if (key.includes('derm')) return 'dermatology';
  if (key.includes('pedia')) return 'pediatrics';
  if (key.includes('gyne') || key.includes('obs')) return 'gynecology';
  if (key.includes('ortho')) return 'orthopedic';
  if (key.includes('dent')) return 'dental';
  if (key.includes('surg')) return 'surgery';
  if (key.includes('ophthal') || key.includes('eye')) return 'ophthalmology';
  if (key.includes('psych')) return 'psychiatry';
  if (key.includes('ent') || key.includes('otolar')) return 'ent';
  if (key.includes('neuro')) return 'neurology';
  if (key.includes('general') || key.includes('family')) return 'general';
  return 'medicine';
}

export function getSpecialtyMedia(value?: string | null): SpecialtyMedia {
  return MEDIA[specialtyMediaKey(value)];
}

export function isSafeMediaUrl(url: string): boolean {
  if (!url) return false;
  if (
    url.startsWith('/templates/') ||
    url.startsWith('/uploads/') ||
    url.startsWith('/v1/media/')
  ) {
    return true;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:') return true;
    if (parsed.protocol !== 'http:') return false;
    return (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.pathname.startsWith('/v1/media/')
    );
  } catch {
    return false;
  }
}
