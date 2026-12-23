import type {
  LayoutStyle,
  RevealAnimation,
  TemplateDefinition,
  ThemeConfig,
} from '../types';
import {
  defaultPages,
  makeSection,
  resetSectionIds,
  specialtyDefaults,
} from './sample-data';
import { getSpecialtyMedia, templatePreviewImage } from '../media';
import { FONT_OPTIONS } from '../fonts';
import { withDemoExtras } from './demo-extras';
import { mazharReferenceTemplate } from './reference-mazhar';

type SpecialtyKey =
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

const themes: Record<SpecialtyKey, ThemeConfig[]> = {
  cardiology: [
    {
      primaryColor: '#00766b',
      secondaryColor: '#112f42',
      accentColor: '#10a997',
      backgroundColor: '#fffefa',
      surfaceColor: '#ffffff',
      textColor: '#112f42',
      mutedTextColor: '#49616e',
      borderRadius: '16px',
    },
    {
      primaryColor: '#1d4ed8',
      secondaryColor: '#1e3a8a',
      accentColor: '#3b82f6',
      backgroundColor: '#f8fafc',
      surfaceColor: '#ffffff',
      textColor: '#0f172a',
      mutedTextColor: '#64748b',
      borderRadius: '10px',
    },
    {
      primaryColor: '#0f766e',
      secondaryColor: '#115e59',
      accentColor: '#14b8a6',
      backgroundColor: '#f4faf8',
      surfaceColor: '#ffffff',
      textColor: '#0f172a',
      mutedTextColor: '#64748b',
      borderRadius: '16px',
    },
  ],
  dermatology: [
    {
      primaryColor: '#9d174d',
      secondaryColor: '#831843',
      accentColor: '#db2777',
      backgroundColor: '#fff7fb',
      surfaceColor: '#ffffff',
      textColor: '#1f1230',
      mutedTextColor: '#6b7280',
      borderRadius: '18px',
    },
    {
      primaryColor: '#0f766e',
      secondaryColor: '#115e59',
      accentColor: '#5eead4',
      backgroundColor: '#f4faf8',
      surfaceColor: '#ffffff',
      textColor: '#134e4a',
      mutedTextColor: '#64748b',
      borderRadius: '12px',
    },
    {
      primaryColor: '#be185d',
      secondaryColor: '#9d174d',
      accentColor: '#f472b6',
      backgroundColor: '#fff5f8',
      surfaceColor: '#ffffff',
      textColor: '#1f1230',
      mutedTextColor: '#6b7280',
      borderRadius: '14px',
    },
  ],
  pediatrics: [
    {
      primaryColor: '#059669',
      secondaryColor: '#047857',
      accentColor: '#34d399',
      backgroundColor: '#f3fbf7',
      surfaceColor: '#ffffff',
      textColor: '#064e3b',
      mutedTextColor: '#64748b',
      borderRadius: '20px',
    },
    {
      primaryColor: '#0284c7',
      secondaryColor: '#0369a1',
      accentColor: '#38bdf8',
      backgroundColor: '#f0f9ff',
      surfaceColor: '#ffffff',
      textColor: '#0c4a6e',
      mutedTextColor: '#64748b',
      borderRadius: '16px',
    },
    {
      primaryColor: '#0d9488',
      secondaryColor: '#0f766e',
      accentColor: '#2dd4bf',
      backgroundColor: '#f0fdfa',
      surfaceColor: '#ffffff',
      textColor: '#134e4a',
      mutedTextColor: '#64748b',
      borderRadius: '18px',
    },
  ],
  gynecology: [
    {
      primaryColor: '#c2410c',
      secondaryColor: '#9a3412',
      accentColor: '#fb923c',
      backgroundColor: '#fffaf5',
      surfaceColor: '#ffffff',
      textColor: '#431407',
      mutedTextColor: '#78716c',
      borderRadius: '14px',
    },
    {
      primaryColor: '#9f1239',
      secondaryColor: '#881337',
      accentColor: '#fb7185',
      backgroundColor: '#fff1f2',
      surfaceColor: '#ffffff',
      textColor: '#4c0519',
      mutedTextColor: '#6b7280',
      borderRadius: '16px',
    },
    {
      primaryColor: '#b45309',
      secondaryColor: '#92400e',
      accentColor: '#f59e0b',
      backgroundColor: '#fffbeb',
      surfaceColor: '#ffffff',
      textColor: '#451a03',
      mutedTextColor: '#78716c',
      borderRadius: '12px',
    },
  ],
  orthopedic: [
    {
      primaryColor: '#334155',
      secondaryColor: '#1e293b',
      accentColor: '#64748b',
      backgroundColor: '#f8fafc',
      surfaceColor: '#ffffff',
      textColor: '#0f172a',
      mutedTextColor: '#64748b',
      borderRadius: '8px',
    },
    {
      primaryColor: '#b45309',
      secondaryColor: '#78350f',
      accentColor: '#d97706',
      backgroundColor: '#fffbeb',
      surfaceColor: '#ffffff',
      textColor: '#1c1917',
      mutedTextColor: '#78716c',
      borderRadius: '10px',
    },
    {
      primaryColor: '#166534',
      secondaryColor: '#14532d',
      accentColor: '#22c55e',
      backgroundColor: '#f7fef9',
      surfaceColor: '#ffffff',
      textColor: '#052e16',
      mutedTextColor: '#64748b',
      borderRadius: '12px',
    },
  ],
  medicine: [
    {
      primaryColor: '#0f766e',
      secondaryColor: '#115e59',
      accentColor: '#14b8a6',
      backgroundColor: '#f4faf8',
      surfaceColor: '#ffffff',
      textColor: '#0f172a',
      mutedTextColor: '#64748b',
      borderRadius: '12px',
    },
    {
      primaryColor: '#1e40af',
      secondaryColor: '#1e3a8a',
      accentColor: '#60a5fa',
      backgroundColor: '#f8fafc',
      surfaceColor: '#ffffff',
      textColor: '#0f172a',
      mutedTextColor: '#64748b',
      borderRadius: '10px',
    },
    {
      primaryColor: '#0e7490',
      secondaryColor: '#155e75',
      accentColor: '#22d3ee',
      backgroundColor: '#ecfeff',
      surfaceColor: '#ffffff',
      textColor: '#083344',
      mutedTextColor: '#64748b',
      borderRadius: '14px',
    },
  ],
  general: [
    {
      primaryColor: '#2f6b3a',
      secondaryColor: '#1f4a28',
      accentColor: '#84a98c',
      backgroundColor: '#f6faf6',
      surfaceColor: '#ffffff',
      textColor: '#1b2e1f',
      mutedTextColor: '#5c6b60',
      borderRadius: '12px',
    },
    {
      primaryColor: '#3f6212',
      secondaryColor: '#365314',
      accentColor: '#a3e635',
      backgroundColor: '#f7fee7',
      surfaceColor: '#ffffff',
      textColor: '#1a2e05',
      mutedTextColor: '#4d7c0f',
      borderRadius: '10px',
    },
    {
      primaryColor: '#0f766e',
      secondaryColor: '#115e59',
      accentColor: '#5eead4',
      backgroundColor: '#f0fdfa',
      surfaceColor: '#ffffff',
      textColor: '#134e4a',
      mutedTextColor: '#64748b',
      borderRadius: '14px',
    },
  ],
  dental: [
    {
      primaryColor: '#0f766e',
      secondaryColor: '#134e4a',
      accentColor: '#2dd4bf',
      backgroundColor: '#f4fbfa',
      surfaceColor: '#ffffff',
      textColor: '#042f2e',
      mutedTextColor: '#5b716e',
      borderRadius: '16px',
    },
    {
      primaryColor: '#0284c7',
      secondaryColor: '#075985',
      accentColor: '#38bdf8',
      backgroundColor: '#f0f9ff',
      surfaceColor: '#ffffff',
      textColor: '#0c4a6e',
      mutedTextColor: '#64748b',
      borderRadius: '12px',
    },
    {
      primaryColor: '#1a1a1a',
      secondaryColor: '#111111',
      accentColor: '#d6d3d1',
      backgroundColor: '#fafaf9',
      surfaceColor: '#ffffff',
      textColor: '#1c1917',
      mutedTextColor: '#78716c',
      borderRadius: '8px',
    },
  ],
  surgery: [
    {
      primaryColor: '#0a1733',
      secondaryColor: '#111827',
      accentColor: '#c9a227',
      backgroundColor: '#f8fafc',
      surfaceColor: '#ffffff',
      textColor: '#0f172a',
      mutedTextColor: '#64748b',
      borderRadius: '8px',
    },
    {
      primaryColor: '#0f766e',
      secondaryColor: '#115e59',
      accentColor: '#14b8a6',
      backgroundColor: '#f8fafc',
      surfaceColor: '#ffffff',
      textColor: '#0f172a',
      mutedTextColor: '#64748b',
      borderRadius: '10px',
    },
    {
      primaryColor: '#b91c1c',
      secondaryColor: '#7f1d1d',
      accentColor: '#f87171',
      backgroundColor: '#fff5f5',
      surfaceColor: '#ffffff',
      textColor: '#450a0a',
      mutedTextColor: '#7f1d1d',
      borderRadius: '10px',
    },
  ],
  ophthalmology: [
    {
      primaryColor: '#4338ca',
      secondaryColor: '#312e81',
      accentColor: '#818cf8',
      backgroundColor: '#eef2ff',
      surfaceColor: '#ffffff',
      textColor: '#1e1b4b',
      mutedTextColor: '#6366f1',
      borderRadius: '14px',
    },
    {
      primaryColor: '#1d4ed8',
      secondaryColor: '#1e3a8a',
      accentColor: '#60a5fa',
      backgroundColor: '#f8fafc',
      surfaceColor: '#ffffff',
      textColor: '#0f172a',
      mutedTextColor: '#64748b',
      borderRadius: '12px',
    },
    {
      primaryColor: '#0e7490',
      secondaryColor: '#155e75',
      accentColor: '#22d3ee',
      backgroundColor: '#ecfeff',
      surfaceColor: '#ffffff',
      textColor: '#083344',
      mutedTextColor: '#64748b',
      borderRadius: '16px',
    },
  ],
  psychiatry: [
    {
      primaryColor: '#0369a1',
      secondaryColor: '#0c4a6e',
      accentColor: '#7dd3fc',
      backgroundColor: '#f0f9ff',
      surfaceColor: '#ffffff',
      textColor: '#0c4a6e',
      mutedTextColor: '#64748b',
      borderRadius: '20px',
    },
    {
      primaryColor: '#0f766e',
      secondaryColor: '#115e59',
      accentColor: '#99f6e4',
      backgroundColor: '#f4faf8',
      surfaceColor: '#ffffff',
      textColor: '#134e4a',
      mutedTextColor: '#64748b',
      borderRadius: '18px',
    },
    {
      primaryColor: '#6d28d9',
      secondaryColor: '#5b21b6',
      accentColor: '#c4b5fd',
      backgroundColor: '#f5f3ff',
      surfaceColor: '#ffffff',
      textColor: '#2e1065',
      mutedTextColor: '#6b7280',
      borderRadius: '16px',
    },
  ],
  ent: [
    {
      primaryColor: '#0d9488',
      secondaryColor: '#115e59',
      accentColor: '#5eead4',
      backgroundColor: '#f0fdfa',
      surfaceColor: '#ffffff',
      textColor: '#134e4a',
      mutedTextColor: '#64748b',
      borderRadius: '14px',
    },
    {
      primaryColor: '#0369a1',
      secondaryColor: '#0c4a6e',
      accentColor: '#38bdf8',
      backgroundColor: '#f0f9ff',
      surfaceColor: '#ffffff',
      textColor: '#0c4a6e',
      mutedTextColor: '#64748b',
      borderRadius: '12px',
    },
    {
      primaryColor: '#334155',
      secondaryColor: '#1e293b',
      accentColor: '#94a3b8',
      backgroundColor: '#f8fafc',
      surfaceColor: '#ffffff',
      textColor: '#0f172a',
      mutedTextColor: '#64748b',
      borderRadius: '10px',
    },
  ],
  neurology: [
    {
      primaryColor: '#6d28d9',
      secondaryColor: '#4c1d95',
      accentColor: '#a78bfa',
      backgroundColor: '#f5f3ff',
      surfaceColor: '#ffffff',
      textColor: '#2e1065',
      mutedTextColor: '#6b7280',
      borderRadius: '14px',
    },
    {
      primaryColor: '#1e3a8a',
      secondaryColor: '#1e40af',
      accentColor: '#818cf8',
      backgroundColor: '#eef2ff',
      surfaceColor: '#ffffff',
      textColor: '#1e1b4b',
      mutedTextColor: '#64748b',
      borderRadius: '12px',
    },
    {
      primaryColor: '#0f172a',
      secondaryColor: '#1e293b',
      accentColor: '#38bdf8',
      backgroundColor: '#f8fafc',
      surfaceColor: '#ffffff',
      textColor: '#0f172a',
      mutedTextColor: '#64748b',
      borderRadius: '10px',
    },
  ],
};

