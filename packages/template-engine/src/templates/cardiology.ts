import type { CardioLayout, ThemeConfig } from '../types';
import { font } from './pack';

/** The six cardiology templates, in slug order. Each is built around one thing cardiologists read. */
export const CARDIOLOGY: Array<{
  layoutStyle: CardioLayout;
  name: string;
  description: string;
  theme: Omit<ThemeConfig, 'layoutStyle' | 'revealAnimation'>;
}> = [
  {
    layoutStyle: 'cardio-rhythm',
    name: 'Cardiology Rhythm',
    description: 'A softly tinted heart behind the portrait, on faint ECG paper with one fine trace.',
    theme: {
      primaryColor: '#b01c2e', secondaryColor: '#3f0a16', accentColor: '#e5484d',
      backgroundColor: '#fff8f7', surfaceColor: '#ffffff', textColor: '#2a0d14', mutedTextColor: '#775159',
      fontHeading: font('source-serif'), fontBody: font('source-sans'), borderRadius: '6px',
    },
  },
  {
    layoutStyle: 'cardio-echo',
    name: 'Cardiology Echo',
    description: 'The portrait in a heart, with fine outlines spreading from it like a quiet echo.',
    theme: {
      primaryColor: '#a9482f', secondaryColor: '#161d26', accentColor: '#a9482f',
      backgroundColor: '#eceff3', surfaceColor: '#ffffff', textColor: '#10151c', mutedTextColor: '#55606d',
      fontHeading: font('outfit'), fontBody: font('dm-sans'), borderRadius: '14px',
    },
  },
  {
    layoutStyle: 'cardio-listen',
    name: 'Cardiology Auscultation',
    description: 'A stethoscope looped into a heart around the portrait, with a quiet ripple at the chest piece.',
    theme: {
      primaryColor: '#1d5a78', secondaryColor: '#0f2f42', accentColor: '#e0503f',
      backgroundColor: '#e9f1f4', surfaceColor: '#ffffff', textColor: '#0f2c3d', mutedTextColor: '#4c6877',
      fontHeading: font('nunito-sans'), fontBody: font('nunito-sans'), borderRadius: '26px',
    },
  },
  {
    layoutStyle: 'cardio-vessel',
    name: 'Cardiology Angiogram',
    description: 'A flat heart holds the portrait while the coronary arteries draw around it once.',
    theme: {
      primaryColor: '#8c1620', secondaryColor: '#1b1d21', accentColor: '#d63a3f',
      backgroundColor: '#eeeff1', surfaceColor: '#ffffff', textColor: '#17191c', mutedTextColor: '#565b63',
      fontHeading: font('fraunces'), fontBody: font('dm-sans'), borderRadius: '2px',
    },
  },
  {
    layoutStyle: 'cardio-pressure',
    name: 'Cardiology Pressure',
    description: 'A blood pressure gauge around the portrait, its marker rising once to a healthy 120.',
    theme: {
      primaryColor: '#74305f', secondaryColor: '#2c1427', accentColor: '#74305f',
      backgroundColor: '#f6f2f6', surfaceColor: '#ffffff', textColor: '#281424', mutedTextColor: '#6c5767',
      fontHeading: font('libre-baskerville'), fontBody: font('dm-sans'), borderRadius: '18px',
    },
  },
  {
    layoutStyle: 'cardio-chambers',
    name: 'Cardiology Four Chambers',
    description: 'A heart built from four softly tinted rooms, with slow valves and the portrait inside.',
    theme: {
      primaryColor: '#b0344c', secondaryColor: '#252650', accentColor: '#b0344c',
      backgroundColor: '#faf7f8', surfaceColor: '#ffffff', textColor: '#17153f', mutedTextColor: '#5a5878',
      fontHeading: font('outfit'), fontBody: font('outfit'), borderRadius: '22px',
    },
  },
];

export const CARDIOLOGY_SERVICES = [
  { name: 'ECG and Holter monitoring', description: 'A tracing of your heart rhythm at the chamber, or over 24 hours at home.', duration: '30 min', fee: '' },
  { name: 'Echocardiography', description: 'An ultrasound that shows the heart chambers and valves moving.', duration: '30–45 min', fee: '' },
  { name: 'High blood pressure clinic', description: 'Finding the cause, choosing the right medicine and keeping readings steady.', duration: '20–30 min', fee: '' },
  { name: 'Heart failure care', description: 'Easing breathlessness and swelling, with regular medicine reviews.', duration: '30–45 min', fee: '' },
  { name: 'Angiogram and stent advice', description: 'What a blocked artery means, and which treatments to consider.', duration: '30–45 min', fee: '' },
  { name: 'Preventive heart check', description: 'Cholesterol, sugar, blood pressure and family history reviewed together.', duration: '30 min', fee: '' },
];

export const CARDIOLOGY_BN: Record<string, string> = {
  'ECG and Holter monitoring': 'ইসিজি ও হল্টার মনিটরিং',
  'A tracing of your heart rhythm at the chamber, or over 24 hours at home.': 'চেম্বারে বা বাড়িতে ২৪ ঘণ্টা ধরে হৃদস্পন্দনের ছন্দ রেকর্ড।',
  Echocardiography: 'ইকোকার্ডিওগ্রাফি',
  'An ultrasound that shows the heart chambers and valves moving.': 'আল্ট্রাসাউন্ডে হৃদপিণ্ডের প্রকোষ্ঠ ও ভালভের নড়াচড়া দেখা।',
  'High blood pressure clinic': 'উচ্চ রক্তচাপ ক্লিনিক',
  'Finding the cause, choosing the right medicine and keeping readings steady.': 'কারণ খোঁজা, সঠিক ওষুধ বাছাই এবং রক্তচাপ নিয়ন্ত্রণে রাখা।',
  'Heart failure care': 'হার্ট ফেইলিউরের চিকিৎসা',
  'Easing breathlessness and swelling, with regular medicine reviews.': 'শ্বাসকষ্ট ও ফোলা কমানো এবং নিয়মিত ওষুধ পর্যালোচনা।',
  'Angiogram and stent advice': 'এনজিওগ্রাম ও স্টেন্ট পরামর্শ',
  'What a blocked artery means, and which treatments to consider.': 'ধমনিতে ব্লক মানে কী এবং কোন চিকিৎসা উপযুক্ত।',
  'Preventive heart check': 'হৃদরোগ প্রতিরোধমূলক পরীক্ষা',
  'Cholesterol, sugar, blood pressure and family history reviewed together.': 'কোলেস্টেরল, সুগার, রক্তচাপ ও পারিবারিক ইতিহাস একসঙ্গে পর্যালোচনা।',
  '30 min': '৩০ মিনিট',
  '20–30 min': '২০–৩০ মিনিট',
};
