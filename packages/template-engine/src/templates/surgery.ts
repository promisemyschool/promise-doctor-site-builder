import type { SpecialityPack } from './pack';
import { font } from './pack';

/** The six surgery templates, in slug order. Each is built around one thing patients connect with an operation. */
export const SURGERY: SpecialityPack = {
  templates: [
    {
      name: 'Surgery Theatre Light',
      description: 'An operating light above the portrait, its soft beam falling on the doctor.',
      theme: {
        primaryColor: '#1f6b62', secondaryColor: '#12302f', accentColor: '#1f6b62',
        backgroundColor: '#eef4f1', surfaceColor: '#ffffff', textColor: '#112523', mutedTextColor: '#4d635e',
        fontHeading: font('outfit'), fontBody: font('dm-sans'), borderRadius: '14px',
      },
    },
    {
      name: 'Surgery Suture',
      description: 'The portrait stitched to the page with a fine running stitch, the curved needle resting beside it.',
      theme: {
        primaryColor: '#2b4a9f', secondaryColor: '#1a2550', accentColor: '#2b4a9f',
        backgroundColor: '#f9eef0', surfaceColor: '#ffffff', textColor: '#1b2142', mutedTextColor: '#5d5c78',
        fontHeading: font('fraunces'), fontBody: font('dm-sans'), borderRadius: '10px',
      },
    },
    {
      name: 'Surgery Instruments',
      description: 'Scalpel, forceps, scissors and needle holder laid in order on a tray beside the portrait.',
      theme: {
        primaryColor: '#1d5486', secondaryColor: '#11304d', accentColor: '#1d5486',
        backgroundColor: '#e7eff6', surfaceColor: '#ffffff', textColor: '#0f2436', mutedTextColor: '#4b6072',
        fontHeading: font('ibm-plex'), fontBody: font('ibm-plex'), borderRadius: '4px',
      },
    },
    {
      name: 'Surgery Keyhole',
      description: 'The round view of a keyhole operation, with a slim instrument reaching in from each side.',
      theme: {
        primaryColor: '#17565f', secondaryColor: '#12343a', accentColor: '#17565f',
        backgroundColor: '#f7f2cf', surfaceColor: '#fffef6', textColor: '#132a2e', mutedTextColor: '#565d49',
        fontHeading: font('nunito-sans'), fontBody: font('nunito-sans'), borderRadius: '22px',
      },
    },
    {
      name: 'Surgery Theatre Doors',
      description: 'The double doors of an operating theatre, the portrait in the round window and the sign softly lit.',
      theme: {
        primaryColor: '#514a8c', secondaryColor: '#25213f', accentColor: '#514a8c',
        backgroundColor: '#efeef6', surfaceColor: '#ffffff', textColor: '#1f1c36', mutedTextColor: '#5b5873',
        fontHeading: font('source-serif'), fontBody: font('source-sans'), borderRadius: '12px',
      },
    },
    {
      name: 'Surgery Recovery',
      description: 'The road from first visit to follow-up, drawn step by step and ending at the doctor.',
      theme: {
        primaryColor: '#8a2f55', secondaryColor: '#3d1428', accentColor: '#8a2f55',
        backgroundColor: '#edf3e6', surfaceColor: '#ffffff', textColor: '#2c1a22', mutedTextColor: '#5c5a52',
        fontHeading: font('libre-baskerville'), fontBody: font('source-sans'), borderRadius: '18px',
      },
    },
  ],
  services: [
    { name: 'Gallstone treatment', description: 'Checking whether stones are causing your pain, and planning keyhole removal of the gallbladder if needed.', duration: '30 min', fee: '' },
    { name: 'Appendix pain assessment', description: 'Prompt examination and tests for pain in the lower right side of the belly.', duration: '20–30 min', fee: '' },
    { name: 'Hernia repair', description: 'Examining the swelling and choosing between open and keyhole repair.', duration: '30 min', fee: '' },
    { name: 'Piles and fissure care', description: 'Private, respectful treatment, starting with medicine and simple procedures where possible.', duration: '20–30 min', fee: '' },
    { name: 'Laparoscopic surgery', description: 'Operations through small openings, explained step by step before you decide.', duration: '30–45 min', fee: '' },
    { name: 'Wound and dressing care', description: 'Dressing changes, stitch removal and advice for clean healing at home.', duration: '15–20 min', fee: '' },
  ],
  bn: {
    'Gallstone treatment': 'পিত্তথলির পাথরের চিকিৎসা',
    'Checking whether stones are causing your pain, and planning keyhole removal of the gallbladder if needed.': 'ব্যথার কারণ পাথর কি না পরীক্ষা করা এবং প্রয়োজনে ল্যাপারোস্কোপিতে পিত্তথলি অপসারণের পরিকল্পনা।',
    'Appendix pain assessment': 'অ্যাপেন্ডিক্সের ব্যথা পরীক্ষা',
    'Prompt examination and tests for pain in the lower right side of the belly.': 'তলপেটের ডান পাশের ব্যথায় দ্রুত শারীরিক পরীক্ষা ও প্রয়োজনীয় টেস্ট।',
    'Hernia repair': 'হার্নিয়া অপারেশন',
    'Examining the swelling and choosing between open and keyhole repair.': 'ফোলা অংশ পরীক্ষা করে ওপেন না ল্যাপারোস্কোপিক অপারেশন উপযুক্ত তা ঠিক করা।',
    'Piles and fissure care': 'পাইলস ও ফিশারের চিকিৎসা',
    'Private, respectful treatment, starting with medicine and simple procedures where possible.': 'গোপনীয়তা ও সম্মান বজায় রেখে চিকিৎসা, সম্ভব হলে ওষুধ ও ছোট প্রসিডিউর দিয়ে শুরু।',
    'Laparoscopic surgery': 'ল্যাপারোস্কোপিক সার্জারি',
    'Operations through small openings, explained step by step before you decide.': 'ছোট ছিদ্র দিয়ে অপারেশন, সিদ্ধান্তের আগে প্রতিটি ধাপ বুঝিয়ে বলা হয়।',
    'Wound and dressing care': 'ক্ষত ও ড্রেসিং সেবা',
    'Dressing changes, stitch removal and advice for clean healing at home.': 'ড্রেসিং বদলানো, সেলাই কাটা এবং বাড়িতে ক্ষতের যত্নের পরামর্শ।',
    Surgery: 'সার্জারি',
    'Dr. Mahmudul Islam': 'ডা. মাহমুদুল ইসলাম',
    'General, laparoscopic, and referral surgical consultations.': 'জেনারেল ও ল্যাপারোস্কোপিক সার্জারি এবং রেফার্ড রোগীদের সার্জিক্যাল পরামর্শ।',
    'MBBS, FCPS, MD (Surgery)': 'এমবিবিএস, এফসিপিএস, এমডি (সার্জারি)',
    'MD (Surgery)': 'এমডি (সার্জারি)',
    'Senior Consultant, Surgery': 'সিনিয়র কনসালট্যান্ট, সার্জারি',
    'Consultant Surgery': 'কনসালট্যান্ট, সার্জারি',
    'Specialist training in surgery': 'সার্জারিতে বিশেষায়িত প্রশিক্ষণ',
    'Dr. Mahmudul Islam provides surgery care with a focus on clear communication and evidence-based treatment.':
      'ডা. মাহমুদুল ইসলাম স্পষ্ট যোগাযোগ ও প্রমাণভিত্তিক চিকিৎসার মাধ্যমে সার্জারি সেবা দেন।',
    'General surgery consults': 'জেনারেল সার্জারি পরামর্শ',
    'Personalized general surgery consults with clear next steps.': 'স্পষ্ট পরবর্তী ধাপসহ ব্যক্তিগত জেনারেল সার্জারি পরামর্শ।',
    'Laparoscopic procedures': 'ল্যাপারোস্কোপিক অপারেশন',
    'Personalized laparoscopic procedures with clear next steps.': 'স্পষ্ট পরবর্তী ধাপসহ ব্যক্তিগত ল্যাপারোস্কোপিক চিকিৎসা।',
    'Post-operative follow-up': 'অপারেশনের পর ফলোআপ',
    'Personalized post-operative follow-up with clear next steps.': 'স্পষ্ট পরবর্তী ধাপসহ অপারেশনের পর ব্যক্তিগত ফলোআপ।',
    '15–20 min': '১৫–২০ মিনিট',
    '20–30 min': '২০–৩০ মিনিট',
    '30 min': '৩০ মিনিট',
  },
};