const layouts: LayoutStyle[] = [
  'split-hero',
  'editorial',
  'centered-hero',
  'overlay-hero',
  'minimal',
  'bold-bands',
];

/**
 * What each layout ships with: which hero display it opens on and how content appears on
 * scroll. Doctors can change both in the builder; these are only the starting point.
 * Bold-bands avoids slide reveals because its bands run edge to edge.
 */
export const LAYOUT_DEFAULTS: Record<
  LayoutStyle,
  { heroDisplay: 'portrait' | 'banner'; reveal: RevealAnimation }
> = {
  'split-hero': {
    heroDisplay: 'portrait',
    reveal: { style: 'fade-up', duration: 'normal', stagger: true, once: true, easing: 'ease-out' },
  },
  editorial: {
    heroDisplay: 'portrait',
    reveal: { style: 'fade', duration: 'normal', stagger: false, once: true, easing: 'ease-out' },
  },
  'centered-hero': {
    heroDisplay: 'portrait',
    reveal: { style: 'zoom', duration: 'normal', stagger: true, once: true, easing: 'ease-out' },
  },
  'overlay-hero': {
    heroDisplay: 'banner',
    reveal: { style: 'fade-up', duration: 'slow', stagger: true, once: true, easing: 'ease-out' },
  },
  minimal: {
    heroDisplay: 'portrait',
    reveal: { style: 'fade', duration: 'fast', stagger: false, once: true, easing: 'ease-out' },
  },
  'bold-bands': {
    heroDisplay: 'portrait',
    reveal: { style: 'fade-up', duration: 'fast', stagger: true, once: true, easing: 'ease-out' },
  },
  // Its sections bring their own motion, so the shared reveal stays off.
  signature: {
    heroDisplay: 'portrait',
    reveal: { style: 'none', duration: 'normal', stagger: false, once: true, easing: 'ease-out' },
  },
};

