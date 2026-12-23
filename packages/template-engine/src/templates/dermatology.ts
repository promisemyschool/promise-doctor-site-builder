import type { SpecialityPack } from './pack';
import { font } from './pack';

export const DERMATOLOGY: SpecialityPack = {
  templates: [
    {
      name: 'Dermatology Dermatoscope',
      description: 'The portrait in the lens of a dermatoscope, with one light moving slowly round its ring.',
      theme: {
        primaryColor: '#7d5526', secondaryColor: '#241a16', accentColor: '#7d5526',
        backgroundColor: '#f5f2ee', surfaceColor: '#ffffff', textColor: '#241a16', mutedTextColor: '#675a51',
        fontHeading: font('ibm-plex'), fontBody: font('ibm-plex'), borderRadius: '12px',
      },
    },
    {
      name: 'Dermatology Skin Layers',
      description: 'A wide, flat section of skin along the page, with the portrait standing on its surface.',
      theme: {
        primaryColor: '#a03a52', secondaryColor: '#4a1a28', accentColor: '#a03a52',
        backgroundColor: '#fdf5f5', surfaceColor: '#ffffff', textColor: '#35131d', mutedTextColor: '#77545d',
        fontHeading: font('fraunces'), fontBody: font('dm-sans'), borderRadius: '18px',
      },
    },
    {
      name: 'Dermatology Skin Tones',
      description: 'The six skin types opened like a fan behind an oval portrait, with a marker gliding between them.',
      theme: {
        primaryColor: '#2f5a45', secondaryColor: '#1b3529', accentColor: '#2f5a45',
        backgroundColor: '#eef2ec', surfaceColor: '#ffffff', textColor: '#1a2a21', mutedTextColor: '#53645a',
        fontHeading: font('libre-baskerville'), fontBody: font('source-sans'), borderRadius: '6px',
      },
    },
    {
      name: 'Dermatology Daylight',
      description: 'The sun crossing the day above the portrait, with the hours of strongest sun marked.',
      theme: {
        primaryColor: '#233a66', secondaryColor: '#17274a', accentColor: '#233a66',
        backgroundColor: '#fff9e6', surfaceColor: '#ffffff', textColor: '#17243f', mutedTextColor: '#5a6072',
        fontHeading: font('nunito-sans'), fontBody: font('nunito-sans'), borderRadius: '26px',
      },
    },
    {
      name: 'Dermatology Moisture',
      description: 'The portrait in a drop of water resting on the skin barrier, as a small drop falls beside it.',
      theme: {
        primaryColor: '#0a6378', secondaryColor: '#0b3a48', accentColor: '#0a6378',
        backgroundColor: '#eaf5f8', surfaceColor: '#ffffff', textColor: '#0c2c36', mutedTextColor: '#4a6670',
        fontHeading: font('outfit'), fontBody: font('dm-sans'), borderRadius: '20px',
      },
    },
    {
      name: 'Dermatology Mole Check',
      description: 'The five ABCDE signs of a changing mole, drawn plainly beside the portrait.',
      theme: {
        primaryColor: '#3a3f45', secondaryColor: '#23272b', accentColor: '#3a3f45',
        backgroundColor: '#f0f1ef', surfaceColor: '#ffffff', textColor: '#1f2326', mutedTextColor: '#5b6165',
        fontHeading: font('source-serif'), fontBody: font('source-sans'), borderRadius: '10px',
      },
    },
  ],
  services: [
    { name: 'Acne treatment', description: 'Calming breakouts and preventing scars, with a routine that suits your skin.', duration: '20–30 min', fee: '' },
    { name: 'Hair loss and scalp care', description: 'Finding out why hair is falling and treating dandruff and scalp problems.', duration: '30 min', fee: '' },
    { name: 'Melasma and pigmentation', description: 'Fading dark patches gradually, with sun protection as part of the plan.', duration: '20–30 min', fee: '' },
    { name: 'Eczema and psoriasis care', description: 'Relief from dry, itchy skin and a simple plan for flare-ups.', duration: '30 min', fee: '' },
    { name: 'Laser treatment', description: 'Laser for unwanted hair, scars and marks, after a skin assessment.', duration: '30–45 min', fee: '' },
    { name: 'Mole and skin check', description: 'A close look at new or changing spots with a dermatoscope.', duration: '20 min', fee: '' },
  ],
  bn: {
    'Acne treatment': 'ব্রণের চিকিৎসা',
    'Calming breakouts and preventing scars, with a routine that suits your skin.': 'ব্রণ কমানো ও দাগ প্রতিরোধ, আপনার ত্বকের উপযোগী নিয়মে।',
    'Hair loss and scalp care': 'চুল পড়া ও মাথার ত্বকের চিকিৎসা',
    'Finding out why hair is falling and treating dandruff and scalp problems.': 'চুল পড়ার কারণ খোঁজা এবং খুশকি ও মাথার ত্বকের সমস্যার চিকিৎসা।',
    'Melasma and pigmentation': 'মেছতা ও ত্বকের কালো দাগ',
    'Fading dark patches gradually, with sun protection as part of the plan.': 'ধীরে ধীরে কালো ছোপ হালকা করা, সঙ্গে রোদ থেকে সুরক্ষার পরামর্শ।',
    'Eczema and psoriasis care': 'একজিমা ও সোরিয়াসিসের চিকিৎসা',
    'Relief from dry, itchy skin and a simple plan for flare-ups.': 'শুষ্ক ত্বক ও চুলকানি থেকে আরাম এবং রোগ বাড়লে কী করবেন তার সহজ পরিকল্পনা।',
    'Laser treatment': 'লেজার চিকিৎসা',
    'Laser for unwanted hair, scars and marks, after a skin assessment.': 'ত্বক পরীক্ষা করে অবাঞ্ছিত লোম, ক্ষতচিহ্ন ও দাগের লেজার চিকিৎসা।',
    'Mole and skin check': 'তিল ও ত্বক পরীক্ষা',
    'A close look at new or changing spots with a dermatoscope.': 'নতুন বা বদলে যাওয়া তিল ও দাগ ডার্মাটোস্কোপ দিয়ে কাছ থেকে দেখা।',
    '20 min': '২০ মিনিট',
    '30 min': '৩০ মিনিট',
    '20–30 min': '২০–৩০ মিনিট',
  },
};
