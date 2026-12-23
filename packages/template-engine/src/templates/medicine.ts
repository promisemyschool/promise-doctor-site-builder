/* Medicine */
import type { SpecialityPack } from './pack';
import { font } from './pack';

const thermometer = {
  primaryColor: '#2450a4', secondaryColor: '#14264d', accentColor: '#e0705c',
  backgroundColor: '#eef3fb', surfaceColor: '#ffffff', textColor: '#11203f', mutedTextColor: '#50607f',
  fontHeading: font('outfit'), fontBody: font('dm-sans'), borderRadius: '16px',
};

export const MEDICINE: SpecialityPack = {
  templates: [
    // medicine-01 keeps the Signature design; the registry never reads this entry.
    { name: 'Internal Medicine', description: 'The portrait beside a slim thermometer at a healthy 37 degrees.', theme: thermometer },
    { name: 'Internal Medicine Thermometer', description: 'A slim thermometer beside the portrait, its column rising once to a healthy 37 degrees.', theme: thermometer },
    {
      name: 'Internal Medicine Whole Body',
      description: 'A calm view of the whole body beside the portrait, one organ softly lit at a time.',
      theme: {
        primaryColor: '#17677a', secondaryColor: '#12303a', accentColor: '#17677a',
        backgroundColor: '#eef4f5', surfaceColor: '#ffffff', textColor: '#10282f', mutedTextColor: '#4d666e',
        fontHeading: font('fraunces'), fontBody: font('dm-sans'), borderRadius: '10px',
      },
    },
    {
      name: 'Internal Medicine Dose Day',
      description: 'A day from sunrise to moon over the portrait, with the dose written 1 + 0 + 1.',
      theme: {
        primaryColor: '#474a9c', secondaryColor: '#23244f', accentColor: '#eba93c',
        backgroundColor: '#f4f5fc', surfaceColor: '#ffffff', textColor: '#1d1e40', mutedTextColor: '#5a5c7e',
        fontHeading: font('nunito-sans'), fontBody: font('nunito-sans'), borderRadius: '24px',
      },
    },
    {
      name: 'Internal Medicine Laboratory',
      description: 'The portrait inside a sample tube, in a rack of blood tubes that fill once.',
      theme: {
        primaryColor: '#93304a', secondaryColor: '#33161f', accentColor: '#93304a',
        backgroundColor: '#f4f2f4', surfaceColor: '#ffffff', textColor: '#28181d', mutedTextColor: '#65565c',
        fontHeading: font('ibm-plex'), fontBody: font('ibm-plex'), borderRadius: '6px',
      },
    },
    {
      name: 'Internal Medicine Prescription',
      description: 'The portrait clipped to a prescription sheet while a pen writes the Rx sign once.',
      theme: {
        primaryColor: '#2f6244', secondaryColor: '#1a3526', accentColor: '#2f6244',
        backgroundColor: '#e6ede5', surfaceColor: '#ffffff', textColor: '#17281e', mutedTextColor: '#4c6153',
        fontHeading: font('libre-baskerville'), fontBody: font('source-sans'), borderRadius: '4px',
      },
    },
  ],
  services: [
    { name: 'Diabetes care', description: 'Sugar tests, food advice and medicine or insulin adjusted to your day.', duration: '30 min', fee: '' },
    { name: 'Blood pressure control', description: 'Regular readings, simple habits and the right dose to keep it steady.', duration: '20 min', fee: '' },
    { name: 'Fever and infection', description: 'Finding out whether it is dengue, typhoid or something milder, and treating it.', duration: '20 min', fee: '' },
    { name: 'Stomach and digestion problems', description: 'Acidity, pain, bloating or bowel trouble, examined and explained.', duration: '30 min', fee: '' },
    { name: 'Cough, asthma and breathlessness', description: 'A chest examination, a breathing test if needed, and inhaler guidance.', duration: '30 min', fee: '' },
    { name: 'Thyroid care', description: 'Tiredness, weight change or a neck swelling checked with a simple blood test.', duration: '20 min', fee: '' },
  ],
  bn: {
    'Diabetes care': 'ডায়াবেটিসের চিকিৎসা',
    'Sugar tests, food advice and medicine or insulin adjusted to your day.': 'সুগার পরীক্ষা, খাবারের পরামর্শ এবং আপনার দৈনন্দিন রুটিন অনুযায়ী ওষুধ বা ইনসুলিন।',
    'Blood pressure control': 'রক্তচাপ নিয়ন্ত্রণ',
    'Regular readings, simple habits and the right dose to keep it steady.': 'নিয়মিত মাপা, সহজ কিছু অভ্যাস এবং সঠিক মাত্রার ওষুধে রক্তচাপ স্থির রাখা।',
    'Fever and infection': 'জ্বর ও সংক্রমণ',
    'Finding out whether it is dengue, typhoid or something milder, and treating it.': 'ডেঙ্গু, টাইফয়েড নাকি সাধারণ জ্বর, তা নির্ণয় করে চিকিৎসা।',
    'Stomach and digestion problems': 'পেট ও হজমের সমস্যা',
    'Acidity, pain, bloating or bowel trouble, examined and explained.': 'অ্যাসিডিটি, পেটব্যথা, পেট ফাঁপা বা পায়খানার সমস্যা পরীক্ষা করে বুঝিয়ে বলা।',
    'Cough, asthma and breathlessness': 'কাশি, হাঁপানি ও শ্বাসকষ্ট',
    'A chest examination, a breathing test if needed, and inhaler guidance.': 'বুক পরীক্ষা, প্রয়োজনে শ্বাসের পরীক্ষা এবং ইনহেলার ব্যবহারের নিয়ম।',
    'Thyroid care': 'থাইরয়েডের চিকিৎসা',
    'Tiredness, weight change or a neck swelling checked with a simple blood test.': 'ক্লান্তি, ওজনের পরিবর্তন বা গলা ফোলা হলে সহজ রক্ত পরীক্ষায় যাচাই।',
    '20 min': '২০ মিনিট',
    '30 min': '৩০ মিনিট',
  },
};