const layoutFonts: Record<
  LayoutStyle,
  { heading: string; body: string }
> = {
  'split-hero': {
    heading: FONT_OPTIONS[0].stack,
    body: FONT_OPTIONS[0].stack,
  },
  editorial: {
    heading: FONT_OPTIONS.find((f) => f.id === 'source-serif')!.stack,
    body: FONT_OPTIONS.find((f) => f.id === 'source-sans')!.stack,
  },
  'centered-hero': {
    heading: FONT_OPTIONS.find((f) => f.id === 'outfit')!.stack,
    body: FONT_OPTIONS.find((f) => f.id === 'outfit')!.stack,
  },
  'overlay-hero': {
    heading: FONT_OPTIONS.find((f) => f.id === 'fraunces')!.stack,
    body: FONT_OPTIONS.find((f) => f.id === 'nunito-sans')!.stack,
  },
  minimal: {
    heading: FONT_OPTIONS.find((f) => f.id === 'libre-baskerville')!.stack,
    body: FONT_OPTIONS.find((f) => f.id === 'ibm-plex')!.stack,
  },
  'bold-bands': {
    heading: FONT_OPTIONS.find((f) => f.id === 'ibm-plex')!.stack,
    body: FONT_OPTIONS.find((f) => f.id === 'ibm-plex')!.stack,
  },
  signature: {
    heading: FONT_OPTIONS.find((f) => f.id === 'fraunces')!.stack,
    body: FONT_OPTIONS.find((f) => f.id === 'dm-sans')!.stack,
  },
};

