import { CARDIOLOGY_BN } from './templates/cardiology';
import { PACKS } from './templates/packs';
import { normalizeLocale, type SiteLocale } from './i18n';
import type { SectionConfig, SiteRenderModel } from './types';
import { resolveLocalized } from './localized-text';

const PHRASES: Record<string, string> = {
  ...CARDIOLOGY_BN,
  ...Object.assign({}, ...Object.values(PACKS).map((pack) => pack.bn)),
  Cardiology: 'কার্ডিওলজি',
  Dermatology: 'ডার্মাটোলজি',
  Pediatrics: 'শিশু রোগ',
  Gynecology: 'গাইনি ও প্রসূতি',
  Orthopedics: 'অর্থোপেডিক্স',
  'Internal Medicine': 'মেডিসিন',
  'Dr. Rahim Chowdhury': 'ডা. রহিম চৌধুরী',
  'Dr. Nadia Karim': 'ডা. নাদিয়া করিম',
  'Dr. Farhana Islam': 'ডা. ফারহানা ইসলাম',
  'Dr. Samira Chowdhury': 'ডা. সামিরা চৌধুরী',
  'Dr. Imran Hossain': 'ডা. ইমরান হোসেন',
  'Dr. Tanvir Ahmed': 'ডা. তানভীর আহমেদ',
  'Preventive cardiology, hypertension clinics, and thoughtful long-term follow-up.':
    'প্রতিরোধমূলক হৃদরোগ চিকিৎসা, উচ্চ রক্তচাপের ক্লিনিক এবং দীর্ঘমেয়াদি ফলোআপ।',
  'Medical and aesthetic dermatology grounded in evidence and careful diagnosis.':
    'প্রমাণভিত্তিক চিকিৎসা ও সৌন্দর্য ডার্মাটোলজি, সতর্ক রোগনির্ণয়ের সঙ্গে।',
  'Well-child visits, vaccination guidance, and developmental support for families.':
    'শিশুর নিয়মিত পরীক্ষা, টিকা পরামর্শ এবং পরিবারের জন্য বিকাশ সহায়তা।',
  "Women's health, thoughtfully guided": 'নারীর স্বাস্থ্য, যত্নের সঙ্গে পথনির্দেশ',
  'Antenatal care, screening, and consultations in a respectful clinical setting.':
    'প্রসবপূর্ব সেবা, স্ক্রিনিং এবং সম্মানজনক ক্লিনিক্যাল পরামর্শ।',
  'Restore movement. Reduce pain.': 'চলাফেরা ফিরিয়ে আনুন। ব্যথা কমান।',
  'Joint clinics, sports injuries, and practical rehabilitation plans.':
    'জয়েন্ট ক্লিনিক, খেলার চোট এবং ব্যবহারিক পুনর্বাসন পরিকল্পনা।',
  'Comprehensive internal medicine': 'পূর্ণাঙ্গ মেডিসিন সেবা',
  'Chronic disease care, diagnostic clarity, and preventive check-ups.':
    'দীর্ঘমেয়াদি রোগের চিকিৎসা, স্পষ্ট রোগনির্ণয় এবং প্রতিরোধমূলক চেকআপ।',
  'Heart care with clarity and calm': 'স্পষ্ট ও শান্ত হৃদযত্ন',
  'Healthy skin, confident living': 'সুস্থ ত্বক, আত্মবিশ্বাসী জীবন',
  'Gentle care for growing children': 'বেড়ে ওঠা শিশুদের কোমল যত্ন',
  'Areas of focus': 'বিশেষায়িত ক্ষেত্র',
  Services: 'সেবাসমূহ',
  Qualifications: 'শিক্ষাগত যোগ্যতা',
  'Educational Background & Achievements': 'শিক্ষাগত যোগ্যতা ও অর্জন',
  'Consultant Dentist': 'কনসালট্যান্ট, দন্ত চিকিৎসা',
  'Consultant Family Physician': 'কনসালট্যান্ট, পারিবারিক চিকিৎসক',
  'Consultant ENT': 'কনসালট্যান্ট, নাক, কান ও গলা',
  'Specialist training in ENT': 'নাক, কান ও গলা রোগে বিশেষায়িত প্রশিক্ষণ',
  Experience: 'অভিজ্ঞতা',
  'Hospital affiliations': 'হাসপাতাল সংযুক্তি',
  Chambers: 'চেম্বার',
  'Book an appointment': 'অ্যাপয়েন্টমেন্ট নিন',
  'Share your preferred time and the chamber will confirm availability.':
    'পছন্দের সময় জানান, চেম্বার নিশ্চিত করবে।',
  'Choose a preferred time and we will confirm shortly.':
    'পছন্দের সময় বেছে নিন, আমরা শিগগিরই নিশ্চিত করব।',
  'Request appointment': 'অ্যাপয়েন্টমেন্ট নিন',
  'Thank you. We will contact you to confirm.':
    'ধন্যবাদ। নিশ্চিত করতে আমরা যোগাযোগ করব।',
  'Patient stories': 'রোগীর অভিজ্ঞতা',
  'Health notes': 'স্বাস্থ্য তথ্য',
  'From the blog': 'ব্লগ থেকে',
  'Frequently asked questions': 'সাধারণ জিজ্ঞাসা',
  'Clinic gallery': 'ক্লিনিক গ্যালারি',
  Gallery: 'গ্যালারি',
  Contact: 'যোগাযোগ',
  'Ready for a clearer care plan?': 'আরও স্পষ্ট চিকিৎসা পরিকল্পনা চান?',
  'Book a consultation and bring your questions.':
    'পরামর্শ নিন এবং আপনার প্রশ্নগুলো নিয়ে আসুন।',
  'Ready to take the next step?': 'পরবর্তী ধাপে যেতে প্রস্তুত?',
  'Schedule a consultation at a time that works for you.':
    'আপনার সুবিধামতো সময়ে পরামর্শ নিন।',
  'Book now': 'এখনই বুক করুন',
  'About the doctor': 'চিকিৎসক সম্পর্কে',
  'Heart failure management': 'হার্ট ফেইলিউর ব্যবস্থাপনা',
  'Hypertension clinics': 'উচ্চ রক্তচাপ ক্লিনিক',
  'Preventive cardiology': 'প্রতিরোধমূলক কার্ডিওলজি',
  'Acne & pigment care': 'ব্রণ ও পিগমেন্ট যত্ন',
  'Skin cancer screening': 'ত্বকের ক্যানসার স্ক্রিনিং',
  'Cosmetic dermatology': 'কসমেটিক ডার্মাটোলজি',
  'Well-child visits': 'শিশুর নিয়মিত পরীক্ষা',
  'Vaccination guidance': 'টিকা পরামর্শ',
  'Growth & development': 'বৃদ্ধি ও বিকাশ',
  'Antenatal care': 'প্রসবপূর্ব সেবা',
  "Women's health screening": 'নারীর স্বাস্থ্য স্ক্রিনিং',
  'Menstrual disorders': 'মাসিকের সমস্যা',
  'Joint pain clinics': 'জয়েন্ট ব্যথা ক্লিনিক',
  'Sports injury care': 'খেলার চোটের চিকিৎসা',
  'Fracture follow-up': 'ফ্র্যাকচার ফলোআপ',
  'Chronic disease care': 'দীর্ঘমেয়াদি রোগের চিকিৎসা',
  'Preventive check-ups': 'প্রতিরোধমূলক চেকআপ',
  'Diagnostic evaluation': 'রোগনির্ণয় মূল্যায়ন',
  'Personalized heart failure management with clear next steps.':
    'স্পষ্ট পরবর্তী ধাপসহ ব্যক্তিগত হার্ট ফেইলিউর ব্যবস্থাপনা।',
  'Personalized hypertension clinics with clear next steps.':
    'স্পষ্ট পরবর্তী ধাপসহ ব্যক্তিগত উচ্চ রক্তচাপ ক্লিনিক।',
  'Personalized preventive cardiology with clear next steps.':
    'স্পষ্ট পরবর্তী ধাপসহ ব্যক্তিগত প্রতিরোধমূলক কার্ডিওলজি।',
  'Personalized acne & pigment care with clear next steps.':
    'স্পষ্ট পরবর্তী ধাপসহ ব্যক্তিগত ব্রণ ও পিগমেন্ট যত্ন।',
  'Personalized skin cancer screening with clear next steps.':
    'স্পষ্ট পরবর্তী ধাপসহ ব্যক্তিগত ত্বকের ক্যানসার স্ক্রিনিং।',
  'Personalized cosmetic dermatology with clear next steps.':
    'স্পষ্ট পরবর্তী ধাপসহ ব্যক্তিগত কসমেটিক ডার্মাটোলজি।',
  'Personalized well-child visits with clear next steps.':
    'স্পষ্ট পরবর্তী ধাপসহ শিশুর নিয়মিত পরীক্ষা।',
  'Personalized vaccination guidance with clear next steps.':
    'স্পষ্ট পরবর্তী ধাপসহ টিকা পরামর্শ।',
  'Personalized growth & development with clear next steps.':
    'স্পষ্ট পরবর্তী ধাপসহ বৃদ্ধি ও বিকাশ পর্যবেক্ষণ।',
  'Personalized antenatal care with clear next steps.':
    'স্পষ্ট পরবর্তী ধাপসহ প্রসবপূর্ব সেবা।',
  "Personalized women's health screening with clear next steps.":
    'স্পষ্ট পরবর্তী ধাপসহ নারীর স্বাস্থ্য স্ক্রিনিং।',
  'Personalized menstrual disorders with clear next steps.':
    'স্পষ্ট পরবর্তী ধাপসহ মাসিকের সমস্যার চিকিৎসা।',
  'Personalized joint pain clinics with clear next steps.':
    'স্পষ্ট পরবর্তী ধাপসহ জয়েন্ট ব্যথা ক্লিনিক।',
  'Personalized sports injury care with clear next steps.':
    'স্পষ্ট পরবর্তী ধাপসহ খেলার চোটের চিকিৎসা।',
  'Personalized fracture follow-up with clear next steps.':
    'স্পষ্ট পরবর্তী ধাপসহ ফ্র্যাকচার ফলোআপ।',
  'Personalized chronic disease care with clear next steps.':
    'স্পষ্ট পরবর্তী ধাপসহ দীর্ঘমেয়াদি রোগের চিকিৎসা।',
  'Personalized preventive check-ups with clear next steps.':
    'স্পষ্ট পরবর্তী ধাপসহ প্রতিরোধমূলক চেকআপ।',
  'Personalized diagnostic evaluation with clear next steps.':
    'স্পষ্ট পরবর্তী ধাপসহ রোগনির্ণয় মূল্যায়ন।',
  '30–45 min': '৩০–৪৫ মিনিট',
  Consultation: 'পরামর্শ',
  'Dhanmondi chamber': 'ধানমন্ডি চেম্বার',
  'Uttara chamber': 'উত্তরা চেম্বার',
  'Road 8, Dhanmondi, Dhaka · Floor 2, Room 205':
    'রোড ৮, ধানমন্ডি, ঢাকা · ২য় তলা, রুম ২০৫',
  'Road 7, Sector 4, Uttara, Dhaka · Floor 3, Room 302':
    'রোড ৭, সেক্টর ৪, উত্তরা, ঢাকা · ৩য় তলা, রুম ৩০২',
  'Sat, Mon, Wed · 5:00–9:00 PM': 'শনি, সোম, বুধ · সন্ধ্যা ৫:০০–রাত ৯:০০',
  'Sun, Tue, Thu · 4:00–7:00 PM': 'রবি, মঙ্গল, বৃহস্পতি · বিকেল ৪:০০–সন্ধ্যা ৭:০০',
  'How do I book an appointment?': 'অ্যাপয়েন্টমেন্ট কীভাবে নেব?',
  'Use the booking form on this site or call the chamber during visiting hours.':
    'এই সাইটের ফর্ম ব্যবহার করুন অথবা ভিজিটিং আওয়ারে চেম্বারে কল করুন।',
  'What should I bring to my visit?': 'ভিজিটে কী নিয়ে আসব?',
  'Prior reports, a medication list, and any referral notes if available.':
    'আগের রিপোর্ট, ওষুধের তালিকা এবং থাকলে রেফারেল নোট।',
  'Clear explanations and a calm, thorough consultation. I felt heard.':
    'স্পষ্ট ব্যাখ্যা এবং শান্ত, পূর্ণাঙ্গ পরামর্শ। আমি মনোযোগ পেয়েছি।',
  Patient: 'রোগী',
  'Follow-up visit': 'ফলোআপ ভিজিট',
  'The chamber was organized and the care plan was practical.':
    'চেম্বার গোছানো ছিল এবং চিকিৎসা পরিকল্পনা ব্যবহারিক ছিল।',
  'Family member': 'পরিবারের সদস্য',
  'Patient-first consultations': 'রোগীকেন্দ্রিক পরামর্শ',
  'Evidence-based plans': 'প্রমাণভিত্তিক পরিকল্পনা',
  'Coordinated follow-up': 'সমন্বিত ফলোআপ',
  Bangla: 'বাংলা',
  English: 'ইংরেজি',
  'Dhaka Medical College': 'ঢাকা মেডিকেল কলেজ',
  BSMMU: 'বিএসএমএমইউ',
  'City Specialty Hospital': 'সিটি স্পেশালিটি হাসপাতাল',
  'City Specialty Hospital, Dhaka': 'সিটি স্পেশালিটি হাসপাতাল, ঢাকা',
  Consultant: 'কনসালট্যান্ট',
  Dhaka: 'ঢাকা',
  'Outpatient clinics and coordinated inpatient care.':
    'বহির্বিভাগের ক্লিনিক এবং সমন্বিত অন্তর্বিভাগীয় সেবা।',
  'Understanding cardiology warning signs': 'কার্ডিওলজির সতর্ক সংকেত বোঝা',
  'A short guide to symptoms that deserve a timely consultation.':
    'যেসব উপসর্গে সময়মতো পরামর্শ দরকার তার সংক্ষিপ্ত নির্দেশিকা।',
  Clinic: 'ক্লিনিক',
  'Health note': 'স্বাস্থ্য নোট',
  'This note explains common warning signs, when to seek care, and what to bring to a consultation. It is educational and not a diagnosis.':
    'এই নোটে সাধারণ সতর্ক সংকেত, কখন চিকিৎসা নিতে হবে এবং পরামর্শে কী আনতে হবে তা ব্যাখ্যা করা হয়েছে। এটি শিক্ষামূলক, রোগনির্ণয় নয়।',
  'Cardiologist in a clinical portrait': 'ক্লিনিক্যাল প্রতিকৃতিতে কার্ডিওলজিস্ট',
  'Blood pressure and heart health check': 'রক্তচাপ ও হৃদস্বাস্থ্য পরীক্ষা',
  'Dermatologist in a clinical portrait': 'ক্লিনিক্যাল প্রতিকৃতিতে ডার্মাটোলজিস্ট',
  'Skin treatment in a dermatology clinic': 'ডার্মাটোলজি ক্লিনিকে ত্বকের চিকিৎসা',
  'Pediatrician in a clinical portrait': 'ক্লিনিক্যাল প্রতিকৃতিতে শিশু বিশেষজ্ঞ',
  'Pediatrician examining a child in clinic': 'ক্লিনিকে শিশু পরীক্ষা করছেন শিশু বিশেষজ্ঞ',
  'Gynecologist in a clinical portrait': 'ক্লিনিক্যাল প্রতিকৃতিতে গাইনি বিশেষজ্ঞ',
  'Obstetric ultrasound scans in a women’s health clinic':
    'নারী স্বাস্থ্য ক্লিনিকে প্রসূতি আল্ট্রাসাউন্ড',
  'Orthopedic clinician in a clinical portrait':
    'ক্লিনিক্যাল প্রতিকৃতিতে অর্থোপেডিক চিকিৎসক',
  'Orthopedic review of a knee X-ray': 'হাঁটুর এক্স-রে পর্যালোচনা',
  'Internal medicine physician in a clinical portrait':
    'ক্লিনিক্যাল প্রতিকৃতিতে মেডিসিন চিকিৎসক',
  'Internal medicine consultation': 'মেডিসিন পরামর্শ',
  'Understanding dermatology warning signs': 'ডার্মাটোলজির সতর্ক সংকেত বোঝা',
  'Understanding pediatrics warning signs': 'শিশু রোগের সতর্ক সংকেত বোঝা',
  'Understanding gynecology warning signs': 'গাইনি ও প্রসূতির সতর্ক সংকেত বোঝা',
  'Understanding orthopedic warning signs': 'অর্থোপেডিক্সের সতর্ক সংকেত বোঝা',
  'Understanding medicine warning signs': 'মেডিসিনের সতর্ক সংকেত বোঝা',
  'Cardiology clinic': 'কার্ডিওলজি ক্লিনিক',
  'Dermatology clinic': 'ডার্মাটোলজি ক্লিনিক',
  'Pediatrics clinic': 'শিশু রোগ ক্লিনিক',
  'Gynecology clinic': 'গাইনি ক্লিনিক',
  'Orthopedics clinic': 'অর্থোপেডিক ক্লিনিক',
  'Internal Medicine clinic': 'মেডিসিন ক্লিনিক',
  'Cardiology consultation': 'কার্ডিওলজি পরামর্শ',
  'Dermatology consultation': 'ডার্মাটোলজি পরামর্শ',
  'Pediatrics consultation': 'শিশু রোগ পরামর্শ',
  'Gynecology consultation': 'গাইনি পরামর্শ',
  'Orthopedics consultation': 'অর্থোপেডিক পরামর্শ',
  'Internal Medicine consultation': 'মেডিসিন পরামর্শ',
  'Senior Consultant, Cardiology': 'সিনিয়র কনসালট্যান্ট, কার্ডিওলজি',
  'Senior Consultant, Dermatology': 'সিনিয়র কনসালট্যান্ট, ডার্মাটোলজি',
  'Senior Consultant, Pediatrics': 'সিনিয়র কনসালট্যান্ট, শিশু রোগ',
  'Senior Consultant, Gynecology': 'সিনিয়র কনসালট্যান্ট, গাইনি ও প্রসূতি',
  'Senior Consultant, Orthopedics': 'সিনিয়র কনসালট্যান্ট, অর্থোপেডিক্স',
  'Senior Consultant, Internal Medicine': 'সিনিয়র কনসালট্যান্ট, মেডিসিন',
  'Consultant Cardiology': 'কনসালট্যান্ট কার্ডিওলজি',
  'Consultant Dermatology': 'কনসালট্যান্ট ডার্মাটোলজি',
  'Consultant Pediatrics': 'কনসালট্যান্ট শিশু রোগ',
  'Consultant Gynecology': 'কনসালট্যান্ট গাইনি ও প্রসূতি',
  'Consultant Orthopedic': 'কনসালট্যান্ট অর্থোপেডিক্স',
  'Consultant Medicine': 'কনসালট্যান্ট মেডিসিন',
  'Consultant Cardiologist': 'কনসালট্যান্ট কার্ডিওলজিস্ট',
  'Consultant cardiology': 'কনসালট্যান্ট কার্ডিওলজি',
  'Consultant dermatology': 'কনসালট্যান্ট ডার্মাটোলজি',
  'Consultant pediatrics': 'কনসালট্যান্ট শিশু রোগ',
  'Consultant gynecology': 'কনসালট্যান্ট গাইনি ও প্রসূতি',
  'Consultant orthopedic': 'কনসালট্যান্ট অর্থোপেডিক্স',
  'Consultant medicine': 'কনসালট্যান্ট মেডিসিন',
  'MBBS, FCPS, MD (Cardiology)': 'এমবিবিএস, এফসিপিএস, এমডি (কার্ডিওলজি)',
  'MBBS, FCPS, MD (Dermatology)': 'এমবিবিএস, এফসিপিএস, এমডি (ডার্মাটোলজি)',
  'MBBS, FCPS, MD (Pediatrics)': 'এমবিবিএস, এফসিপিএস, এমডি (শিশু রোগ)',
  'MBBS, FCPS, MD (Gynecology)': 'এমবিবিএস, এফসিপিএস, এমডি (গাইনি ও প্রসূতি)',
  'MBBS, FCPS, MD (Orthopedics)': 'এমবিবিএস, এফসিপিএস, এমডি (অর্থোপেডিক্স)',
  'MBBS, FCPS, MD (Internal Medicine)': 'এমবিবিএস, এফসিপিএস, এমডি (মেডিসিন)',
  'MD (Cardiology)': 'এমডি (কার্ডিওলজি)',
  'MD (Dermatology)': 'এমডি (ডার্মাটোলজি)',
  'MD (Pediatrics)': 'এমডি (শিশু রোগ)',
  'MD (Gynecology)': 'এমডি (গাইনি ও প্রসূতি)',
  'MD (Orthopedics)': 'এমডি (অর্থোপেডিক্স)',
  'MD (Internal Medicine)': 'এমডি (মেডিসিন)',
  '2018 — Present': '২০১৮ — বর্তমান',
};

