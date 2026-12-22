import type { TemplateDefinition } from '../types';
import { getSpecialtyMedia, templatePreviewImage } from '../media';
import { defaultPages, makeSection, resetSectionIds } from './sample-data';

const media = getSpecialtyMedia('surgery');

export const mazharReferenceTemplate: TemplateDefinition = (() => {
  resetSectionIds();
  const pages = defaultPages('Dr. Kazi Mazharul Islam').map((page) =>
    page.isHome
      ? {
          ...page,
          seoTitle: 'Best Hepatobiliary Surgeon Dhaka | Dr. Kazi Mazharul Islam',
          seoDescription:
            'Hepatobiliary, pancreatic and laparoscopic surgeon in Dhaka. Reference build recreated from the doctorpages.site example.',
        }
      : page,
  );

  return {
    id: 'mazhar-hpb',
    slug: 'mazhar-hpb',
    name: 'Mazhar HPB Reference',
    specialty: 'surgery',
    description:
      'Reference build based on the doctorpages.site example for Dr. Kazi Mazharul Islam.',
    layoutStyle: 'split-hero',
    previewImage: templatePreviewImage('surgery-01'),
    theme: {
      primaryColor: '#1f7a4d',
      secondaryColor: '#16382b',
      accentColor: '#3aa36a',
      backgroundColor: '#f7faf8',
      surfaceColor: '#ffffff',
      textColor: '#1b2b22',
      mutedTextColor: '#4d6358',
      fontHeading: 'Fraunces',
      fontBody: 'Source Sans 3',
      borderRadius: '18px',
      layoutStyle: 'split-hero',
      revealAnimation: {
        style: 'fade-up',
        duration: 'normal',
        stagger: true,
        once: true,
        easing: 'ease-out',
      },
    },
    defaultPages: pages,
    defaultSections: [
      makeSection(
        'hero',
        {
          eyebrow: 'Hepatobiliary, Pancreatic & Laparoscopic Surgeon in Dhaka',
          headline: 'Dr. Kazi Mazharul Islam Rasel',
          subheadline:
            'A leading hepatobiliary surgeon in Bangladesh. Chamber visits in Dhaka and Brahmanbaria, with Bengali and English patient guidance.',
          qualifications:
            'MBBS | BCS (Health) | MCPS Surgery | FCPS Surgery | FCPS Hepatobiliary and Pancreatic Surgery',
          designation: 'Assistant Professor of Surgery, Dhaka Medical College Hospital',
          institution: 'Hepatobiliary – Pancreatic & Laparoscopic Surgeon',
          chamberName: 'Ibn Sina Diagnostic Centre',
          chamberHours: 'Saturday – Wednesday · 4:00 PM – 6:00 PM',
          phone: '+8801870213648',
          primaryCtaLabel: 'Book Appointment',
          primaryCtaHref: '#appointment',
          secondaryCtaLabel: 'Call Hotline',
          secondaryCtaHref: '/about',
          imageUrl: media.portrait,
          imageAlt: 'Dr. Kazi Mazharul Islam',
          display: 'carousel',
          slides: [
            { imageUrl: media.portrait, alt: 'Dr. Kazi Mazharul Islam' },
            { imageUrl: media.hero, alt: 'Hepatobiliary surgical care' },
            { imageUrl: media.clinic, alt: 'Chamber consultation' },
          ],
        },
        0,
      ),
      makeSection(
        'doctor-profile',
        {
          name: 'Dr. Kazi Mazharul Islam',
          title: 'Hepatobiliary, Pancreatic & Laparoscopic Surgeon',
          bio: 'Dr. Kazi Mazharul Islam (Rasel) is a General, Laparoscopic, and Hepatobiliary-Pancreatic surgeon in Bangladesh and Assistant Professor of Surgery at Dhaka Medical College Hospital. He trained as a Gyan Barman Fellow at Gangaram Hospital, New Delhi, and has more than a decade of hospital practice.',
          photoUrl: media.portrait,
          yearsExperience: 12,
          languages: ['Bangla', 'English'],
          highlights: [
            '1,000+ hepatobiliary and pancreatic surgeries',
            'Pioneer HPB fellow in Bangladesh',
            'Laparoscopic and open HPB surgery',
          ],
        },
        1,
      ),
      makeSection(
        'qualifications',
        {
          title: 'Educational Background & Achievements',
          items: [
            { degree: 'MBBS', institution: 'Dhaka Medical College', year: '2009' },
            {
              degree: 'BCS (Health)',
              institution: 'Ranked 50th in the 31st BCS',
              year: '',
            },
            { degree: 'MCPS (Surgery)', institution: 'BCPS', year: '' },
            {
              degree: 'FCPS (Surgery)',
              institution: 'One of the youngest fellows of BCPS',
              year: '',
            },
            {
              degree: 'FCPS (Hepatobiliary & Pancreatic Surgery)',
              institution: 'Only the 5th fellow of this discipline from BCPS',
              year: '',
            },
          ],
          achievements: [
            'Fellowship — Gangaram Hospital, New Delhi, Gyan Barman Fellow',
            'Pioneer HPB Fellow in Bangladesh',
            'Participated in liver-transplant surgeries at BIRDEM',
          ],
        },
        2,
      ),
      makeSection(
        'services',
        {
          title: 'Advanced Surgical Services',
          items: [
            {
              name: 'Liver cancer assessment and surgery',
              description:
                'Assessment and surgical treatment for liver tumours, including open and laparoscopic care.',
              duration: '',
              fee: '',
            },
            {
              name: 'Gallstones and laparoscopic gallbladder surgery',
              description:
                'Gallstone symptoms, ultrasound assessment, and laparoscopic cholecystectomy.',
              duration: '',
              fee: '',
            },
            {
              name: 'Common bile-duct stone treatment',
              description:
                'Jaundice, cholangitis, ERCP coordination, and surgical stone removal.',
              duration: '',
              fee: '',
            },
            {
              name: 'Pancreatic cancer and Whipple procedure',
              description:
                'Pancreatic cancer staging, Whipple surgery, and recovery planning.',
              duration: '',
              fee: '',
            },
          ],
        },
        3,
      ),
      makeSection(
        'chambers',
        {
          title: 'Chamber details',
          items: [
            {
              name: 'Ibn Sina Diagnostic Centre',
              address: 'North Badda, Pragati Sarani, Dhaka',
              room: 'Room No. 706',
              phone: '09610009614',
              schedule: 'Saturday – Wednesday · 4:00 PM – 6:00 PM',
              mapsUrl: '23.7842,90.4220',
            },
            {
              name: 'Advanced Gastroliver Centre (Health & Hope Hospital)',
              address: 'Panthopath, Dhaka',
              room: 'Room No. 402 (3rd Floor / Lift 3)',
              phone: '01778897679',
              schedule: 'Saturday – Thursday · 6:00 PM – 10:00 PM',
              mapsUrl: 'Panthopath, Dhaka',
            },
            {
              name: 'Standard Hospital',
              address: 'Ramkanai High School Road, Tengker Par, Brahmanbaria 3400',
              room: '',
              phone: '01710601146',
              schedule: 'Thursday & Friday · 5:00 PM – 10:00 PM',
              mapsUrl: 'Brahmanbaria',
            },
          ],
        },
        4,
      ),
      makeSection(
        'videos',
        {
          title: 'Patient guidance from Dr. Mazhar',
          description:
            'Short explainers on gallbladder stones, fatty liver and related conditions — in plain language.',
          channelUrl: 'https://www.youtube.com/@kazimazharulislam4193',
          items: [
            {
              title: 'Gallbladder stones: delaying surgery can lead to pancreatitis',
              youtubeUrl: 'https://www.youtube.com/watch?v=VMUdhjy8jmw',
              category: 'Gallbladder',
              duration: '3:05',
            },
            {
              title: 'Fatty liver, the silent killer many people ignore',
              youtubeUrl: 'https://www.youtube.com/watch?v=Hff0_5L4NjM',
              category: 'Liver',
              duration: '4:37',
            },
            {
              title:
                'Severe liver and food-pipe infection after taking kabiraj medicine',
              youtubeUrl: 'https://www.youtube.com/watch?v=gSKl3riX7bk',
              category: 'Liver',
              duration: '1:53',
            },
            {
              title: 'Laparoscopic surgery for children',
              youtubeUrl: 'https://www.youtube.com/watch?v=ud7TzchDB6Q',
              category: 'Laparoscopy',
              duration: '1:22',
            },
          ],
        },
        5,
      ),
      makeSection(
        'appointment-booking',
        {
          title: 'Request an Appointment',
          description:
            'Submit an appointment request online or call the serial desk directly.',
          submitLabel: 'Book Appointment',
          successMessage: 'Thank you. The chamber will contact you to confirm.',
        },
        6,
      ),
      makeSection(
        'contact',
        {
          title: 'Chamber & Appointment Information',
          phone: '01870213648',
          email: '',
          address: 'Ibn Sina Diagnostic Centre, North Badda, Pragati Sarani, Dhaka',
          hours: 'Saturday – Wednesday · 4:00 PM – 6:00 PM',
          mapEmbedUrl: '',
        },
        7,
      ),
      makeSection(
        'patient-guides',
        {
          title: 'Answers before your appointment',
          description:
            'Plain-language guides to common liver, gallbladder, bile-duct and pancreatic conditions.',
          items: [
            {
              title: 'Gallstones: symptoms and treatment',
              category: 'Gallbladder',
              excerpt:
                'Gallstone symptoms, ultrasound assessment, bile-duct complications and laparoscopic gallbladder surgery.',
              slug: 'gallstones',
              content:
                'Gallstones can cause pain after meals, nausea, or jaundice if a stone blocks the bile duct. Ultrasound is the usual first test. Many patients are advised laparoscopic gallbladder surgery when stones cause repeated symptoms. This guide is educational and does not replace a consultation.',
            },
            {
              title: 'Understanding liver cancer',
              category: 'Liver',
              excerpt:
                'Liver cancer symptoms, assessment and surgical treatment options with an HPB surgeon.',
              slug: 'liver-cancer',
              content:
                'Liver cancer assessment usually combines imaging, blood tests, and a surgical review. Treatment may include surgery, ablation, medical care, or transplant counselling. Bring previous scans and reports to the appointment.',
            },
            {
              title: 'Understanding pancreatic cancer',
              category: 'Pancreas',
              excerpt:
                'Pancreatic cancer staging, Whipple surgery, and multidisciplinary treatment.',
              slug: 'pancreatic-cancer',
              content:
                'Pancreatic cancer care depends on the tumour site and stage. Some patients are assessed for Whipple surgery or distal pancreatectomy, often with oncology input. Urgent jaundice or severe pain needs prompt review.',
            },
            {
              title: 'Preparing for a Whipple procedure',
              category: 'Procedure',
              excerpt:
                'Why Whipple surgery may be recommended, preoperative assessment, and recovery.',
              slug: 'whipple-procedure',
              content:
                'Whipple surgery removes the head of the pancreas and nearby structures, most often for pancreatic or bile-duct cancer. Preparation includes imaging, nutrition review, and a clear recovery plan. Ask the surgical team which warning signs need urgent contact after discharge.',
            },
          ],
        },
        8,
      ),
      makeSection(
        'faq',
        {
          title: 'Frequently asked questions',
          items: [
            {
              question: 'Who is Dr. Kazi Mazharul Islam?',
              answer:
                'He is a Hepatobiliary-Pancreatic and Laparoscopic Surgeon in Dhaka and Assistant Professor of Surgery at Dhaka Medical College Hospital.',
            },
            {
              question: 'What conditions does a hepatobiliary surgeon treat?',
              answer:
                'Diseases of the liver, gallbladder, bile ducts and pancreas, including stones, jaundice, pancreatitis, and related cancers.',
            },
            {
              question: 'How do I book an appointment?',
              answer:
                'For Ibn Sina Diagnostic Centre, call 09610009614 or 01870213648. Other chambers list their own serial numbers.',
            },
            {
              question: 'Does he perform laparoscopic gallbladder surgery?',
              answer:
                'Yes. He performs laparoscopic cholecystectomy as well as laparoscopic and open surgery for liver, bile-duct and pancreatic disease.',
            },
          ],
        },
        9,
      ),
      makeSection(
        'social-platforms',
        {
          title: 'Connect Online',
          description:
            'Find Dr. Kazi Mazharul Islam on Facebook, YouTube, Instagram, and LinkedIn for updates, information, and direct platform access.',
          items: [
            {
              platform: 'Facebook',
              url: 'https://www.facebook.com/Dr.Kazi.Mazharul.Islam',
              label: 'Open profile',
            },
            {
              platform: 'YouTube',
              url: 'https://www.youtube.com/@kazimazharulislam4193',
              label: 'Open profile',
            },
            {
              platform: 'Instagram',
              url: 'https://www.instagram.com/kazi.m.islam.94/',
              label: 'Open profile',
            },
            {
              platform: 'LinkedIn',
              url: 'https://www.linkedin.com/in/dr-kazi-mazharul-islam/',
              label: 'Open profile',
            },
          ],
        },
        10,
      ),
      makeSection(
        'cta',
        {
          headline: 'Book a chamber visit',
          description: 'Call the serial desk or send an appointment request.',
          buttonLabel: 'Request appointment',
          buttonHref: '#appointment',
        },
        11,
      ),
    ],
  };
})();
