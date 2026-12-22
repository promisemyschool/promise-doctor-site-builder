import { z } from 'zod';
import type { SectionType } from './types';
import { isLocalizedText } from './localized-text';

/** Text field. {en, bn} values are accepted; parsing yields the English text. */
const str = (fallback = '') =>
  z
    .preprocess((v) => (isLocalizedText(v) ? v.en : v), z.string())
    .catch(fallback) as unknown as z.ZodType<string>;
const strArr = () => z.array(z.string()).catch([]);
const objArr = <T extends z.ZodTypeAny>(schema: T) =>
  z.array(schema).catch([] as z.infer<T>[]);

const bool = (fallback: boolean) => z.boolean().catch(fallback);
const num = (fallback: number, min: number, max: number) =>
  z.coerce
    .number()
    .catch(fallback)
    .transform((v) => Math.min(max, Math.max(min, Number.isFinite(v) ? v : fallback)));
const position = () => z.enum(['left', 'center', 'right']);

export const HERO_DISPLAYS = ['portrait', 'banner', 'carousel'] as const;
export type HeroDisplay = (typeof HERO_DISPLAYS)[number];

export const heroSlideSchema = z
  .object({
    imageUrl: str(''),
    mobileImageUrl: str(''),
    alt: str(''),
    eyebrow: str(''),
    headline: str(''),
    subheadline: str(''),
    primaryCtaLabel: str(''),
    primaryCtaHref: str(''),
    secondaryCtaLabel: str(''),
    secondaryCtaHref: str(''),
    textPosition: position().optional().catch(undefined),
  })
  .passthrough();

const heroOverlay = {
  height: z.enum(['medium', 'large', 'full']).catch('large'),
  overlay: z.enum(['none', 'light', 'dark', 'brand']).catch('brand'),
  overlayOpacity: num(55, 0, 80),
};

export const heroSchema = z
  .object({
    eyebrow: str(''),
    headline: str('Compassionate care you can trust'),
    subheadline: str(
      'Evidence-based medicine delivered with clarity and warmth.',
    ),
    designation: str(''),
    qualifications: str(''),
    institution: str(''),
    phone: str(''),
    chamberName: str(''),
    chamberHours: str(''),
    primaryCtaLabel: str('Book appointment'),
    primaryCtaHref: str('#appointment'),
    secondaryCtaLabel: str('About the doctor'),
    secondaryCtaHref: str('#profile'),
    showCallButton: bool(true),
    callLabel: str(''),
    showClinicsButton: bool(true),
    clinicsLabel: str(''),
    imageUrl: str(''),
    imageAlt: str('Doctor portrait'),
    /** Legacy; read by `normalizeHeroData`, the editor writes `display`. */
    imageMode: z.enum(['single', 'carousel']).optional().catch(undefined),
    images: objArr(
      z.object({
        url: str(''),
        alt: str(''),
      }),
    ),
    display: z.enum(HERO_DISPLAYS).optional().catch(undefined),
    banner: z
      .object({
        imageUrl: str(''),
        mobileImageUrl: str(''),
        alt: str(''),
        ...heroOverlay,
        textPosition: position().catch('left'),
        focalPoint: z
          .object({ x: num(50, 0, 100), y: num(50, 0, 100) })
          .optional()
          .catch(undefined),
      })
      .passthrough()
      .optional()
      .catch(undefined),
    slides: objArr(heroSlideSchema),
    carousel: z
      .object({
        autoplay: bool(true),
        interval: num(5, 3, 10),
        transition: z.enum(['fade', 'slide', 'zoom', 'kenburns']).catch('fade'),
        showArrows: bool(true),
        showDots: bool(true),
        pauseOnHover: bool(true),
        loop: bool(true),
        ...heroOverlay,
      })
      .passthrough()
      .optional()
      .catch(undefined),
  })
  .passthrough();

export const doctorProfileSchema = z
  .object({
    name: str('Dr. Name'),
    title: str('Consultant Physician'),
    bio: str('Dedicated to patient-centered care.'),
    photoUrl: str(''),
    yearsExperience: z.coerce.number().catch(10),
    languages: strArr(),
    highlights: strArr(),
    aboutLabel: str(''),
    languagesLabel: str(''),
  })
  .passthrough();

export const qualificationsSchema = z
  .object({
    title: str('Educational Background & Achievements'),
    items: objArr(
      z.object({
        degree: str(''),
        institution: str(''),
        year: str(''),
      }),
    ),
    achievements: strArr(),
  })
  .passthrough();

export const experienceSchema = z
  .object({
    title: str('Experience'),
    items: objArr(
      z.object({
        role: str(''),
        organization: str(''),
        period: str(''),
        description: str(''),
      }),
    ),
  })
  .passthrough();

export const specialtiesSchema = z
  .object({
    title: str('Areas of focus'),
    items: objArr(
      z.object({
        name: str(''),
        description: str(''),
      }),
    ),
  })
  .passthrough();

export const servicesSchema = z
  .object({
    title: str('Services'),
    items: objArr(
      z.object({
        name: str(''),
        description: str(''),
        duration: str(''),
        fee: str(''),
      }),
    ),
  })
  .passthrough();

