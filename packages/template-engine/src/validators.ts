import { z } from 'zod';
import type { SectionType } from './types';

const str = (fallback = '') => z.string().catch(fallback);
const strArr = () => z.array(z.string()).catch([]);
const objArr = <T extends z.ZodTypeAny>(schema: T) =>
  z.array(schema).catch([] as z.infer<T>[]);

export const heroSchema = z
  .object({
    eyebrow: str(''),
    headline: str('Compassionate care you can trust'),
    subheadline: str(
      'Evidence-based medicine delivered with clarity and warmth.',
    ),
    primaryCtaLabel: str('Book appointment'),
    primaryCtaHref: str('#appointment'),
    secondaryCtaLabel: str('About the doctor'),
    secondaryCtaHref: str('#profile'),
    imageUrl: str(''),
    imageAlt: str('Doctor portrait'),
    imageMode: z.enum(['single', 'carousel']).catch('single'),
    images: objArr(
      z.object({
        url: str(''),
        alt: str(''),
      }),
    ),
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
  })
  .passthrough();

export const appointmentBookingSchema = z
  .object({
    title: str('Book an appointment'),
    description: str('Choose a preferred time and we will confirm shortly.'),
    submitLabel: str('Request appointment'),
    successMessage: str('Thank you. We will contact you to confirm.'),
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
  })
  .passthrough();

export const ctaSchema = z
  .object({
    headline: str('Ready to take the next step?'),
    description: str('Schedule a consultation at a time that works for you.'),
    buttonLabel: str('Book now'),
    buttonHref: str('#appointment'),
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
