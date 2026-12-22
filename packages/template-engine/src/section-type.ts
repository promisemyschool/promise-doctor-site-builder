import type { SectionType } from './types';

const SECTION_ALIASES: Record<string, SectionType> = {
  hero: 'hero',
  about: 'doctor-profile',
  'doctor-profile': 'doctor-profile',
  credentials: 'qualifications',
  qualifications: 'qualifications',
  experience: 'experience',
  specialties: 'specialties',
  services: 'services',
  'hospital-affiliations': 'hospital-affiliations',
  chambers: 'chambers',
  appointments: 'appointment-booking',
  'appointment-booking': 'appointment-booking',
  testimonials: 'testimonials',
  blog: 'blog-posts',
  'blog-posts': 'blog-posts',
  faq: 'faq',
  gallery: 'gallery',
  videos: 'videos',
  video: 'videos',
  'patient-guides': 'patient-guides',
  guides: 'patient-guides',
  education: 'patient-guides',
  'social-platforms': 'social-platforms',
  social: 'social-platforms',
  contact: 'contact',
  cta: 'cta',
};

export function normalizeSectionType(type: string): SectionType | null {
  return SECTION_ALIASES[type] || null;
}