const specialtyMeta: Record<
  SpecialtyKey,
  { label: string; doctor: string; headline: string; sub: string }
> = {
  cardiology: {
    label: 'Cardiology',
    doctor: 'Dr. Rahim Chowdhury',
    headline: 'Heart care with clarity and calm',
    sub: 'Preventive cardiology, hypertension clinics, and thoughtful long-term follow-up.',
  },
  dermatology: {
    label: 'Dermatology',
    doctor: 'Dr. Nadia Karim',
    headline: 'Healthy skin, confident living',
    sub: 'Medical and aesthetic dermatology grounded in evidence and careful diagnosis.',
  },
  pediatrics: {
    label: 'Pediatrics',
    doctor: 'Dr. Farhana Islam',
    headline: 'Gentle care for growing children',
    sub: 'Well-child visits, vaccination guidance, and developmental support for families.',
  },
  gynecology: {
    label: 'Gynecology',
    doctor: 'Dr. Samira Chowdhury',
    headline: "Women's health, thoughtfully guided",
    sub: 'Antenatal care, screening, and consultations in a respectful clinical setting.',
  },
  orthopedic: {
    label: 'Orthopedics',
    doctor: 'Dr. Imran Hossain',
    headline: 'Restore movement. Reduce pain.',
    sub: 'Joint clinics, sports injuries, and practical rehabilitation plans.',
  },
  medicine: {
    label: 'Internal Medicine',
    doctor: 'Dr. Tanvir Ahmed',
    headline: 'Comprehensive internal medicine',
    sub: 'Chronic disease care, diagnostic clarity, and preventive check-ups.',
  },
  general: {
    label: 'General Practice',
    doctor: 'Dr. Hasan Mahmud',
    headline: 'Everyday care for the whole family',
    sub: 'Family practice visits, preventive check-ups, and calm long-term follow-up.',
  },
  dental: {
    label: 'Dentistry',
    doctor: 'Dr. Lamiya Sultana',
    headline: 'Confident smiles, careful dentistry',
    sub: 'Family, cosmetic, and implant dentistry with clear treatment plans.',
  },
  surgery: {
    label: 'Surgery',
    doctor: 'Dr. Mahmudul Islam',
    headline: 'Surgical care with measured precision',
    sub: 'General, laparoscopic, and referral surgical consultations.',
  },
  ophthalmology: {
    label: 'Ophthalmology',
    doctor: 'Dr. Raisa Ahmed',
    headline: 'Clear vision, careful diagnosis',
    sub: 'Comprehensive eye care, cataract, and paediatric ophthalmology.',
  },
  psychiatry: {
    label: 'Psychiatry',
    doctor: 'Dr. Nabila Haque',
    headline: 'Calm, confidential mental health care',
    sub: 'Psychiatry and therapy with a steady, respectful approach.',
  },
  ent: {
    label: 'ENT',
    doctor: 'Dr. Sabbir Khan',
    headline: 'Ear, nose, and throat care',
    sub: 'Sinus, hearing, and sleep-related ENT consultations.',
  },
  neurology: {
    label: 'Neurology',
    doctor: 'Dr. Faridul Alam',
    headline: 'Neurology with clarity and follow-up',
    sub: 'Headache, movement, and nerve-related care with practical plans.',
  },
};

