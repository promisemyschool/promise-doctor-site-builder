import type { SpecialityPack } from './pack';
import { font } from './pack';

export const OPHTHALMOLOGY: SpecialityPack = {
  templates: [
    {
      name: 'Ophthalmology Open Eye',
      description: 'A large, calm eye that opens once, with the portrait in the pupil.',
      theme: {
        primaryColor: '#1f6664', secondaryColor: '#123a3b', accentColor: '#1f6664',
        backgroundColor: '#e9f2f0', surfaceColor: '#ffffff', textColor: '#122b2c', mutedTextColor: '#4a6463',
        fontHeading: font('fraunces'), fontBody: font('dm-sans'), borderRadius: '20px',
      },
    },
    {
      name: 'Ophthalmology Sight Chart',
      description: 'The portrait beside a tumbling E chart that sharpens from blurred to clear.',
      theme: {
        primaryColor: '#2449a8', secondaryColor: '#141b2e', accentColor: '#2449a8',
        backgroundColor: '#eff1f4', surfaceColor: '#ffffff', textColor: '#14171f', mutedTextColor: '#545b69',
        fontHeading: font('ibm-plex'), fontBody: font('ibm-plex'), borderRadius: '4px',
      },
    },
    {
      name: 'Ophthalmology Spectacles',
      description: 'A pair of glasses with the portrait in one lens and letters coming clear in the other.',
      theme: {
        primaryColor: '#4c5a2a', secondaryColor: '#262d15', accentColor: '#4c5a2a',
        backgroundColor: '#eff2e6', surfaceColor: '#ffffff', textColor: '#1f2414', mutedTextColor: '#5a614a',
        fontHeading: font('libre-baskerville'), fontBody: font('source-sans'), borderRadius: '16px',
      },
    },
    {
      name: 'Ophthalmology Light Path',
      description: 'Light leaves the portrait, bends through the lens and meets at one point on the retina.',
      theme: {
        primaryColor: '#a2355a', secondaryColor: '#3b1424', accentColor: '#a2355a',
        backgroundColor: '#fbf3f5', surfaceColor: '#ffffff', textColor: '#2e121d', mutedTextColor: '#745460',
        fontHeading: font('source-serif'), fontBody: font('source-sans'), borderRadius: '10px',
      },
    },
    {
      name: 'Ophthalmology Trial Lens',
      description: 'A wheel of trial lenses turns once around the portrait and stops where the letter is clear.',
      theme: {
        primaryColor: '#5a4485', secondaryColor: '#2a2140', accentColor: '#5a4485',
        backgroundColor: '#f4f2f8', surfaceColor: '#ffffff', textColor: '#211a33', mutedTextColor: '#5f5873',
        fontHeading: font('nunito-sans'), fontBody: font('nunito-sans'), borderRadius: '24px',
      },
    },
    {
      name: 'Ophthalmology Iris',
      description: 'The portrait in the pupil of a hazel iris, on a deep navy page.',
      theme: {
        primaryColor: '#8a5a1c', secondaryColor: '#121c2a', accentColor: '#8a5a1c',
        backgroundColor: '#f1f3f5', surfaceColor: '#ffffff', textColor: '#141c27', mutedTextColor: '#555f6c',
        fontHeading: font('outfit'), fontBody: font('dm-sans'), borderRadius: '14px',
      },
    },
  ],
  services: [
    { name: 'Eye test and glasses', description: 'Your sight measured with a chart and trial lenses, then a prescription that suits you.', duration: '30 min', fee: '' },
    { name: 'Cataract assessment and surgery', description: 'Checking how cloudy the lens is, whether to operate and which new lens to choose.', duration: '30–45 min', fee: '' },
    { name: 'Glaucoma care', description: 'Eye pressure and optic nerve checks, with drops or other treatment to protect sight.', duration: '30–45 min', fee: '' },
    { name: 'Retina and diabetic eye check', description: 'A look at the back of the eye for changes from diabetes, blood pressure or age.', duration: '30–45 min', fee: '' },
    { name: "Children's eyes and squint", description: 'Gentle checks for squint, lazy eye and trouble seeing the board at school.', duration: '30 min', fee: '' },
    { name: 'Dry, red and itchy eyes', description: 'Finding the cause of burning, watering or allergy, and calming it.', duration: '20–30 min', fee: '' },
  ],
  bn: {
    'Eye test and glasses': 'চোখ পরীক্ষা ও চশমা',
    'Your sight measured with a chart and trial lenses, then a prescription that suits you.': 'চার্ট ও লেন্স দিয়ে দৃষ্টিশক্তি মেপে আপনার উপযোগী চশমার পাওয়ার ঠিক করা।',
    'Cataract assessment and surgery': 'ছানি পরীক্ষা ও অপারেশন',
    'Checking how cloudy the lens is, whether to operate and which new lens to choose.': 'ছানি কতটা হয়েছে, অপারেশন লাগবে কি না এবং কোন লেন্স উপযুক্ত, তা দেখা।',
    'Glaucoma care': 'গ্লুকোমার চিকিৎসা',
    'Eye pressure and optic nerve checks, with drops or other treatment to protect sight.': 'চোখের চাপ ও অপটিক নার্ভ পরীক্ষা এবং দৃষ্টি রক্ষায় ড্রপ বা অন্য চিকিৎসা।',
    'Retina and diabetic eye check': 'রেটিনা ও ডায়াবেটিসজনিত চোখ পরীক্ষা',
    'A look at the back of the eye for changes from diabetes, blood pressure or age.': 'ডায়াবেটিস, রক্তচাপ বা বয়সের কারণে রেটিনায় কোনো পরিবর্তন হয়েছে কি না দেখা।',
    "Children's eyes and squint": 'শিশুদের চোখ ও ট্যারা চোখ',
    'Gentle checks for squint, lazy eye and trouble seeing the board at school.': 'ট্যারা চোখ, অলস চোখ বা স্কুলে বোর্ড দেখতে অসুবিধা হলে যত্ন নিয়ে পরীক্ষা।',
    'Dry, red and itchy eyes': 'চোখ শুষ্ক, লাল ও চুলকানি',
    'Finding the cause of burning, watering or allergy, and calming it.': 'জ্বালাপোড়া, পানি পড়া বা অ্যালার্জির কারণ খুঁজে আরাম দেওয়া।',
    'Comprehensive eye exams': 'চোখের পূর্ণাঙ্গ পরীক্ষা',
    'Cataract evaluation': 'ছানি পরীক্ষা',
    'Paediatric eye care': 'শিশুদের চোখের চিকিৎসা',
    '30 min': '৩০ মিনিট',
    '20–30 min': '২০–৩০ মিনিট',
  },
};
