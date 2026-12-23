import type { SpecialityPack } from './pack';
import { font } from './pack';

export const GYNECOLOGY: SpecialityPack = {
  templates: [
    {
      name: 'Gynecology Forty Weeks',
      description: 'The pregnancy wheel around the portrait, three trimesters ending at the baby.',
      theme: {
        primaryColor: '#2c6148', secondaryColor: '#16332a', accentColor: '#b04a63',
        backgroundColor: '#f5f8f3', surfaceColor: '#ffffff', textColor: '#15261e', mutedTextColor: '#51645a',
        fontHeading: font('fraunces'), fontBody: font('dm-sans'), borderRadius: '12px',
      },
    },
    {
      name: 'Gynecology In Arms',
      description: 'A mother and her sleeping newborn, drawn in one line before an arched portrait.',
      theme: {
        primaryColor: '#a13a54', secondaryColor: '#471d2a', accentColor: '#a13a54',
        backgroundColor: '#fbf3f4', surfaceColor: '#ffffff', textColor: '#30131c', mutedTextColor: '#745460',
        fontHeading: font('source-serif'), fontBody: font('source-sans'), borderRadius: '8px',
      },
    },
    {
      name: 'Gynecology Moon Cycle',
      description: 'A 28 day cycle in moon phases, arching over the portrait on night blue.',
      theme: {
        primaryColor: '#3f5596', secondaryColor: '#161d3a', accentColor: '#3f5596',
        backgroundColor: '#eff1f7', surfaceColor: '#ffffff', textColor: '#141a33', mutedTextColor: '#565f7c',
        fontHeading: font('outfit'), fontBody: font('outfit'), borderRadius: '14px',
      },
    },
    {
      name: 'Gynecology Womb',
      description: 'A simple flat uterus holds the portrait while an egg travels along the tube.',
      theme: {
        primaryColor: '#743059', secondaryColor: '#2e1525', accentColor: '#743059',
        backgroundColor: '#f5f4f6', surfaceColor: '#ffffff', textColor: '#27161f', mutedTextColor: '#625560',
        fontHeading: font('dm-sans'), fontBody: font('dm-sans'), borderRadius: '20px',
      },
    },
    {
      name: 'Gynecology Growing',
      description: 'Six stages of a growing baby in a row below the portrait, from week 8 to week 40.',
      theme: {
        primaryColor: '#0f6670', secondaryColor: '#0c3339', accentColor: '#0f6670',
        backgroundColor: '#e8f2f2', surfaceColor: '#ffffff', textColor: '#0f2b30', mutedTextColor: '#466269',
        fontHeading: font('nunito-sans'), fontBody: font('nunito-sans'), borderRadius: '24px',
      },
    },
    {
      name: 'Gynecology Shapla',
      description: 'Water lily petals open once around the portrait and hold a sleeping newborn.',
      theme: {
        primaryColor: '#24507f', secondaryColor: '#12294a', accentColor: '#c9547f',
        backgroundColor: '#ebf2f8', surfaceColor: '#ffffff', textColor: '#11243c', mutedTextColor: '#4e6279',
        fontHeading: font('libre-baskerville'), fontBody: font('dm-sans'), borderRadius: '10px',
      },
    },
  ],
  services: [
    { name: 'Pregnancy check-ups', description: 'Blood pressure, growth and the baby’s heartbeat checked at every visit.', duration: '20–30 min', fee: '' },
    { name: 'Pregnancy ultrasound', description: 'A scan to confirm dates and see how the baby is growing.', duration: '20 min', fee: '' },
    { name: 'Period problems', description: 'Finding the reason for heavy, painful or irregular periods, and treating it.', duration: '20–30 min', fee: '' },
    { name: 'PCOS care', description: 'Help with irregular periods, weight, acne and plans for pregnancy.', duration: '30 min', fee: '' },
    { name: 'Cervical screening', description: 'A quick VIA or Pap test that can find early changes before they cause trouble.', duration: '15 min', fee: '' },
    { name: 'Fertility advice', description: 'First tests and clear guidance for couples who are trying for a baby.', duration: '30–45 min', fee: '' },
  ],
  bn: {
    'Pregnancy check-ups': 'গর্ভকালীন চেকআপ',
    'Blood pressure, growth and the baby’s heartbeat checked at every visit.': 'প্রতিবার রক্তচাপ, শিশুর বৃদ্ধি ও হৃদস্পন্দন পরীক্ষা।',
    'Pregnancy ultrasound': 'গর্ভকালীন আল্ট্রাসনোগ্রাম',
    'A scan to confirm dates and see how the baby is growing.': 'প্রসবের সম্ভাব্য তারিখ ও শিশুর বৃদ্ধি দেখার পরীক্ষা।',
    'Period problems': 'মাসিকের জটিলতা',
    'Finding the reason for heavy, painful or irregular periods, and treating it.': 'অতিরিক্ত, ব্যথাযুক্ত বা অনিয়মিত মাসিকের কারণ খুঁজে চিকিৎসা।',
    'PCOS care': 'পিসিওএস চিকিৎসা',
    'Help with irregular periods, weight, acne and plans for pregnancy.': 'অনিয়মিত মাসিক, ওজন, ব্রণ ও সন্তান নেওয়ার পরিকল্পনায় সহায়তা।',
    'Cervical screening': 'জরায়ুমুখের ক্যানসার স্ক্রিনিং',
    'A quick VIA or Pap test that can find early changes before they cause trouble.': 'ভায়া বা প্যাপ টেস্টে জরায়ুমুখের প্রাথমিক পরিবর্তন আগেভাগে ধরা।',
    'Fertility advice': 'বন্ধ্যত্ব বিষয়ে পরামর্শ',
    'First tests and clear guidance for couples who are trying for a baby.': 'সন্তান নিতে ইচ্ছুক দম্পতির প্রাথমিক পরীক্ষা ও স্পষ্ট দিকনির্দেশনা।',
    '15 min': '১৫ মিনিট',
    '20 min': '২০ মিনিট',
    '30 min': '৩০ মিনিট',
    '20–30 min': '২০–৩০ মিনিট',
  },
};