function buildSections(
  specialty: SpecialtyKey,
  variant: number,
): TemplateDefinition['defaultSections'] {
  resetSectionIds();
  const meta = specialtyMeta[specialty];
  const sample = specialtyDefaults(specialty, meta.doctor);
  const layoutHint = layouts[(variant - 1) % layouts.length];
  const media = getSpecialtyMedia(specialty);
  const firstChamber = sample.chambers[0];

  return [
    makeSection(
      'hero',
      {
        eyebrow: specialtyMeta[specialty].label,
        headline: meta.doctor,
        subheadline: meta.sub,
        qualifications: `MBBS, FCPS, MD (${meta.label})`,
        designation: `Senior Consultant, ${meta.label}`,
        institution: 'City Specialty Hospital, Dhaka',
        chamberName: firstChamber.name,
        chamberHours: firstChamber.schedule,
        phone: firstChamber.phone,
        primaryCtaLabel: 'Request appointment',
        primaryCtaHref: '#appointment',
        secondaryCtaLabel: 'About the doctor',
        secondaryCtaHref: '/about',
        imageUrl: media.portrait,
        imageAlt: media.portraitAlt,
        display: LAYOUT_DEFAULTS[layoutHint].heroDisplay,
        // Used when the doctor switches the hero to Carousel.
        slides: [
          { imageUrl: media.hero, alt: media.heroAlt },
          { imageUrl: media.clinic, alt: `${meta.label} clinic` },
          { imageUrl: media.portrait, alt: media.portraitAlt },
        ],
        banner: {
          imageUrl: media.hero,
          alt: media.heroAlt,
          height: 'large',
          overlay: 'brand',
          overlayOpacity: 55,
          textPosition: 'left',
        },
        carousel: {
          autoplay: true,
          interval: 5,
          transition: 'fade',
          showArrows: true,
          showDots: true,
          pauseOnHover: true,
          loop: true,
          height: 'large',
          overlay: 'brand',
          overlayOpacity: 55,
        },
      },
      0,
    ),
    makeSection(
      'doctor-profile',
      {
        name: meta.doctor,
        title: sample.title,
        bio: `${meta.doctor} provides ${specialty} care with a focus on clear communication and evidence-based treatment.`,
        photoUrl: media.portrait,
        yearsExperience: 10 + variant * 2,
        languages: ['Bangla', 'English'],
        highlights: [
          'Patient-first consultations',
          'Evidence-based plans',
          'Coordinated follow-up',
        ],
      },
      1,
    ),
    makeSection(
      'specialties',
      {
        title: 'Areas of focus',
        items: sample.specialtyItems,
      },
      2,
    ),
    makeSection(
      'services',
      {
        title: 'Services',
        items: sample.services,
      },
      3,
    ),
    makeSection(
      'qualifications',
      {
        title: 'Educational Background & Achievements',
        items: [
          {
            degree: 'MBBS',
            institution: 'Dhaka Medical College',
            year: '2008',
          },
          {
            degree: `MD (${specialtyMeta[specialty].label})`,
            institution: 'BSMMU',
            year: '2014',
          },
        ],
        achievements: [
          `Specialist training in ${meta.label.toLowerCase()}`,
          'Hospital-based clinical fellowship',
          'Regular patient education and follow-up',
        ],
      },
      4,
    ),
    makeSection(
      'experience',
      {
        title: 'Experience',
        items: [
          {
            role: `Consultant ${specialtyMeta[specialty].label}`,
            organization: 'City Specialty Hospital',
            period: '2018 — Present',
            description: 'Outpatient clinics and coordinated inpatient care.',
          },
        ],
      },
      5,
      layoutHint !== 'minimal',
    ),
    makeSection(
      'hospital-affiliations',
      {
        title: 'Hospital affiliations',
        items: [
          {
            name: 'City Specialty Hospital',
            role: 'Consultant',
            location: 'Dhaka',
          },
        ],
      },
      6,
      variant !== 2,
    ),
    makeSection(
      'chambers',
      {
        title: 'Chambers',
        items: sample.chambers,
      },
      7,
    ),
    makeSection(
      'appointment-booking',
      {
        title: 'Book an appointment',
        description:
          'Share your preferred time and the chamber will confirm availability.',
        submitLabel: 'Request appointment',
        successMessage: 'Thank you. We will contact you shortly.',
      },
      8,
    ),
    makeSection(
      'testimonials',
      {
        title: 'Patient stories',
        items: sample.testimonials,
      },
      9,
      variant !== 3,
    ),
    makeSection(
      'blog-posts',
      {
        title: 'Health notes',
        items: [
          {
            title:
              specialty === 'cardiology'
                ? 'Understanding cardiology warning signs'
                : `Understanding ${specialty} warning signs`,
            excerpt:
              'A short guide to symptoms that deserve a timely consultation.',
            slug: 'warning-signs',
            publishedAt: '2026-01-12',
            coverUrl: media.consult,
          },
        ],
      },
      10,
      variant === 1,
    ),
    makeSection(
      'videos',
      {
        title: 'Patient guidance',
        description:
          'Short explainers on common conditions, in plain language.',
        channelUrl: 'https://www.youtube.com/',
        items: [
          {
            title: 'Gallbladder stones: delaying surgery can lead to pancreatitis',
            youtubeUrl: 'https://www.youtube.com/watch?v=VMUdhjy8jmw',
            category: 'Guide',
            duration: '3:05',
          },
          {
            title: 'Fatty liver, the silent killer many people ignore',
            youtubeUrl: 'https://www.youtube.com/watch?v=Hff0_5L4NjM',
            category: 'Guide',
            duration: '4:37',
          },
        ],
      },
      11,
    ),
    makeSection(
      'patient-guides',
      {
        title: 'Answers before your appointment',
        description:
          'Plain-language guides to common conditions and what to expect at a visit.',
        items: [
          {
            title: `Understanding ${meta.label.toLowerCase()} warning signs`,
            category: meta.label,
            excerpt: `What patients usually notice first, and when a ${meta.label.toLowerCase()} consultation is useful.`,
            slug: 'warning-signs',
            content: `This guide explains common ${meta.label.toLowerCase()} warning signs, what to bring to a consultation, and which symptoms need urgent care. It is educational and does not replace a clinical assessment.`,
          },
          {
            title: 'Preparing for your first visit',
            category: 'Visit',
            excerpt: 'Records, medicines, and questions to bring to the chamber.',
            slug: 'first-visit',
            content:
              'Bring previous prescriptions, recent reports, a list of current medicines, and the questions you want answered. Arrive a little early so the chamber can confirm your serial.',
          },
          {
            title: 'After the consultation',
            category: 'Follow-up',
            excerpt: 'How follow-up, reports, and serial booking usually work.',
            slug: 'after-visit',
            content:
              'Follow the written plan, keep reports for the next visit, and call the chamber serial number if symptoms change before the review date.',
          },
        ],
      },
      12,
    ),
    makeSection(
      'faq',
      {
        title: 'Frequently asked questions',
        items: sample.faqs,
      },
      13,
    ),
    makeSection(
      'gallery',
      {
        title: 'Clinic gallery',
        items: [
          { url: media.hero, alt: media.heroAlt, caption: meta.label },
          { url: media.clinic, alt: `${meta.label} clinic`, caption: 'Clinic' },
          { url: media.consult, alt: `${meta.label} consultation`, caption: 'Consultation' },
        ],
      },
      14,
      true,
    ),
    makeSection(
      'social-platforms',
      {
        title: 'Connect Online',
        description:
          'Find updates, information, and direct platform access.',
        items: [
          { platform: 'Facebook', url: 'https://www.facebook.com/', label: 'Facebook' },
          { platform: 'YouTube', url: 'https://www.youtube.com/', label: 'YouTube' },
          { platform: 'Instagram', url: 'https://www.instagram.com/', label: 'Instagram' },
          { platform: 'LinkedIn', url: 'https://www.linkedin.com/', label: 'LinkedIn' },
        ],
      },
      15,
    ),
    makeSection(
      'contact',
      {
        title: 'Contact',
        phone: firstChamber.phone,
        email: 'care@example.com',
        address: firstChamber.address,
        hours: firstChamber.schedule,
        mapEmbedUrl: '',
      },
      16,
    ),
    makeSection(
      'cta',
      {
        headline: 'Ready for a clearer care plan?',
        description: 'Book a consultation and bring your questions.',
        buttonLabel: 'Book now',
        buttonHref: '#appointment',
      },
      17,
    ),
  ];
}

