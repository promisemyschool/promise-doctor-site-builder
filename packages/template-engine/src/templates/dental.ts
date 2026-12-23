import type { SpecialityPack } from './pack';
import { font } from './pack';

/** The six dentistry templates, in slug order. Each is built around one thing patients know from the dentist. */
export const DENTAL: SpecialityPack = {
  templates: [
    {
      name: 'Dentistry Molar',
      description: 'A large flat molar with its two roots holds the portrait, and one small light follows the crown.',
      theme: {
        primaryColor: '#0f6b68', secondaryColor: '#0d3533', accentColor: '#0f6b68',
        backgroundColor: '#e6f2f0', surfaceColor: '#ffffff', textColor: '#0e2b2a', mutedTextColor: '#47615f',
        fontHeading: font('outfit'), fontBody: font('dm-sans'), borderRadius: '16px',
      },
    },
    {
      name: 'Dentistry Smile',
      description: 'A wide smile under the portrait, its teeth appearing once from the centre outwards.',
      theme: {
        primaryColor: '#a62f52', secondaryColor: '#3b1220', accentColor: '#a62f52',
        backgroundColor: '#fdf1f3', surfaceColor: '#ffffff', textColor: '#331019', mutedTextColor: '#77535d',
        fontHeading: font('fraunces'), fontBody: font('dm-sans'), borderRadius: '24px',
      },
    },
    {
      name: 'Dentistry Chart',
      description: "All 32 teeth drawn as on a dentist's chart around the portrait, one circled at a time.",
      theme: {
        primaryColor: '#2f4356', secondaryColor: '#1a2733', accentColor: '#c63f36',
        backgroundColor: '#eceff2', surfaceColor: '#ffffff', textColor: '#1a2530', mutedTextColor: '#53606c',
        fontHeading: font('source-serif'), fontBody: font('source-sans'), borderRadius: '4px',
      },
    },
    {
      name: 'Dentistry Braces',
      description: 'A row of teeth with brackets: the wire is threaded once and the teeth come into line.',
      theme: {
        primaryColor: '#1f5796', secondaryColor: '#123253', accentColor: '#1f5796',
        backgroundColor: '#fdf3cf', surfaceColor: '#ffffff', textColor: '#14263a', mutedTextColor: '#5a6067',
        fontHeading: font('nunito-sans'), fontBody: font('nunito-sans'), borderRadius: '22px',
      },
    },
    {
      name: 'Dentistry Implant',
      description: 'A quiet X-ray film where the portrait is the new crown on an implant between two natural teeth.',
      theme: {
        primaryColor: '#1d6d8c', secondaryColor: '#0f2631', accentColor: '#1d6d8c',
        backgroundColor: '#edf2f4', surfaceColor: '#ffffff', textColor: '#10222b', mutedTextColor: '#50626b',
        fontHeading: font('ibm-plex'), fontBody: font('ibm-plex'), borderRadius: '10px',
      },
    },
    {
      name: 'Dentistry Mirror',
      description: 'The portrait in the round head of a dental mirror, with the probe lying beside it.',
      theme: {
        primaryColor: '#47633b', secondaryColor: '#24331e', accentColor: '#47633b',
        backgroundColor: '#eef2e8', surfaceColor: '#ffffff', textColor: '#1f2a1a', mutedTextColor: '#566150',
        fontHeading: font('libre-baskerville'), fontBody: font('dm-sans'), borderRadius: '12px',
      },
    },
  ],
  services: [
    { name: 'Scaling and polishing', description: 'Removing hardened plaque from the teeth and along the gum line.', duration: '30 min', fee: '' },
    { name: 'Tooth-coloured filling', description: 'Cleaning out decay and rebuilding the tooth in a matching shade.', duration: '30–45 min', fee: '' },
    { name: 'Root canal treatment', description: 'Cleaning and sealing an infected tooth from the inside so it can be kept.', duration: '45–60 min', fee: '' },
    { name: 'Braces and aligners', description: 'Bringing crowded or uneven teeth into line, step by step.', duration: '30 min', fee: '' },
    { name: 'Dental implant', description: 'Replacing a missing tooth with a small screw in the bone and a crown on top.', duration: '45–60 min', fee: '' },
    { name: 'Teeth whitening', description: 'Lightening stained teeth after a check that they are healthy.', duration: '45–60 min', fee: '' },
  ],
  bn: {
    Dentistry: 'দন্তচিকিৎসা',
    'Consultant Dental': 'কনসালট্যান্ট, দন্তচিকিৎসা',
    'MBBS, FCPS, MD (Dentistry)': 'এমবিবিএস, এফসিপিএস, এমডি (দন্তচিকিৎসা)',
    'MD (Dentistry)': 'এমডি (দন্তচিকিৎসা)',
    'Senior Consultant, Dentistry': 'সিনিয়র কনসালট্যান্ট, দন্তচিকিৎসা',
    'Confident smiles, careful dentistry': 'আত্মবিশ্বাসী হাসি, যত্নশীল দন্তচিকিৎসা',
    'Family, cosmetic, and implant dentistry with clear treatment plans.': 'পরিবারের সবার দাঁতের যত্ন, কসমেটিক ও ইমপ্ল্যান্ট চিকিৎসা, স্পষ্ট পরিকল্পনাসহ।',
    'Family dentistry': 'পরিবারের দাঁতের যত্ন',
    'Personalized family dentistry with clear next steps.': 'পরিবারের সবার দাঁতের যত্ন, স্পষ্ট পরবর্তী ধাপসহ।',
    'Cosmetic dentistry': 'কসমেটিক দন্তচিকিৎসা',
    'Personalized cosmetic dentistry with clear next steps.': 'আপনার প্রয়োজন অনুযায়ী কসমেটিক দন্তচিকিৎসা, স্পষ্ট পরবর্তী ধাপসহ।',
    'Implant consultations': 'ইমপ্ল্যান্ট পরামর্শ',
    'Personalized implant consultations with clear next steps.': 'আপনার প্রয়োজন অনুযায়ী ইমপ্ল্যান্ট পরামর্শ, স্পষ্ট পরবর্তী ধাপসহ।',
    'Scaling and polishing': 'স্কেলিং ও পলিশিং',
    'Removing hardened plaque from the teeth and along the gum line.': 'দাঁত ও মাড়ির কিনারায় জমে থাকা শক্ত পাথর পরিষ্কার করা।',
    'Tooth-coloured filling': 'দাঁতের রঙের ফিলিং',
    'Cleaning out decay and rebuilding the tooth in a matching shade.': 'ক্ষয় পরিষ্কার করে দাঁতের রঙের সঙ্গে মিলিয়ে গর্ত ভরাট করা।',
    'Root canal treatment': 'রুট ক্যানেল চিকিৎসা',
    'Cleaning and sealing an infected tooth from the inside so it can be kept.': 'সংক্রমিত দাঁতের ভেতর পরিষ্কার করে সিল করা, যাতে দাঁতটি রাখা যায়।',
    'Braces and aligners': 'ব্রেস ও অ্যালাইনার',
    'Bringing crowded or uneven teeth into line, step by step.': 'আঁকাবাঁকা বা ঠাসাঠাসি দাঁত ধাপে ধাপে সোজা করা।',
    'Dental implant': 'ডেন্টাল ইমপ্ল্যান্ট',
    'Replacing a missing tooth with a small screw in the bone and a crown on top.': 'হারানো দাঁতের জায়গায় হাড়ে ছোট স্ক্রু বসিয়ে তার ওপর ক্রাউন লাগানো।',
    'Teeth whitening': 'দাঁত সাদা করা',
    'Lightening stained teeth after a check that they are healthy.': 'দাঁত সুস্থ আছে কি না দেখে নিয়ে দাগ হালকা করা।',
    '45–60 min': '৪৫–৬০ মিনিট',
  },
};
