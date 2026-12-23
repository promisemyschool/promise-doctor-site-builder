import type { SpecialityPack } from './pack';
import { font } from './pack';

export const NEUROLOGY: SpecialityPack = {
  templates: [
    {
      name: 'Neurology Lobes',
      description: 'A softly tinted brain holds the portrait, its lobes lighting one at a time.',
      theme: {
        primaryColor: '#8f3f63', secondaryColor: '#3a1728', accentColor: '#8f3f63',
        backgroundColor: '#fbf5f7', surfaceColor: '#ffffff', textColor: '#2c131f', mutedTextColor: '#735866',
        fontHeading: font('fraunces'), fontBody: font('dm-sans'), borderRadius: '20px',
      },
    },
    {
      name: 'Neurology Neuron',
      description: 'The portrait sits in the body of one long nerve cell while a signal glides along it.',
      theme: {
        primaryColor: '#12685f', secondaryColor: '#0b322e', accentColor: '#d9622b',
        backgroundColor: '#eef5f3', surfaceColor: '#ffffff', textColor: '#0e2a27', mutedTextColor: '#4d6863',
        fontHeading: font('outfit'), fontBody: font('dm-sans'), borderRadius: '14px',
      },
    },
    {
      name: 'Neurology One Line',
      description: 'A head and the brain inside it, drawn in one unbroken line beside an arched portrait.',
      theme: {
        primaryColor: '#4d5f1d', secondaryColor: '#262e12', accentColor: '#4d5f1d',
        backgroundColor: '#f4f6ee', surfaceColor: '#ffffff', textColor: '#20260f', mutedTextColor: '#5c6349',
        fontHeading: font('libre-baskerville'), fontBody: font('source-sans'), borderRadius: '8px',
      },
    },
    {
      name: 'Neurology Pathway',
      description: 'Brain, spinal cord and the long nerves to the limbs, with one impulse on its way down.',
      theme: {
        primaryColor: '#17609c', secondaryColor: '#0c2f4f', accentColor: '#e08a1e',
        backgroundColor: '#e6eff8', surfaceColor: '#ffffff', textColor: '#0d2740', mutedTextColor: '#4a6178',
        fontHeading: font('ibm-plex'), fontBody: font('ibm-plex'), borderRadius: '24px',
      },
    },
    {
      name: 'Neurology MRI',
      description: 'A quiet dark hero with a flat brain scan and the portrait in matching ovals.',
      theme: {
        primaryColor: '#226a84', secondaryColor: '#121a20', accentColor: '#226a84',
        backgroundColor: '#eef2f4', surfaceColor: '#ffffff', textColor: '#121b21', mutedTextColor: '#52626b',
        fontHeading: font('source-serif'), fontBody: font('dm-sans'), borderRadius: '10px',
      },
    },
    {
      name: 'Neurology Stroke Signs',
      description: 'Face, arms, speech, time: the four signs of a stroke, clearly drawn beside the portrait.',
      theme: {
        primaryColor: '#3f479f', secondaryColor: '#1d2150', accentColor: '#d2472f',
        backgroundColor: '#f2f3fb', surfaceColor: '#ffffff', textColor: '#1a1d44', mutedTextColor: '#585c80',
        fontHeading: font('nunito-sans'), fontBody: font('nunito-sans'), borderRadius: '22px',
      },
    },
  ],
  services: [
    { name: 'Headache and migraine clinic', description: 'Finding the type of headache and its triggers, with a plan to prevent attacks.', duration: '30 min', fee: '' },
    { name: 'Stroke follow-up care', description: 'Lowering the risk of another stroke and guiding recovery at home.', duration: '30–45 min', fee: '' },
    { name: 'Epilepsy and seizure care', description: 'Choosing the right medicine and helping the family know what to do in a seizure.', duration: '30–45 min', fee: '' },
    { name: "Parkinson's and movement disorders", description: 'Treatment for tremor, stiffness and slow movement, adjusted at each visit.', duration: '30–45 min', fee: '' },
    { name: 'Memory clinic', description: 'Testing memory and thinking, and planning support for patients and carers.', duration: '45 min', fee: '' },
    { name: 'Nerve pain and numbness', description: 'Finding the cause of tingling, burning or weakness in the hands and feet.', duration: '30 min', fee: '' },
  ],
  bn: {
    Neurology: 'নিউরোলজি',
    'Dr. Faridul Alam': 'ডা. ফরিদুল আলম',
    'Senior Consultant, Neurology': 'সিনিয়র কনসালট্যান্ট, নিউরোলজি',
    'Consultant Neurology': 'কনসালট্যান্ট নিউরোলজি',
    'Headache, movement, and nerve-related care with practical plans.': 'মাথাব্যথা, নড়াচড়া ও স্নায়ুর সমস্যার চিকিৎসা, সহজে মেনে চলার মতো পরিকল্পনাসহ।',
    'Dr. Faridul Alam provides neurology care with a focus on clear communication and evidence-based treatment.':
      'ডা. ফরিদুল আলম স্পষ্ট যোগাযোগ ও প্রমাণভিত্তিক চিকিৎসার মাধ্যমে স্নায়ুরোগের সেবা দেন।',
    'Headache clinics': 'মাথাব্যথা ক্লিনিক',
    'Nerve and movement care': 'স্নায়ু ও নড়াচড়ার সমস্যার চিকিৎসা',
    'Neurology follow-up': 'নিউরোলজি ফলো-আপ',
    'Personalized headache clinics with clear next steps.': 'রোগী অনুযায়ী মাথাব্যথার চিকিৎসা, পরবর্তী ধাপ স্পষ্ট করে বুঝিয়ে দেওয়া।',
    'Personalized nerve and movement care with clear next steps.': 'রোগী অনুযায়ী স্নায়ু ও নড়াচড়ার সমস্যার চিকিৎসা, পরবর্তী ধাপ স্পষ্ট করে বুঝিয়ে দেওয়া।',
    'Personalized neurology follow-up with clear next steps.': 'নিয়মিত ফলো-আপ, পরবর্তী ধাপ স্পষ্ট করে বুঝিয়ে দেওয়া।',
    'Understanding neurology warning signs': 'স্নায়ুরোগের সতর্ক সংকেত বোঝা',
    'Headache and migraine clinic': 'মাথাব্যথা ও মাইগ্রেন ক্লিনিক',
    'Finding the type of headache and its triggers, with a plan to prevent attacks.': 'মাথাব্যথার ধরন ও কারণ খুঁজে বের করা এবং বারবার ব্যথা ওঠা ঠেকানোর পরিকল্পনা।',
    'Stroke follow-up care': 'স্ট্রোক পরবর্তী চিকিৎসা',
    'Lowering the risk of another stroke and guiding recovery at home.': 'আবার স্ট্রোকের ঝুঁকি কমানো এবং বাড়িতে সেরে ওঠার পরামর্শ।',
    'Epilepsy and seizure care': 'মৃগী ও খিঁচুনির চিকিৎসা',
    'Choosing the right medicine and helping the family know what to do in a seizure.': 'সঠিক ওষুধ বাছাই এবং খিঁচুনির সময় কী করতে হবে, পরিবারকে তা শেখানো।',
    "Parkinson's and movement disorders": 'পারকিনসন ও নড়াচড়ার সমস্যা',
    'Treatment for tremor, stiffness and slow movement, adjusted at each visit.': 'হাত-পা কাঁপা, শক্ত হয়ে যাওয়া ও ধীর চলাফেরার চিকিৎসা, প্রতি সাক্ষাতে প্রয়োজনমতো সমন্বয়।',
    'Memory clinic': 'স্মৃতিশক্তি ক্লিনিক',
    'Testing memory and thinking, and planning support for patients and carers.': 'স্মৃতি ও চিন্তাশক্তির পরীক্ষা এবং রোগী ও পরিবারের জন্য সহায়তার পরিকল্পনা।',
    'Nerve pain and numbness': 'স্নায়ুর ব্যথা ও অবশভাব',
    'Finding the cause of tingling, burning or weakness in the hands and feet.': 'হাত-পায়ে ঝিনঝিন, জ্বালাপোড়া বা দুর্বলতার কারণ খুঁজে বের করা।',
    '30 min': '৩০ মিনিট',
    '45 min': '৪৫ মিনিট',
  },
};