/** Templates moved off their numbered layout onto the Signature design. */
const SIGNATURE_TEMPLATES = new Set(['medicine-01']);
const signaturePalette = {
  primaryColor: '#0f766e',
  secondaryColor: '#0b2420',
  accentColor: '#e2603f',
  backgroundColor: '#f6f3ec',
  surfaceColor: '#fffdf8',
  textColor: '#0d2623',
  mutedTextColor: '#566d68',
  borderRadius: '18px',
};

function createTemplate(
  specialty: SpecialtyKey,
  variant: number,
): TemplateDefinition {
  const slug = `${specialty}-0${variant}`;
  const meta = specialtyMeta[specialty];
  const signature = SIGNATURE_TEMPLATES.has(slug);
  const palette = signature
    ? signaturePalette
    : themes[specialty][(variant - 1) % themes[specialty].length];
  const layoutStyle = signature ? 'signature' : layouts[variant - 1] || 'split-hero';
  const fonts = layoutFonts[layoutStyle];

  const names = [
    `${meta.label} Classic`,
    `${meta.label} Studio`,
    `${meta.label} Clarity`,
    `${meta.label} Atelier`,
    `${meta.label} Ledger`,
    `${meta.label} Clinic`,
  ];

  const descriptions = [
    `Portrait-led clinic layout with chamber hours for ${meta.label.toLowerCase()} practices.`,
    `Editorial magazine layout with strong typography for ${meta.label.toLowerCase()} clinics.`,
    `Centered portrait layout with a calm, conversion-focused ${meta.label.toLowerCase()} homepage.`,
    `Full-bleed photography layout for a premium ${meta.label.toLowerCase()} presence.`,
    `Minimal ledger layout with quiet type and generous whitespace.`,
    `Bold color-band layout built for high-contrast ${meta.label.toLowerCase()} clinics.`,
  ];

  return {
    id: slug,
    slug,
    name: signature ? `${meta.label} Signature` : names[variant - 1],
    specialty,
    description: signature
      ? 'Portrait set inside a live week dial, procedures through a scope lens, and a printed serial slip.'
      : descriptions[variant - 1],
    layoutStyle,
    previewImage: templatePreviewImage(slug),
    theme: {
      ...palette,
      fontHeading: fonts.heading,
      fontBody: fonts.body,
      layoutStyle,
      revealAnimation: LAYOUT_DEFAULTS[layoutStyle].reveal,
      borderRadius:
        layoutStyle === 'editorial' || layoutStyle === 'minimal'
          ? '6px'
          : palette.borderRadius,
    },
    defaultSections: buildSections(specialty, variant),
    defaultPages: defaultPages(meta.doctor),
  };
}

