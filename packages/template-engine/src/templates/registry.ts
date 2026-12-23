import type {
  CardioLayout,
  LayoutStyle,
  SpecialityKit,
  SpecialityLayout,
  RevealAnimation,
  TemplateDefinition,
} from '../types';
import {
  defaultPages,
  makeSection,
  resetSectionIds,
  specialtyDefaults,
} from './sample-data';
import { getSpecialtyMedia, templatePreviewImage } from '../media';
import { CARDIO_LAYOUTS, SPECIALITY_KITS, SPECIALITY_LAYOUTS, kitOf } from '../types';
import { CARDIOLOGY, CARDIOLOGY_SERVICES } from './cardiology';
import { font } from './pack';
import { PACKS } from './packs';
import { withDemoExtras } from './demo-extras';
import { mazharReferenceTemplate } from './reference-mazhar';

type SpecialtyKey = 'cardiology' | SpecialityKit;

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
  ...(Object.fromEntries(
    [...CARDIO_LAYOUTS, ...SPECIALITY_LAYOUTS].map((layout) => [
      layout,
      { heroDisplay: 'portrait', reveal: { style: 'fade', duration: 'normal', stagger: false, once: true, easing: 'ease-out' } },
    ]),
  ) as Record<CardioLayout | SpecialityLayout, { heroDisplay: 'portrait'; reveal: RevealAnimation }>),
};

/** A speciality name inside a sentence: 'cardiology', but 'ENT' stays in capitals. */
const inSentence = (label: string) => (label === 'ENT' ? label : label.toLowerCase());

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
  layoutHint: LayoutStyle,
): TemplateDefinition['defaultSections'] {
  resetSectionIds();
  const meta = specialtyMeta[specialty];
  const sample = specialtyDefaults(specialty, meta.doctor);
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
        items: specialty === 'cardiology' ? CARDIOLOGY_SERVICES : PACKS[specialty].services,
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
          `Specialist training in ${inSentence(meta.label)}`,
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
            title: `Understanding ${inSentence(meta.label)} warning signs`,
            category: meta.label,
            excerpt: `What patients usually notice first, and when a ${inSentence(meta.label)} consultation is useful.`,
            slug: 'warning-signs',
            content: `This guide explains common ${inSentence(meta.label)} warning signs, what to bring to a consultation, and which symptoms need urgent care. It is educational and does not replace a clinical assessment.`,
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

/** The Signature design keeps the first medicine slot. */
const SIGNATURE_SLUG = 'medicine-01';
const signatureEntry = {
  layoutStyle: 'signature' as const,
  name: 'Internal Medicine Signature',
  description: 'Portrait set inside a live week dial, procedures through a scope lens, and a printed serial slip.',
  theme: {
    primaryColor: '#0f766e',
    secondaryColor: '#0b2420',
    accentColor: '#e2603f',
    backgroundColor: '#f6f3ec',
    surfaceColor: '#fffdf8',
    textColor: '#0d2623',
    mutedTextColor: '#566d68',
    borderRadius: '18px',
    fontHeading: font('fraunces'),
    fontBody: font('dm-sans'),
  },
};

function createTemplate(specialty: SpecialtyKey, variant: number): TemplateDefinition {
  const slug = `${specialty}-0${variant}`;
  const meta = specialtyMeta[specialty];
  const { layoutStyle, name, description, theme } =
    slug === SIGNATURE_SLUG
      ? signatureEntry
      : specialty === 'cardiology'
        ? CARDIOLOGY[variant - 1]
        : { ...PACKS[specialty].templates[variant - 1], layoutStyle: slug as SpecialityLayout };
  return {
    id: slug,
    slug,
    name,
    specialty,
    description,
    layoutStyle,
    previewImage: templatePreviewImage(slug),
    theme: { ...theme, layoutStyle, revealAnimation: LAYOUT_DEFAULTS[layoutStyle].reveal },
    defaultSections: buildSections(specialty, variant, layoutStyle),
    defaultPages: defaultPages(meta.doctor),
  };
}

const specialties: SpecialtyKey[] = ['cardiology', ...SPECIALITY_KITS];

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

/** Signature and the speciality layouts draw the week from chamber hours, so their demos need sample ones. */
const DEMO_HOURS = [
  [6, 1, 3].map((day) => ({ day, open: '17:00', close: '21:00' })),
  [0, 2, 4].map((day) => ({ day, open: '16:00', close: '19:00' })),
];

function demoChambers(template: { layoutStyle: string; defaultSections: Array<{ type: string; data: Record<string, unknown> }> }) {
  if (template.layoutStyle !== 'signature' && !kitOf(template.layoutStyle)) return undefined;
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

/** Speciality layouts for the builder's layout picker. */
export const SPECIALITY_LAYOUT_OPTIONS = templates
  .filter((t) => kitOf(t.layoutStyle))
  .map((t) => ({ value: t.layoutStyle, label: t.name, group: specialtyMeta[t.specialty as SpecialtyKey].label }));