const BIO_BN: Record<string, string> = {
  'Dr. Rahim Chowdhury provides cardiology care with a focus on clear communication and evidence-based treatment.':
    'ডা. রহিম চৌধুরী স্পষ্ট যোগাযোগ ও প্রমাণভিত্তিক চিকিৎসার মাধ্যমে কার্ডিওলজি সেবা দেন।',
  'Dr. Nadia Karim provides dermatology care with a focus on clear communication and evidence-based treatment.':
    'ডা. নাদিয়া করিম স্পষ্ট যোগাযোগ ও প্রমাণভিত্তিক চিকিৎসার মাধ্যমে ডার্মাটোলজি সেবা দেন।',
  'Dr. Farhana Islam provides pediatrics care with a focus on clear communication and evidence-based treatment.':
    'ডা. ফারহানা ইসলাম স্পষ্ট যোগাযোগ ও প্রমাণভিত্তিক চিকিৎসার মাধ্যমে শিশু রোগের সেবা দেন।',
  'Dr. Samira Chowdhury provides gynecology care with a focus on clear communication and evidence-based treatment.':
    'ডা. সামিরা চৌধুরী স্পষ্ট যোগাযোগ ও প্রমাণভিত্তিক চিকিৎসার মাধ্যমে গাইনি ও প্রসূতি সেবা দেন।',
  'Dr. Imran Hossain provides orthopedic care with a focus on clear communication and evidence-based treatment.':
    'ডা. ইমরান হোসেন স্পষ্ট যোগাযোগ ও প্রমাণভিত্তিক চিকিৎসার মাধ্যমে অর্থোপেডিক সেবা দেন।',
  'Dr. Tanvir Ahmed provides medicine care with a focus on clear communication and evidence-based treatment.':
    'ডা. তানভীর আহমেদ স্পষ্ট যোগাযোগ ও প্রমাণভিত্তিক চিকিৎসার মাধ্যমে মেডিসিন সেবা দেন।',
};

