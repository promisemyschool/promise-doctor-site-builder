import type { PageConfig, SectionConfig, SectionType } from '../types';

let counter = 0;
function sid(prefix: string) {
  counter += 1;
  return `${prefix}-${counter}`;
}

export function resetSectionIds() {
  counter = 0;
}

export function makeSection(
  type: SectionType,
  data: Record<string, unknown>,
  order: number,
  enabled = true,
): SectionConfig {
  return {
    id: sid(type),
    type,
    enabled,
    order,
    data,
  };
}

export function defaultPages(doctorName: string): PageConfig[] {
  return [
    {
      id: 'page-home',
      slug: '/',
      title: 'Home',
      isHome: true,
      seoTitle: `${doctorName} | Professional medical care`,
      seoDescription: `Official website of ${doctorName}.`,
    },
    {
      id: 'page-about',
      slug: '/about',
      title: 'About',
      seoTitle: `About ${doctorName}`,
    },
    {
      id: 'page-services',
      slug: '/services',
      title: 'Services',
      seoTitle: `Services · ${doctorName}`,
    },
    {
      id: 'page-education',
      slug: '/education',
      title: 'Education',
      seoTitle: `Education · ${doctorName}`,
    },
    {
      id: 'page-chambers',
      slug: '/contact',
      title: 'Clinics',
      seoTitle: `Clinics · ${doctorName}`,
    },
  ];
}

export function specialtyDefaults(specialty: string, doctorName: string) {
  const focus: Record<string, string[]> = {
    cardiology: [
      'Heart failure management',
      'Hypertension clinics',
      'Preventive cardiology',
    ],
    dermatology: [
      'Acne & pigment care',
      'Skin cancer screening',
      'Cosmetic dermatology',
    ],
    pediatrics: [
      'Well-child visits',
      'Vaccination guidance',
      'Growth & development',
    ],
    gynecology: [
      'Antenatal care',
      "Women's health screening",
      'Menstrual disorders',
    ],
    orthopedic: [
      'Joint pain clinics',
      'Sports injury care',
      'Fracture follow-up',
    ],
    medicine: [
      'Chronic disease care',
      'Preventive check-ups',
      'Diagnostic evaluation',
    ],
    general: [
      'Family consultations',
      'Preventive check-ups',
      'Chronic disease follow-up',
    ],
    dental: [
      'Family dentistry',
      'Cosmetic dentistry',
      'Implant consultations',
    ],
    surgery: [
      'General surgery consults',
      'Laparoscopic procedures',
      'Post-operative follow-up',
    ],
    ophthalmology: [
      'Comprehensive eye exams',
      'Cataract evaluation',
      'Paediatric eye care',
    ],
    psychiatry: [
      'Psychiatric assessment',
      'Therapy planning',
      'Medication follow-up',
    ],
    ent: [
      'Sinus and allergy care',
      'Hearing evaluation',
      'Sleep-related ENT visits',
    ],
    neurology: [
      'Headache clinics',
      'Nerve and movement care',
      'Neurology follow-up',
    ],
  };

  const items = (focus[specialty] || focus.medicine).map((name) => ({
    name,
    description: `Personalized ${name.toLowerCase().replace(/\bent\b/, 'ENT')} with clear next steps.`,
  }));

  return {
    doctorName,
    title: `Consultant ${specialty === 'ent' ? 'ENT' : specialty === 'dental' ? 'Dentist' : specialty === 'general' ? 'Family Physician' : specialty.charAt(0).toUpperCase() + specialty.slice(1)}`,
    specialtyItems: items,
    services: items.map((s) => ({
      ...s,
      duration: '30–45 min',
      fee: 'Consultation',
    })),
    chambers: [
      {
        name: 'Dhanmondi chamber',
        address: 'Road 8, Dhanmondi, Dhaka · Floor 2, Room 205',
        phone: '+880 1700-000001',
        schedule: 'Sat, Mon, Wed · 5:00–9:00 PM',
      },
      {
        name: 'Uttara chamber',
        address: 'Road 7, Sector 4, Uttara, Dhaka · Floor 3, Room 302',
        phone: '+880 1700-000002',
        schedule: 'Sun, Tue, Thu · 4:00–7:00 PM',
      },
    ],
    faqs: [
      {
        question: 'How do I book an appointment?',
        answer:
          'Use the booking form on this site or call the chamber during visiting hours.',
      },
      {
        question: 'What should I bring to my visit?',
        answer:
          'Prior reports, a medication list, and any referral notes if available.',
      },
    ],
    testimonials: [
      {
        quote:
          'Clear explanations and a calm, thorough consultation. I felt heard.',
        author: 'Patient',
        role: 'Follow-up visit',
      },
      {
        quote: 'The chamber was organized and the care plan was practical.',
        author: 'Family member',
        role: '',
      },
    ],
  };
}