const specialties: SpecialtyKey[] = [
  'cardiology',
  'dermatology',
  'pediatrics',
  'gynecology',
  'orthopedic',
  'medicine',
  'general',
  'dental',
  'surgery',
  'ophthalmology',
  'psychiatry',
  'ent',
  'neurology',
];

export const templates: TemplateDefinition[] = specialties.flatMap((s) =>
  [1, 2, 3, 4, 5, 6].map((v) => createTemplate(s, v)),
);

export const templateRegistry = Object.fromEntries(
  templates.map((t) => [t.slug, t]),
) as Record<string, TemplateDefinition>;

export function getTemplate(slugOrId: string): TemplateDefinition | undefined {
  if (slugOrId === mazharReferenceTemplate.slug || slugOrId === mazharReferenceTemplate.id) {
    return mazharReferenceTemplate;
  }
  return (
    templateRegistry[slugOrId] ||
    templates.find((t) => t.id === slugOrId || t.slug === slugOrId)
  );
}

export { mazharReferenceTemplate };

export function listTemplates(specialty?: string): TemplateDefinition[] {
  if (!specialty) return templates;
  const key = specialty.toLowerCase();
  return templates.filter(
    (t) =>
      t.specialty === key ||
      t.specialty.includes(key) ||
      key.includes(t.specialty),
  );
}

