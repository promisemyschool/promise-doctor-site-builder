import type { LayoutStyle, LinkComponent, SectionType } from '../types';
import type { SiteLocale } from '../i18n';
import { normalizeSectionType } from '../normalize';
import { parseSectionData } from '../validators';
import {
  BlogPostsSection,
  ChambersSection,
  CtaSection,
  DoctorProfileSection,
  ExperienceSection,
  FaqSection,
  GallerySection,
  HospitalAffiliationsSection,
  QualificationsSection,
  ServicesSection,
  SpecialtiesSection,
  TestimonialsSection,
} from './ContentSections';
import {
  PatientGuidesSection,
  SocialPlatformsSection,
  VideosSection,
} from './ExtraSections';
import { HeroSection } from './HeroSection';
import { resolveHeroDisplay } from '../hero-model';
import { ctaSchema, heroSchema } from '../validators';
import {
  SignatureChambers,
  SignatureExperience,
  SignatureHero,
  SignatureProfile,
  SignatureQualifications,
  SignatureServices,
} from './signature/SignatureSections';
import { KitHero } from './kit/KitHero';
import { KitChambers, KitCta, KitQualifications, KitServices, KitSpecialties } from './kit/KitSections';
import { kitOf } from '../types';
import {
  AppointmentBookingSection,
  ContactSection,
  type BookingChamber,
} from './InteractiveSections';

export function SectionRenderer({
  type,
  data,
  layoutStyle,
  linkComponent,
  websiteId,
  apiUrl,
  chambers,
  specialty,
  locale,
  demoSlug,
  mapsEnabled,
  mapsApiKey,
  isPreview,
  hidePhoto,
}: {
  type: SectionType | string;
  data: unknown;
  layoutStyle?: LayoutStyle;
  linkComponent?: LinkComponent;
  websiteId?: string;
  apiUrl?: string;
  chambers?: BookingChamber[];
  specialty?: string | null;
  locale?: SiteLocale | string | null;
  demoSlug?: string | null;
  mapsEnabled?: boolean;
  mapsApiKey?: string | null;
  isPreview?: boolean;
  hidePhoto?: boolean;
}) {
  const mapped = normalizeSectionType(String(type));
  if (!mapped) return null;
  const safe = parseSectionData(mapped, data);

  // Signature redraws these six; every other section keeps the shared markup and is restyled.
  if (layoutStyle === 'signature') {
    switch (mapped) {
      case 'hero':
        if (resolveHeroDisplay(heroSchema.parse(safe), layoutStyle) !== 'portrait') break;
        return <SignatureHero data={safe} specialty={specialty} locale={locale} chambers={chambers} />;
      case 'doctor-profile':
        return <SignatureProfile data={safe} locale={locale} hidePhoto={hidePhoto} />;
      case 'services':
        return <SignatureServices data={safe} locale={locale} />;
      case 'qualifications':
        return <SignatureQualifications data={safe} locale={locale} />;
      case 'experience':
        return <SignatureExperience data={safe} />;
      case 'chambers':
        return (
          <SignatureChambers
            data={safe}
            locale={locale}
            chambers={chambers}
            mapsEnabled={mapsEnabled}
            mapsApiKey={mapsApiKey}
          />
        );
    }
  }

  // Speciality layouts redraw what can carry their own drawings; the rest is restyled.
  const kit = kitOf(layoutStyle);
  if (kit && layoutStyle) {
    switch (mapped) {
      case 'hero':
        if (resolveHeroDisplay(heroSchema.parse(safe), layoutStyle) !== 'portrait') break;
        return <KitHero kit={kit} data={safe} layoutStyle={layoutStyle} specialty={specialty} locale={locale} chambers={chambers} />;
      case 'services':
        return <KitServices data={safe} kit={kit} layoutStyle={layoutStyle} locale={locale} />;
      case 'specialties':
        return <KitSpecialties data={safe} kit={kit} locale={locale} />;
      case 'qualifications':
        return <KitQualifications data={safe} />;
      case 'chambers':
        return (
          <KitChambers data={safe} locale={locale} chambers={chambers} mapsEnabled={mapsEnabled} mapsApiKey={mapsApiKey} />
        );
      case 'cta':
        if (ctaSchema.parse(safe).ctaStyle === 'image') break;
        return <KitCta data={safe} />;
    }
  }

  switch (mapped) {
    case 'hero':
      return (
        <HeroSection
          data={safe}
          layoutStyle={layoutStyle}
          specialty={specialty}
          locale={locale}
          demoSlug={demoSlug}
          isPreview={isPreview}
        />
      );
    case 'doctor-profile':
      return <DoctorProfileSection data={safe} locale={locale} hidePhoto={hidePhoto} />;
    case 'qualifications':
      return <QualificationsSection data={safe} />;
    case 'experience':
      return <ExperienceSection data={safe} />;
    case 'specialties':
      return <SpecialtiesSection data={safe} locale={locale} />;
    case 'services':
      return <ServicesSection data={safe} locale={locale} />;
    case 'hospital-affiliations':
      return <HospitalAffiliationsSection data={safe} />;
    case 'chambers':
      return (
        <ChambersSection
          data={safe}
          locale={locale}
          mapsEnabled={mapsEnabled}
          mapsApiKey={mapsApiKey}
        />
      );
    case 'appointment-booking':
      return (
        <AppointmentBookingSection
          data={safe}
          websiteId={websiteId}
          apiUrl={apiUrl}
          chambers={chambers}
          locale={locale}
          suggestDates={layoutStyle === 'signature' || Boolean(kit)}
        />
      );
    case 'testimonials':
      return <TestimonialsSection data={safe} locale={locale} />;
    case 'blog-posts':
      return (
        <BlogPostsSection
          data={safe}
          linkComponent={linkComponent}
          locale={locale}
          demoSlug={demoSlug}
        />
      );
    case 'faq':
      return <FaqSection data={safe} />;
    case 'gallery':
      return <GallerySection data={safe} locale={locale} />;
    case 'videos':
      return <VideosSection data={safe} locale={locale} />;
    case 'patient-guides':
      return (
        <PatientGuidesSection
          data={safe}
          locale={locale}
          demoSlug={demoSlug}
          linkComponent={linkComponent}
        />
      );
    case 'social-platforms':
      return <SocialPlatformsSection data={safe} />;
    case 'contact':
      return (
        <ContactSection
          data={safe}
          websiteId={websiteId}
          apiUrl={apiUrl}
          locale={locale}
        />
      );
    case 'cta':
      return <CtaSection data={safe} />;
    default:
      return null;
  }
}

export * from './ContentSections';
export * from './HeroSection';
export * from './shared';
export * from './InteractiveSections';
export * from './ExtraSections';
