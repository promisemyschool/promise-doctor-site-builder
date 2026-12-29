import { notFound } from 'next/navigation';
import { buildDemoSiteModel, SiteRenderer, type SectionConfig } from '@doctorsite/template-engine';
import doctor from '../../../../api/src/database/doctors/shahidur-rahman-milon.json';

export const metadata = { robots: { index: false, follow: false } };

const productionPortrait = 'https://doctorpages.site/v1/media/sites/c128aafe-598e-4deb-81a9-553c4273d0d7/ca2cb047-a6ac-4631-b340-4f275b864dba.jpg';

export default function LocalMilonPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  const demo = buildDemoSiteModel(doctor.template);
  const content = doctor.sections as Record<string, Record<string, unknown>>;
  const sections: SectionConfig[] = demo.sections
    .filter((section) => Boolean(content[section.type]))
    .map((section) => {
      const data = { ...content[section.type] };
      for (const key of ['imageUrl', 'photoUrl']) {
        if (data[key] === '{{photo}}') data[key] = productionPortrait;
      }
      return { ...section, enabled: true, data };
    });
  return (
    <SiteRenderer model={{
      ...demo,
      locale: demo.locale === 'bn' ? 'bn' : 'en',
      name: doctor.clinicName,
      doctorName: doctor.doctor.fullName,
      professionalTitle: doctor.doctor.professionalTitle,
      sections,
      contactPhone: doctor.chambers[0].phone,
    }} />
  );
}