export const hospitalAffiliationsSchema = z
  .object({
    title: str('Hospital affiliations'),
    items: objArr(
      z.object({
        name: str(''),
        role: str(''),
        location: str(''),
      }),
    ),
  })
  .passthrough();

export const chambersSchema = z
  .object({
    title: str('Chambers'),
    items: objArr(
      z.object({
        name: str(''),
        address: str(''),
        phone: str(''),
        schedule: str(''),
        room: str(''),
        mapsUrl: str(''),
      }),
    ),
    phoneLabel: str(''),
    directionsLabel: str(''),
  })
  .passthrough();

export const appointmentBookingSchema = z
  .object({
    title: str('Book an appointment'),
    description: str('Choose a preferred time and we will confirm shortly.'),
    submitLabel: str('Request appointment'),
    successMessage: str('Thank you. We will contact you to confirm.'),
    chamberLabel: str(''),
    nameLabel: str(''),
    phoneLabel: str(''),
    dateLabel: str(''),
    timeLabel: str(''),
    notesLabel: str(''),
    consentLabel: str(''),
    privacyLinkText: str(''),
  })
  .passthrough();

export const testimonialsSchema = z
  .object({
    title: str('Patient stories'),
    items: objArr(
      z.object({
        quote: str(''),
        author: str(''),
        role: str(''),
      }),
    ),
  })
  .passthrough();

export const blogPostsSchema = z
  .object({
    title: str('From the blog'),
    items: objArr(
      z.object({
        title: str(''),
        excerpt: str(''),
        slug: str(''),
        publishedAt: str(''),
        coverUrl: str(''),
      }),
    ),
  })
  .passthrough();

export const faqSchema = z
  .object({
    title: str('Frequently asked questions'),
    items: objArr(
      z.object({
        question: str(''),
        answer: str(''),
      }),
    ),
  })
  .passthrough();

export const gallerySchema = z
  .object({
    title: str('Gallery'),
    animation: z
      .enum(['none', 'fade', 'zoom', 'slide', 'kenburns'])
      .catch('fade')
      .default('fade'),
    items: objArr(
      z.object({
        url: str(''),
        alt: str(''),
        caption: str(''),
      }),
    ),
  })
  .passthrough();

export const videosSchema = z
  .object({
    title: str('Patient guidance'),
    description: str(
      'Short explainers in plain language, with links to the videos.',
    ),
    channelUrl: str(''),
    channelLabel: str(''),
    items: objArr(
      z.object({
        title: str(''),
        youtubeUrl: str(''),
        category: str(''),
        duration: str(''),
      }),
    ),
  })
  .passthrough();

export const patientGuidesSchema = z
  .object({
    title: str('Patient guides'),
    readLabel: str(''),
    description: str(
      'Plain-language guides patients can read before an appointment.',
    ),
    items: objArr(
      z.object({
        title: str(''),
        category: str(''),
        excerpt: str(''),
        slug: str(''),
        content: str(''),
      }),
    ),
  })
  .passthrough();

export const socialPlatformsSchema = z
  .object({
    title: str('Social Platforms'),
    description: str(
      'Find updates, information, and direct access on these platforms.',
    ),
    items: objArr(
      z.object({
        platform: str(''),
        url: str(''),
        label: str(''),
      }),
    ),
  })
  .passthrough();

export const contactSchema = z
  .object({
    title: str('Contact'),
    phone: str(''),
    email: str(''),
    address: str(''),
    mapEmbedUrl: str(''),
    hours: str(''),
    submitLabel: str(''),
    successMessage: str(''),
    namePlaceholder: str(''),
    emailPlaceholder: str(''),
    phonePlaceholder: str(''),
    messagePlaceholder: str(''),
    consentLabel: str(''),
    privacyLinkText: str(''),
  })
  .passthrough();

export const ctaSchema = z
  .object({
    headline: str('Ready to take the next step?'),
    description: str('Schedule a consultation at a time that works for you.'),
    buttonLabel: str('Book now'),
    buttonHref: str('#appointment'),
    backgroundImageUrl: str(''),
    ctaStyle: z.enum(['band', 'card', 'image']).catch('band'),
  })
  .passthrough();

export const sectionValidators: Record<
  SectionType,
  z.ZodType<Record<string, unknown>>
> = {
  hero: heroSchema,
  'doctor-profile': doctorProfileSchema,
  qualifications: qualificationsSchema,
  experience: experienceSchema,
  specialties: specialtiesSchema,
  services: servicesSchema,
  'hospital-affiliations': hospitalAffiliationsSchema,
  chambers: chambersSchema,
  'appointment-booking': appointmentBookingSchema,
  testimonials: testimonialsSchema,
  'blog-posts': blogPostsSchema,
  faq: faqSchema,
  gallery: gallerySchema,
  videos: videosSchema,
  'patient-guides': patientGuidesSchema,
  'social-platforms': socialPlatformsSchema,
  contact: contactSchema,
  cta: ctaSchema,
};

export function parseSectionData<T extends SectionType>(
  type: T,
  data: unknown,
): Record<string, unknown> {
  const schema = sectionValidators[type];
  const result = schema.safeParse(data ?? {});
  return (result.success ? result.data : schema.parse({})) as Record<
    string,
    unknown
  >;
}