const DAY_BN: Record<string, string> = {
  Sat: 'শনি',
  Sun: 'রবি',
  Mon: 'সোম',
  Tue: 'মঙ্গল',
  Wed: 'বুধ',
  Thu: 'বৃহস্পতি',
  Fri: 'শুক্র',
};

function toBnDigits(value: string) {
  return value.replace(/\d/g, (digit) => '০১২৩৪৫৬৭৮৯'[Number(digit)] || digit);
}

function translateSchedule(value: string) {
  if (!/(Sat|Sun|Mon|Tue|Wed|Thu|Fri)/.test(value) || !value.includes('·')) {
    return null;
  }
  return toBnDigits(
    value.replace(
      /\b(Sat|Sun|Mon|Tue|Wed|Thu|Fri)\b/g,
      (day) => DAY_BN[day] || day,
    ),
  );
}

function translateFee(value: string) {
  if (!/^৳[\d,]+$/.test(value)) return null;
  return toBnDigits(value);
}

function translateValue(value: unknown, locale: SiteLocale): unknown {
  if (locale !== 'bn' || value == null) return value;
  if (typeof value === 'string') {
    return (
      BIO_BN[value] ||
      PHRASES[value] ||
      translateSchedule(value) ||
      translateFee(value) ||
      value
    );
  }
  if (Array.isArray(value)) {
    return value.map((item) => translateValue(item, locale));
  }
  if (typeof value === 'object') {
    const next: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (
        key === 'imageUrl' ||
        key === 'photoUrl' ||
        key === 'coverUrl' ||
        key === 'url' ||
        key === 'slug' ||
        key === 'phone' ||
        key === 'email' ||
        key === 'mapEmbedUrl' ||
        key === 'youtubeUrl' ||
        key === 'channelUrl' ||
        key === 'faviconUrl' ||
        key === 'logoUrl' ||
        key === 'primaryCtaHref' ||
        key === 'secondaryCtaHref' ||
        key === 'buttonHref'
      ) {
        next[key] = nested;
        continue;
      }
      next[key] = translateValue(nested, locale);
    }
    return next;
  }
  return value;
}

