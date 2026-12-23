import type { SpecialityPack } from './pack';
import { font } from './pack';

export const ENT: SpecialityPack = {
  templates: [
    {
      name: 'ENT Listening',
      description: 'A large flat ear holds the portrait while soft sound arcs arrive beside it.',
      theme: {
        primaryColor: '#2a5a8c', secondaryColor: '#15304d', accentColor: '#2a5a8c',
        backgroundColor: '#f1f5fa', surfaceColor: '#ffffff', textColor: '#12253a', mutedTextColor: '#4f6377',
        fontHeading: font('source-serif'), fontBody: font('source-sans'), borderRadius: '10px',
      },
    },
    {
      name: 'ENT Path of Sound',
      description: 'Sound travels from the outer ear, past the portrait, into the spiral of the inner ear.',
      theme: {
        primaryColor: '#1c6660', secondaryColor: '#10292b', accentColor: '#1c6660',
        backgroundColor: '#eef4f3', surfaceColor: '#ffffff', textColor: '#10292b', mutedTextColor: '#4d6664',
        fontHeading: font('outfit'), fontBody: font('dm-sans'), borderRadius: '14px',
      },
    },
    {
      name: 'ENT Three',
      description: 'Ear, nose and throat as three matching drawings standing beside the portrait.',
      theme: {
        primaryColor: '#a23656', secondaryColor: '#431524', accentColor: '#a23656',
        backgroundColor: '#fbf5f6', surfaceColor: '#ffffff', textColor: '#35131f', mutedTextColor: '#75535e',
        fontHeading: font('nunito-sans'), fontBody: font('nunito-sans'), borderRadius: '24px',
      },
    },
    {
      name: 'ENT Airway',
      description: 'A calm side view of the nose, throat and voice box, with one breath moving through.',
      theme: {
        primaryColor: '#3f6a2a', secondaryColor: '#1d3214', accentColor: '#3f6a2a',
        backgroundColor: '#f2f6ed', surfaceColor: '#ffffff', textColor: '#1a2a13', mutedTextColor: '#56674c',
        fontHeading: font('fraunces'), fontBody: font('dm-sans'), borderRadius: '18px',
      },
    },
    {
      name: 'ENT Head Mirror',
      description: 'The portrait sits in the classic forehead mirror, turning soft light into the throat.',
      theme: {
        primaryColor: '#36485a', secondaryColor: '#1f2a35', accentColor: '#9a6a12',
        backgroundColor: '#eef0f2', surfaceColor: '#ffffff', textColor: '#1a222b', mutedTextColor: '#55616d',
        fontHeading: font('libre-baskerville'), fontBody: font('source-sans'), borderRadius: '4px',
      },
    },
    {
      name: 'ENT Hearing Test',
      description: 'The portrait rises into a hearing chart as the lines for both ears draw across it.',
      theme: {
        primaryColor: '#6a3a80', secondaryColor: '#2a1535', accentColor: '#6a3a80',
        backgroundColor: '#f6f3f9', surfaceColor: '#ffffff', textColor: '#24142d', mutedTextColor: '#655670',
        fontHeading: font('ibm-plex'), fontBody: font('ibm-plex'), borderRadius: '8px',
      },
    },
  ],
  services: [
    { name: 'Hearing test (audiometry)', description: 'A quiet, painless test that shows how well each ear hears high and low sounds.', duration: '30 min', fee: '' },
    { name: 'Ear infection and wax care', description: 'Careful cleaning and treatment for ear pain, discharge or a blocked ear.', duration: '20 min', fee: '' },
    { name: 'Sinus and nasal allergy care', description: 'Relief for a blocked nose, sneezing and facial pressure, starting with the cause.', duration: '20–30 min', fee: '' },
    { name: 'Tonsil and throat care', description: 'Treatment for repeated sore throats, and honest advice on whether surgery is needed.', duration: '20–30 min', fee: '' },
    { name: 'Vertigo and balance clinic', description: 'Finding out why the room spins, with simple manoeuvres and exercises where they help.', duration: '30 min', fee: '' },
    { name: 'Snoring and sleep apnoea', description: 'An airway check for loud snoring or pauses in breathing during sleep.', duration: '30–45 min', fee: '' },
  ],
  bn: {
    'Hearing test (audiometry)': 'হিয়ারিং টেস্ট (অডিওমেট্রি)',
    'A quiet, painless test that shows how well each ear hears high and low sounds.': 'ব্যথাহীন পরীক্ষা, যাতে বোঝা যায় কোন কান তীক্ষ্ণ ও ভারী শব্দ কতটা ভালো শোনে।',
    'Ear infection and wax care': 'কানের সংক্রমণ ও ময়লার চিকিৎসা',
    'Careful cleaning and treatment for ear pain, discharge or a blocked ear.': 'কান ব্যথা, কান দিয়ে পানি বা পুঁজ পড়া এবং কান বন্ধ থাকার যত্নশীল চিকিৎসা।',
    'Sinus and nasal allergy care': 'সাইনাস ও নাকের অ্যালার্জির চিকিৎসা',
    'Relief for a blocked nose, sneezing and facial pressure, starting with the cause.': 'কারণ খুঁজে নাক বন্ধ, হাঁচি ও মুখমণ্ডলের চাপ কমানোর চিকিৎসা।',
    'Tonsil and throat care': 'টনসিল ও গলার চিকিৎসা',
    'Treatment for repeated sore throats, and honest advice on whether surgery is needed.': 'বারবার গলা ব্যথার চিকিৎসা এবং অপারেশন লাগবে কি না সে বিষয়ে সঠিক পরামর্শ।',
    'Vertigo and balance clinic': 'মাথা ঘোরা ও ভারসাম্য ক্লিনিক',
    'Finding out why the room spins, with simple manoeuvres and exercises where they help.': 'মাথা ঘোরার কারণ নির্ণয় এবং প্রয়োজন অনুযায়ী সহজ কৌশল ও ব্যায়াম।',
    'Snoring and sleep apnoea': 'নাক ডাকা ও স্লিপ অ্যাপনিয়া',
    'An airway check for loud snoring or pauses in breathing during sleep.': 'জোরে নাক ডাকা বা ঘুমে শ্বাস থেমে যাওয়ার জন্য শ্বাসপথের পরীক্ষা।',
    ENT: 'নাক, কান ও গলা',
    'Dr. Sabbir Khan': 'ডা. সাব্বির খান',
    'Sinus, hearing, and sleep-related ENT consultations.': 'সাইনাস, শ্রবণ ও ঘুমের সমস্যাসহ নাক, কান ও গলার চিকিৎসা পরামর্শ।',
    'MBBS, FCPS, MD (ENT)': 'এমবিবিএস, এফসিপিএস, এমডি (ইএনটি)',
    'MD (ENT)': 'এমডি (ইএনটি)',
    'Senior Consultant, ENT': 'সিনিয়র কনসালট্যান্ট, নাক, কান ও গলা',
    'Consultant ENT': 'কনসালট্যান্ট, নাক, কান ও গলা',
    'Consultant Ent': 'কনসালট্যান্ট, নাক, কান ও গলা',
    'Specialist training in ent': 'নাক, কান ও গলা রোগে বিশেষায়িত প্রশিক্ষণ',
    'Dr. Sabbir Khan provides ent care with a focus on clear communication and evidence-based treatment.':
      'ডা. সাব্বির খান স্পষ্ট যোগাযোগ ও প্রমাণভিত্তিক চিকিৎসার মাধ্যমে নাক, কান ও গলার সেবা দেন।',
    'Sinus and allergy care': 'সাইনাস ও অ্যালার্জির চিকিৎসা',
    'Personalized sinus and allergy care with clear next steps.': 'স্পষ্ট পরবর্তী ধাপসহ সাইনাস ও অ্যালার্জির ব্যক্তিগত চিকিৎসা।',
    'Hearing evaluation': 'শ্রবণশক্তি মূল্যায়ন',
    'Personalized hearing evaluation with clear next steps.': 'স্পষ্ট পরবর্তী ধাপসহ ব্যক্তিগত শ্রবণশক্তি মূল্যায়ন।',
    'Sleep-related ENT visits': 'ঘুমজনিত নাক ও গলার সমস্যা',
    'Personalized sleep-related ent visits with clear next steps.': 'স্পষ্ট পরবর্তী ধাপসহ ঘুমজনিত নাক ও গলার সমস্যার ব্যক্তিগত চিকিৎসা।',
    '20 min': '২০ মিনিট',
    '30 min': '৩০ মিনিট',
    '20–30 min': '২০–৩০ মিনিট',
  },
};
