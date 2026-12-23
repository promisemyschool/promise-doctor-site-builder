import type { SpecialityPack } from './pack';
import { font } from './pack';

/** The six family doctor templates, in slug order. Each is built around everyday care close to home. */
export const GENERAL: SpecialityPack = {
  templates: [
    {
      name: 'General Practice Lamplight',
      description: 'The doctor in the doorway of a small house at dusk, with one lamp glowing softly.',
      theme: {
        primaryColor: '#8a5410', secondaryColor: '#1a2740', accentColor: '#8a5410',
        backgroundColor: '#f3f5f9', surfaceColor: '#ffffff', textColor: '#16203a', mutedTextColor: '#55607a',
        fontHeading: font('fraunces'), fontBody: font('dm-sans'), borderRadius: '10px',
      },
    },
    {
      name: 'General Practice Three Generations',
      description: 'Grandparents, parents and children standing in front of their doctor, as in a family photo.',
      theme: {
        primaryColor: '#8f2d56', secondaryColor: '#3b1226', accentColor: '#8f2d56',
        backgroundColor: '#faf3f6', surfaceColor: '#ffffff', textColor: '#2b121d', mutedTextColor: '#70545f',
        fontHeading: font('libre-baskerville'), fontBody: font('source-sans'), borderRadius: '18px',
      },
    },
    {
      name: "General Practice Doctor's Bag",
      description: 'A classic medical bag, open and ready, with the portrait and everyday tools above it.',
      theme: {
        primaryColor: '#56601c', secondaryColor: '#282d10', accentColor: '#56601c',
        backgroundColor: '#f3f5ea', surfaceColor: '#ffffff', textColor: '#20240f', mutedTextColor: '#5c6148',
        fontHeading: font('source-serif'), fontBody: font('ibm-plex'), borderRadius: '6px',
      },
    },
    {
      name: 'General Practice Family Tree',
      description: 'A smooth family tree with the doctor at its heart and three generations on its branches.',
      theme: {
        primaryColor: '#23693f', secondaryColor: '#10301d', accentColor: '#23693f',
        backgroundColor: '#eff6f0', surfaceColor: '#ffffff', textColor: '#11271a', mutedTextColor: '#4d6656',
        fontHeading: font('nunito-sans'), fontBody: font('nunito-sans'), borderRadius: '24px',
      },
    },
    {
      name: 'General Practice Health Card',
      description: 'A family health card with the portrait as its photo, its ticks written in once.',
      theme: {
        primaryColor: '#1f58a8', secondaryColor: '#112c54', accentColor: '#1f58a8',
        backgroundColor: '#edf3fb', surfaceColor: '#ffffff', textColor: '#10213b', mutedTextColor: '#4f6078',
        fontHeading: font('outfit'), fontBody: font('outfit'), borderRadius: '14px',
      },
    },
    {
      name: 'General Practice Neighbourhood',
      description: 'A soft street map with the doctor in the location pin and a short walk from home.',
      theme: {
        primaryColor: '#0d6865', secondaryColor: '#0b3231', accentColor: '#0d6865',
        backgroundColor: '#f6f8f5', surfaceColor: '#ffffff', textColor: '#112625', mutedTextColor: '#516462',
        fontHeading: font('outfit'), fontBody: font('dm-sans'), borderRadius: '12px',
      },
    },
  ],
  services: [
    { name: 'Family health check', description: 'One visit for the whole family, with blood pressure, sugar and weight checked.', duration: '30–45 min', fee: '' },
    { name: 'Fever and infections', description: 'Finding the cause of a fever and treating it early, dengue season included.', duration: '20 min', fee: '' },
    { name: 'Child health', description: 'Growth, feeding and common childhood illnesses, explained simply to parents.', duration: '20 min', fee: '' },
    { name: 'Diabetes and blood pressure care', description: 'Regular follow-up, medicine review and practical advice on food and walking.', duration: '30 min', fee: '' },
    { name: 'Vaccination', description: 'Advice on which vaccines are due, for children, adults and older people.', duration: '15 min', fee: '' },
    { name: 'Minor injuries and dressings', description: 'Cleaning, dressing and follow-up for small cuts, burns and sprains.', duration: '20–30 min', fee: '' },
  ],
  bn: {
    'Dr. Hasan Mahmud': 'ডা. হাসান মাহমুদ',
    'General Practice': 'জেনারেল প্র্যাকটিস',
    'Consultant General': 'কনসালট্যান্ট, জেনারেল প্র্যাকটিস',
    'Senior Consultant, General Practice': 'সিনিয়র কনসালট্যান্ট, জেনারেল প্র্যাকটিস',
    'Everyday care for the whole family': 'পুরো পরিবারের প্রতিদিনের স্বাস্থ্যসেবা',
    'Family practice visits, preventive check-ups, and calm long-term follow-up.':
      'পারিবারিক চিকিৎসা, প্রতিরোধমূলক চেকআপ এবং দীর্ঘমেয়াদি ফলোআপ।',
    'Family consultations': 'পারিবারিক পরামর্শ',
    'Chronic disease follow-up': 'দীর্ঘমেয়াদি রোগের ফলোআপ',
    'Personalized family consultations with clear next steps.': 'স্পষ্ট পরবর্তী ধাপসহ পারিবারিক পরামর্শ।',
    'Personalized chronic disease follow-up with clear next steps.': 'স্পষ্ট পরবর্তী ধাপসহ দীর্ঘমেয়াদি রোগের ফলোআপ।',
    'Family health check': 'পারিবারিক স্বাস্থ্য পরীক্ষা',
    'One visit for the whole family, with blood pressure, sugar and weight checked.':
      'এক ভিজিটেই পুরো পরিবারের রক্তচাপ, সুগার ও ওজন পরীক্ষা।',
    'Fever and infections': 'জ্বর ও সংক্রমণ',
    'Finding the cause of a fever and treating it early, dengue season included.':
      'জ্বরের কারণ খুঁজে দ্রুত চিকিৎসা, ডেঙ্গুর মৌসুমেও।',
    'Child health': 'শিশুস্বাস্থ্য',
    'Growth, feeding and common childhood illnesses, explained simply to parents.':
      'শিশুর বৃদ্ধি, খাবার ও সাধারণ অসুখ নিয়ে বাবা-মাকে সহজ ভাষায় পরামর্শ।',
    'Diabetes and blood pressure care': 'ডায়াবেটিস ও রক্তচাপের চিকিৎসা',
    'Regular follow-up, medicine review and practical advice on food and walking.':
      'নিয়মিত ফলোআপ, ওষুধ পর্যালোচনা এবং খাবার ও হাঁটা নিয়ে বাস্তব পরামর্শ।',
    Vaccination: 'টিকাদান',
    'Advice on which vaccines are due, for children, adults and older people.':
      'শিশু, প্রাপ্তবয়স্ক ও বয়স্কদের কখন কোন টিকা দরকার, সে বিষয়ে পরামর্শ।',
    'Minor injuries and dressings': 'ছোটখাটো আঘাত ও ড্রেসিং',
    'Cleaning, dressing and follow-up for small cuts, burns and sprains.':
      'ছোট কাটা, পোড়া ও মচকানোর পরিষ্কার, ড্রেসিং ও ফলোআপ।',
    '15 min': '১৫ মিনিট',
    '20 min': '২০ মিনিট',
    '30 min': '৩০ মিনিট',
    '20–30 min': '২০–৩০ মিনিট',
  },
};
