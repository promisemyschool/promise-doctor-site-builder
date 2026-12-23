/* Pediatrics */
import type { SpecialityPack } from './pack';
import { font } from './pack';

export const PEDIATRICS: SpecialityPack = {
  templates: [
    {
      name: 'Pediatrics Height Chart',
      description: 'A giraffe height chart beside the portrait, with a marker that rises once to a small child.',
      theme: {
        primaryColor: '#2f6a41', secondaryColor: '#173322', accentColor: '#2f6a41',
        backgroundColor: '#eff5e9', surfaceColor: '#ffffff', textColor: '#16281c', mutedTextColor: '#4f6353',
        fontHeading: font('nunito-sans'), fontBody: font('nunito-sans'), borderRadius: '20px',
      },
    },
    {
      name: 'Pediatrics Cot Mobile',
      description: 'The portrait rests in a crescent moon under a cot mobile, with small shapes swaying at night.',
      theme: {
        primaryColor: '#3f5ca8', secondaryColor: '#182645', accentColor: '#3f5ca8',
        backgroundColor: '#eef1f8', surfaceColor: '#ffffff', textColor: '#141d33', mutedTextColor: '#535e78',
        fontHeading: font('fraunces'), fontBody: font('dm-sans'), borderRadius: '16px',
      },
    },
    {
      name: 'Pediatrics Building Blocks',
      description: 'A small castle of flat toy blocks with the portrait as its largest block.',
      theme: {
        primaryColor: '#1f5196', secondaryColor: '#142c52', accentColor: '#1f5196',
        backgroundColor: '#fdf3cc', surfaceColor: '#fffdf6', textColor: '#1a2439', mutedTextColor: '#5a5c5e',
        fontHeading: font('outfit'), fontBody: font('outfit'), borderRadius: '10px',
      },
    },
    {
      name: 'Pediatrics Growth Curve',
      description: 'The growth chart parents know, its curves rising from birth to five years and to the portrait.',
      theme: {
        primaryColor: '#0b6570', secondaryColor: '#0b3238', accentColor: '#0b6570',
        backgroundColor: '#f1f8f8', surfaceColor: '#ffffff', textColor: '#0f2a2e', mutedTextColor: '#4b6468',
        fontHeading: font('source-serif'), fontBody: font('source-sans'), borderRadius: '6px',
      },
    },
    {
      name: 'Pediatrics Balloon',
      description: 'The portrait in a hot-air balloon that floats a little, with a teddy bear in the basket.',
      theme: {
        primaryColor: '#a63358', secondaryColor: '#3d1626', accentColor: '#a63358',
        backgroundColor: '#e5f0f8', surfaceColor: '#ffffff', textColor: '#25202c', mutedTextColor: '#525c6b',
        fontHeading: font('libre-baskerville'), fontBody: font('source-sans'), borderRadius: '24px',
      },
    },
    {
      name: 'Pediatrics First Steps',
      description: 'Six baby footprints walk across the page, one for each vaccine visit from birth to 15 months.',
      theme: {
        primaryColor: '#654699', secondaryColor: '#2a1d42', accentColor: '#654699',
        backgroundColor: '#f6f3fa', surfaceColor: '#ffffff', textColor: '#231a33', mutedTextColor: '#635a72',
        fontHeading: font('dm-sans'), fontBody: font('dm-sans'), borderRadius: '14px',
      },
    },
  ],
  services: [
    { name: 'Childhood vaccination', description: 'The right vaccine at the right age, with help to catch up on missed doses.', duration: '15–20 min', fee: '' },
    { name: 'Growth and development check', description: 'Weight, height and milestones followed from one visit to the next.', duration: '30 min', fee: '' },
    { name: 'Fever and infection care', description: 'Finding the cause of a fever, and what to watch for at home.', duration: '20–30 min', fee: '' },
    { name: 'Cough, asthma and breathing', description: 'Relief for wheeze and cough, with inhaler and nebuliser use explained.', duration: '20–30 min', fee: '' },
    { name: 'Feeding and nutrition advice', description: 'Breastfeeding, first solid foods and meals for a child who eats little.', duration: '30 min', fee: '' },
    { name: 'Newborn check', description: 'A gentle head-to-toe check in the first days, with time for your questions.', duration: '30 min', fee: '' },
  ],
  bn: {
    'Childhood vaccination': 'শিশুদের টিকা',
    'The right vaccine at the right age, with help to catch up on missed doses.': 'সঠিক বয়সে সঠিক টিকা, বাদ পড়া ডোজ পূরণের পরামর্শসহ।',
    'Growth and development check': 'শিশুর বৃদ্ধি ও বিকাশ পরীক্ষা',
    'Weight, height and milestones followed from one visit to the next.': 'প্রতিবার ওজন, উচ্চতা ও বিকাশের ধাপগুলো মিলিয়ে দেখা।',
    'Fever and infection care': 'জ্বর ও সংক্রমণের চিকিৎসা',
    'Finding the cause of a fever, and what to watch for at home.': 'জ্বরের কারণ খোঁজা এবং বাড়িতে কী খেয়াল রাখবেন তা জানানো।',
    'Cough, asthma and breathing': 'কাশি, হাঁপানি ও শ্বাসকষ্ট',
    'Relief for wheeze and cough, with inhaler and nebuliser use explained.': 'কাশি ও শ্বাসের টান কমানো, ইনহেলার ও নেবুলাইজার ব্যবহারের নিয়মসহ।',
    'Feeding and nutrition advice': 'শিশুর খাবার ও পুষ্টি পরামর্শ',
    'Breastfeeding, first solid foods and meals for a child who eats little.': 'বুকের দুধ, প্রথম বাড়তি খাবার এবং কম খাওয়া শিশুর খাবারের পরামর্শ।',
    'Newborn check': 'নবজাতকের পরীক্ষা',
    'A gentle head-to-toe check in the first days, with time for your questions.': 'জন্মের প্রথম দিনগুলোতে মাথা থেকে পা পর্যন্ত যত্নশীল পরীক্ষা ও আপনার প্রশ্নের উত্তর।',
    '15–20 min': '১৫–২০ মিনিট',
    '20–30 min': '২০–৩০ মিনিট',
    '30 min': '৩০ মিনিট',
  },
};