export function localizeSections(
  sections: SectionConfig[],
  locale?: string | null,
): SectionConfig[] {
  const loc = normalizeLocale(locale);
  return sections.map((section) => {
    // The doctor's own Bangla wins; untranslated text still gets the phrase dictionary.
    const data = resolveLocalized(section.data, loc, (en) =>
      String(translateValue(en, loc)),
    );
    return {
      ...section,
      data: (loc === 'bn' ? translateValue(data, loc) : data) as Record<
        string,
        unknown
      >,
    };
  });
}

export function localizeText(
  value: string | null | undefined,
  locale?: string | null,
): string | undefined {
  if (!value) return value ?? undefined;
  return String(translateValue(value, normalizeLocale(locale)));
}

export function localizeSiteModel(model: SiteRenderModel): SiteRenderModel {
  const locale = normalizeLocale(model.locale);
  const theme = model.theme?.chrome
    ? { ...model.theme, chrome: resolveLocalized(model.theme.chrome, locale) }
    : model.theme;
  if (locale !== 'bn') {
    return { ...model, theme, locale, sections: localizeSections(model.sections, locale) };
  }
  return {
    ...model,
    theme,
    locale,
    name: localizeText(model.name, locale) || model.name,
    doctorName: localizeText(model.doctorName, locale) || model.doctorName,
    professionalTitle:
      localizeText(model.professionalTitle, locale) || model.professionalTitle,
    chambers: model.chambers?.map((chamber) => ({
      ...chamber,
      name: localizeText(chamber.name, locale) || chamber.name,
    })),
    sections: localizeSections(model.sections, locale),
    blogPost: model.blogPost
      ? {
          ...model.blogPost,
          title: localizeText(model.blogPost.title, locale) || model.blogPost.title,
          excerpt: localizeText(model.blogPost.excerpt, locale),
          content:
            localizeText(model.blogPost.content, locale) ||
            (locale === 'bn'
              ? 'এই নোটে সাধারণ সতর্ক সংকেত, কখন চিকিৎসা নিতে হবে এবং পরামর্শে কী আনতে হবে তা ব্যাখ্যা করা হয়েছে। এটি শিক্ষামূলক, রোগনির্ণয় নয়।'
              : model.blogPost.content),
        }
      : model.blogPost,
  };
}

export function isSafeEmbedUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'www.google.com' ||
        parsed.hostname === 'maps.google.com' ||
        parsed.hostname.endsWith('.google.com'))
    );
  } catch {
    return false;
  }
}