/** The Signature layout draws its week dial from chamber hours, so its demo needs sample ones. */
const DEMO_HOURS = [
  [6, 1, 3].map((day) => ({ day, open: '17:00', close: '21:00' })),
  [0, 2, 4].map((day) => ({ day, open: '16:00', close: '19:00' })),
];

function demoChambers(template: { layoutStyle: string; defaultSections: Array<{ type: string; data: Record<string, unknown> }> }) {
  if (template.layoutStyle !== 'signature') return undefined;
  const items = template.defaultSections.find((s) => s.type === 'chambers')?.data.items;
  if (!Array.isArray(items)) return undefined;
  return items.slice(0, DEMO_HOURS.length).map((item, i) => ({
    id: `demo-chamber-${i + 1}`,
    name: String(item?.name ?? ''),
    openDays: DEMO_HOURS[i].map((h) => h.day),
    hours: DEMO_HOURS[i],
  }));
}

export function buildDemoSiteModel(templateSlug: string) {
  const template = getTemplate(templateSlug) || templates[0];
  const doctorName =
    (template.defaultSections.find((s) => s.type === 'doctor-profile')?.data
      ?.name as string) || 'Dr. Demo';

  return {
    websiteId: `demo-${template.slug}`,
    name: template.name,
    subdomain: template.slug,
    doctorName,
    professionalTitle:
      (template.defaultSections.find((s) => s.type === 'doctor-profile')?.data
        ?.title as string) || `Consultant ${template.specialty}`,
    specialtyName: template.specialty,
    logoUrl: undefined,
    locale: 'en',
    theme: template.theme,
    layoutStyle: template.layoutStyle,
    sections:
      template === mazharReferenceTemplate
        ? template.defaultSections
        : withDemoExtras(template.defaultSections),
    chambers: demoChambers(template),
    pages: template.defaultPages,
    nav: template.defaultPages.map((p) => ({
      label: p.title,
      href: p.slug === '/' ? '/' : p.slug,
    })),
    currentPath: '/',
    seo: {
      title: template.defaultPages[0]?.seoTitle,
      description: template.defaultPages[0]?.seoDescription,
    },
    isPreview: true,
  };
}
