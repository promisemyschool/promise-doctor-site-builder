/** English name, then how it sounds in Bangla (as the speech engine writes it). */
export type Term = readonly [name: string, ...spoken: string[]];

/** Laboratory and imaging tests, grouped the way they are usually requested. */
export const TESTS: Record<string, readonly Term[]> = {
  Blood: [
    ['CBC', 'সিবিসি', 'সি বি সি', 'কমপ্লিট ব্লাড কাউন্ট', 'রক্তের পরীক্ষা সিবিসি'], ['Hb%', 'হিমোগ্লোবিন'], ['ESR', 'ইএসআর', 'ই এস আর'], ['CRP', 'সিআরপি', 'সি আর পি'], ['Platelet count', 'প্লাটিলেট', 'প্লেটলেট'],
    ['Blood group & Rh', 'ব্লাড গ্রুপ', 'রক্তের গ্রুপ'], ['PT with INR', 'আইএনআর', 'প্রোথ্রম্বিন টাইম'], ['Serum ferritin', 'ফেরিটিন'], ['Peripheral blood film', 'পিবিএফ', 'ব্লাড ফিল্ম'],
  ],
  'Sugar & hormones': [
    ['RBS', 'সুগার টেস্ট', 'সুগার দেখ', 'সুগারটা দেখ', 'সুগারটাও দেখ', 'সুগার পরীক্ষা', 'আরবিএস', 'আর বি এস', 'রেনডম ব্লাড সুগার', 'র‍্যান্ডম ব্লাড সুগার'], ['FBS', 'এফবিএস', 'এফ বি এস', 'ফাস্টিং ব্লাড সুগার', 'খালি পেটে সুগার'], ['2 hours ABF', 'টু আওয়ার্স এবিএফ', 'নাস্তার দুই ঘন্টা পর'], ['HbA1c', 'এইচবিএওয়ানসি', 'এইচ বি এ ওয়ান সি'], ['OGTT', 'ওজিটিটি'],
    ['TSH', 'টিএসএইচ', 'টি এস এইচ'], ['FT4', 'এফটিফোর', 'এফ টি ফোর'], ['FT3', 'এফটিথ্রি', 'এফ টি থ্রি'], ['Serum prolactin', 'প্রোল্যাকটিন'], ['Vitamin D', 'ভিটামিন ডি টেস্ট', 'ভিটামিন ডি লেভেল'],
  ],
  'Kidney, liver & lipid': [
    ['Serum creatinine', 'ক্রিয়েটিনিন', 'ক্রিটিনিন', 'সেরাম ক্রিয়েটিনিন'], ['Blood urea', 'ব্লাড ইউরিয়া'], ['Serum electrolytes', 'ইলেকট্রোলাইট', 'ইলেক্ট্রোলাইট'], ['Serum uric acid', 'ইউরিক এসিড', 'ইউরিক অ্যাসিড'], ['Serum calcium', 'সেরাম ক্যালসিয়াম'],
    ['SGPT (ALT)', 'এসজিপিটি', 'এস জি পি টি'], ['SGOT (AST)', 'এসজিওটি', 'এস জি ও টি'], ['Serum bilirubin', 'বিলিরুবিন'], ['Alkaline phosphatase', 'অ্যালকালাইন ফসফাটেজ'], ['Liver function test', 'লিভার ফাংশন', 'এলএফটি'], ['Serum albumin', 'অ্যালবুমিন'],
    ['Fasting lipid profile', 'লিপিড প্রোফাইল', 'কোলেস্টেরল টেস্ট'], ['Serum lipase', 'লাইপেজ'],
  ],
  'Urine & stool': [
    ['Urine R/M/E', 'ইউরিন আরই', 'ইউরিন আর এম ই', 'ইউরিন টেস্ট', 'প্রস্রাব পরীক্ষা', 'প্রস্রাবের পরীক্ষা', 'পেশাব পরীক্ষা'], ['Urine C/S', 'ইউরিন কালচার', 'প্রস্রাব কালচার'], ['Urine ACR', 'ইউরিন এসিআর'], ['Pregnancy test', 'প্রেগনেন্সি টেস্ট', 'প্রেগন্যান্সি টেস্ট'],
    ['Stool R/M/E', 'স্টুল টেস্ট', 'স্টুল আরই', 'পায়খানা পরীক্ষা'], ['Stool OBT', 'স্টুল ওবিটি'], ['H. pylori stool antigen', 'এইচ পাইলোরি'],
  ],
  Infection: [
    ['Dengue NS1', 'ডেঙ্গু টেস্ট', 'ডেঙ্গু এনএসওয়ান', 'এনএসওয়ান', 'ডেঙ্গু পরীক্ষা'], ['Dengue IgG/IgM', 'ডেঙ্গু আইজিএম', 'ডেঙ্গু আইজিজি'], ['Widal test', 'ওয়াইডাল', 'উইডাল'], ['Blood C/S', 'ব্লাড কালচার'], ['Malaria (ICT)', 'ম্যালেরিয়া টেস্ট'], ['HBsAg', 'এইচবিএসএজি', 'এইচ বি এস এ জি', 'হেপাটাইটিস বি টেস্ট'], ['Anti-HCV', 'এন্টি এইচসিভি', 'অ্যান্টি এইচসিভি'],
    ['VDRL', 'ভিডিআরএল'], ['MT test', 'এমটি টেস্ট', 'মনটু'], ['Sputum for AFB', 'কফ পরীক্ষা', 'এএফবি'], ['GeneXpert', 'জিনএক্সপার্ট', 'জিন এক্সপার্ট'],
  ],
  Heart: [['ECG', 'ইসিজি', 'ই সি জি', 'ইলেকট্রোকার্ডিওগ্রাম'], ['Echocardiogram', 'ইকোকার্ডিওগ্রাম', 'ইকো টেস্ট', 'ইকো করা', 'ইকোকারডিওগ্রাম'], ['ETT', 'ইটিটি'], ['Troponin I', 'ট্রপোনিন', 'ট্রোপোনিন'], ['Holter monitoring', 'হল্টার'], ['NT-proBNP', 'বিএনপি টেস্ট']],
  Imaging: [
    ['Chest X-ray P/A view', 'বুকের এক্সরে', 'বুকের একটা এক্সরে', 'চেস্ট এক্সরে', 'বুকের এক্স রে'], ['USG of whole abdomen', 'আলট্রাসনোগ্রাম', 'আল্ট্রাসনোগ্রাম', 'আলট্রাসনো', 'আল্ট্রাসনো', 'পেটের আলট্রা', 'আলট্রাসাউন্ড'], ['X-ray knee joint B/V', 'হাঁটুর এক্সরে', 'হাঁটুর একটা এক্সরে'], ['X-ray L/S spine B/V', 'কোমরের এক্সরে', 'কোমরের একটা এক্সরে'], ['X-ray cervical spine B/V', 'ঘাড়ের এক্সরে', 'ঘাড়ের একটা এক্সরে'], ['X-ray PNS', 'সাইনাসের এক্সরে', 'সাইনাসের একটা এক্সরে'],
    ['CT scan of brain', 'ব্রেইনের সিটি স্ক্যান', 'মাথার সিটি স্ক্যান'], ['HRCT chest', 'এইচআরসিটি'], ['MRI of brain', 'ব্রেইনের এমআরআই', 'মাথার এমআরআই'], ['MRI of L/S spine', 'কোমরের এমআরআই'], ['Mammography', 'ম্যামোগ্রাম', 'ম্যামোগ্রাফি'],
  ],
  'Scopy & others': [['Endoscopy of upper GIT', 'এন্ডোস্কোপি', 'এন্ডোসকপি'], ['Colonoscopy', 'কোলনোস্কোপি', 'কলোনোস্কোপি'], ['Spirometry', 'স্পাইরোমেট্রি'], ['EEG', 'ইইজি'], ['NCS & EMG', 'এনসিএস'], ['Pap smear', 'প্যাপ স্মিয়ার'], ['FNAC', 'এফএনএসি'], ['Biopsy', 'বায়োপসি'], ['BMD', 'বিএমডি']],
  'Eye & ENT': [['Visual acuity test', 'ভিশন টেস্ট', 'চোখের পাওয়ার পরীক্ষা'], ['Refraction', 'রিফ্রাকশন'], ['Fundoscopy', 'ফান্ডোস্কোপি'], ['Intraocular pressure', 'চোখের প্রেসার'], ['OCT', 'ওসিটি'], ['Audiometry', 'অডিওমেট্রি', 'কানের পরীক্ষা'], ['Tympanometry', 'টিমপ্যানোমেট্রি']],
};

const plain = (s: string) => s.toLowerCase().replace(/ultrasono(gram|graphy)( \(usg\))?|ultrasound( \(usg\))?/g, 'usg').replace(/\b(serum|s\.|blood for|test|titre|of|the|whole|digital)\b|[^a-z0-9]/g, '');
/** The full name, the name without its bracket, and the short form in the bracket. */
const namesOf = (s: string) => [s, s.replace(/\(.*?\)/g, ''), ...[...s.matchAll(/\((.*?)\)/g)].map((m) => m[1]), ...s.split(' / ')].map(plain).filter((x) => x.length > 1);
/** Names from another catalogue that are not another way of writing a test already listed. */
export function extraTests(names: string[]): string[] {
  const known = new Set(Object.values(TESTS).flat().flatMap(([n]) => namesOf(n)));
  return [...new Set(names)].filter((n) => !namesOf(n).some((x) => known.has(x)));
}

export const COMPLAINTS: readonly Term[] = [
  ['Fever', 'গায়ে জ্বর', 'শরীর গরম', 'শরীরটা গরম', 'শরীরটা খুব গরম', 'গা গরম', 'জ্বর জ্বর', 'ফিভার', 'তাপ উঠ', 'জ্বর', 'গা গরম'], ['Cough', 'কাশতে', 'কাশতেছি', 'খুসখুস', 'কফ বের', 'কাশ হয়', 'কফ আস', 'কাশি'], ['Runny nose', 'নাক বন্ধ', 'ঠান্ডা লাগছে', 'ঠান্ডা লেগেছে', 'ঠান্ডা লাইগা', 'নাক ঝর', 'হাঁচি', 'সর্দি', 'নাক দিয়ে পানি'], ['Sore throat', 'গিলতে কষ্ট', 'গলা খুসখুস', 'ঢোক গিলতে', 'গলা জ্বলে', 'গলা ব্যথা', 'গলায় ব্যথা'], ['Headache', 'মাথা ধর', 'হেডেক', 'মাথা যন্ত্রণা', 'মাথা টনটন', 'মাথা ব্যথা', 'মাথায় ব্যথা'], ['Dizziness', 'মাথা ঘুরতেছে', 'মাথা ঘুরছে', 'মাথা চক্কর', 'মাথা ঘুরান', 'মাথা ঘোরা', 'মাথা ঘুরে', 'মাথা ঘোরে', 'মাথা ঘুরায়'],
  ['Vomiting', 'ভমিটিং', 'বমি'], ['Nausea', 'বমি আসে', 'বমি লাগে', 'বমি বমি লাগে', 'বমি বমি', 'বমিভাব'], ['Loose motion', 'লুজ মোশন', 'পাতলা বাথরুম', 'পেট খারাপ', 'পেট নরম', 'ডাইরিয়া', 'পাতলা পায়খানা', 'ডায়রিয়া'], ['Constipation', 'পায়খানা শক্ত', 'পায়খানা হয় না', 'পায়খানা ক্লিয়ার হয় না', 'কোষ্ঠকাঠিন্য', 'পায়খানা কষা'], ['Abdominal pain', 'পেট ব্যথা', 'পেটে ব্যথা', 'পেটব্যথা'], ['Heartburn', 'বুক জ্বলে', 'গ্যাস হয়', 'টক ঢেকুর', 'গলা বুক জ্বল', 'বুক জ্বালা', 'গ্যাস্ট্রিক', 'গ্যাসের সমস্যা', 'এসিডিটি'],
  ['Chest pain', 'বুক ব্যথা', 'বুকে ব্যথা'], ['Shortness of breath', 'শ্বাস নিতে কষ্ট', 'নিঃশ্বাস নিতে কষ্ট', 'নিশ্বাস নিতে কষ্ট', 'দম আটকে', 'দম নিতে কষ্ট', 'হাঁপিয়ে যা', 'হাঁপায় যা', 'শ্বাসকষ্ট', 'শ্বাস কষ্ট', 'দম বন্ধ'], ['Palpitation', 'বুক ধড়পড়', 'বুক ধরফর', 'বুক কাঁপে', 'বুক ধড়ফড়'], ['Back pain', 'কোমর ব্যথা', 'কোমরে ব্যথা', 'পিঠে ব্যথা'], ['Neck pain', 'ঘাড় ব্যথা', 'ঘাড়ে ব্যথা'], ['Knee pain', 'হাঁটু ব্যথা', 'হাঁটুতে ব্যথা'], ['Joint pain', 'গিঁটে ব্যথা', 'জয়েন্টে ব্যথা'], ['Leg pain', 'পা ব্যথা'], ['Hand pain', 'হাত ব্যথা', 'হাতে ব্যথা'], ['Body ache', 'শরীর ব্যথা', 'গায়ে ব্যথা', 'শরীরে ব্যথা'],
  ['Weakness', 'উইকনেস', 'শরীর চলে না', 'বল পাই না', 'শক্তি পাই না', 'দুর্বল', 'দুর্বলতা'], ['Loss of appetite', 'খাইতে পারি না', 'খেতে পারি না', 'খেতে ইচ্ছা করে না', 'খেতে ইচ্ছে করে না', 'খাইতে মন চায় না', 'ক্ষুধা লাগে না', 'খিদা লাগে না', 'খাওয়ার রুচি', 'রুচি নেই', 'অরুচি', 'ক্ষুধামন্দা'], ['Weight loss', 'ওজন কমে'], ['Poor sleep', 'ঘুমাতে পারি না', 'ঘুমাইতে পারি না', 'ঘুম হয় না', 'ঘুম আসে না', 'ঘুম কম'], ['Burning urination', 'প্রস্রাব জ্বালা', 'প্রস্রাব করতে জ্বালা', 'প্রস্রাব করতে কষ্ট', 'পেশাব জ্বালা', 'প্রস্রাবে জ্বালা', 'প্রস্রাবে জ্বালাপোড়া', 'পেশাবে জ্বালা'], ['Frequent urination', 'ঘন ঘন পেশাব', 'বারবার পেশাব', 'বারে বারে প্রস্রাব', 'ঘন ঘন প্রস্রাব', 'বারবার প্রস্রাব'],
  ['Itching', 'খাউজ', 'চুলকানি', 'চুলকায়'], ['Skin rash', 'দানা উঠ', 'গোটা উঠ', 'অ্যালার্জি উঠ', 'র‍্যাশ', 'ফুসকুড়ি'], ['Swelling', 'ফুলে যা', 'ফুইলা', 'ফুলা', 'ফুলে গেছে', 'ফোলা'], ['Eye problem', 'চোখের সমস্যা', 'চোখে সমস্যা'], ['Blurred vision', 'চোখে ঝাপসা', 'ঝাপসা দেখ', 'ভালোমতো দেখতে পাচ্ছি না', 'চোখে কম দেখ'], ['Red eye', 'চোখ লাল'], ['Eye pain', 'চোখে ব্যথা', 'চোখ ব্যথা'], ['Watering of eye', 'চোখ দিয়ে পানি'], ['Ear pain', 'কানে ব্যথা', 'কান ব্যথা'], ['Hearing problem', 'কানে কম শুন'], ['Toothache', 'দাঁত ব্যথা', 'দাঁতে ব্যথা'], ['Bleeding', 'রক্ত পড়', 'রক্তপাত'],
  ['Chills', 'কাঁপুনি', 'শীত শীত'], ['Sweating', 'ঘাম হয়', 'অনেক ঘাম', 'ঘেমে যা'], ['Numbness', 'অবশ', 'ঝিনঝিন', 'ঝিঁঝিঁ'], ['Stiffness', 'শক্ত হয়ে যা', 'শক্ত লাগে'], ['Bloating', 'পেট ফাঁপ', 'পেট ফোলা', 'পেট ভার'], ['Irregular periods', 'মাসিকের সমস্যা', 'মাসিক অনিয়মিত', 'মাসিক হয় না'], ['White discharge', 'সাদা স্রাব'],
];

export const HISTORY: readonly Term[] = [
  ['Diabetes mellitus', 'ডায়াবেটিস', 'ডায়াবেটিক'], ['Hypertension', 'হাই প্রেসার', 'উচ্চ রক্তচাপ', 'হাইপ্রেসার', 'প্রেসারের সমস্যা', 'প্রেসারের রোগী'], ['Bronchial asthma', 'হাঁপানি', 'অ্যাজমা', 'এজমা'], ['Heart disease', 'হার্টের সমস্যা', 'হৃদরোগ', 'হার্ট অ্যাটাক', 'হার্ট এটাক'], ['Kidney disease', 'কিডনির সমস্যা', 'কিডনি রোগ'], ['Thyroid disorder', 'থাইরয়েড'], ['Stroke', 'স্ট্রোক'], ['Previous surgery', 'অপারেশন করা', 'অপারেশন হয়েছিল', 'অপারেশন হয়েছে'], ['Pregnancy', 'গর্ভবতী', 'প্রেগনেন্ট', 'প্রেগন্যান্ট'],
];
export const HABITS: readonly Term[] = [['Smoker', 'সিগারেট', 'ধূমপান'], ['Betel nut', 'পান সুপারি', 'জর্দা']];

/** English label and the Bangla sentence patients read. */
export const ADVICE: readonly (readonly [string, string, ...string[]])[] = [
  ['Drink plenty of water', 'প্রচুর পানি পান করবেন', 'বেশি করে পানি', 'প্রচুর পানি', 'পানি বেশি'], ['Take rest', 'পর্যাপ্ত বিশ্রাম নেবেন', 'বিশ্রাম', 'রেস্টে থাক', 'রেস্ট নি'], ['Avoid oily and spicy food', 'তেল ও ঝাল-মশলাযুক্ত খাবার খাবেন না', 'তেল মশলা', 'ভাজাপোড়া', 'ঝাল কম'], ['Reduce salt', 'খাবারে লবণ কম খাবেন', 'লবণ কম', 'কাঁচা লবণ', 'আলগা লবণ'], ['Avoid sugar and sweets', 'চিনি ও মিষ্টি খাবেন না', 'মিষ্টি খাবেন না', 'মিষ্টি কম', 'চিনি কম'],
  ['Walk 30 minutes daily', 'প্রতিদিন ৩০ মিনিট হাঁটবেন', 'আধা ঘন্টা হাঁট', 'হাঁটাহাঁটি', 'প্রতিদিন হাঁট'], ['Stop smoking', 'ধূমপান করবেন না', 'সিগারেট খাবেন না', 'ধূমপান করবেন না', 'ধূমপান বন্ধ'], ['Avoid cold food and drinks', 'ঠান্ডা খাবার ও পানীয় এড়িয়ে চলবেন', 'ঠান্ডা খাবেন না', 'ঠান্ডা লাগাবেন না'], ['Avoid heavy lifting', 'ভারী জিনিস তুলবেন না', 'ভারী জিনিস'], ['Use warm compress', 'গরম সেঁক দেবেন', 'গরম সেক', 'গরম সেঁক'], ['Finish the full course', 'ওষুধের পুরো কোর্স শেষ করবেন', 'কোর্স শেষ', 'কোর্স কমপ্লিট'], ['Bring reports next visit', 'পরবর্তী সাক্ষাতে রিপোর্ট সঙ্গে আনবেন', 'রিপোর্ট নিয়ে আস', 'রিপোর্ট সঙ্গে'],
];

type Pair = readonly [en: string, bn: string];
export const DOSES: readonly Pair[] = [['1 tablet', '১টি'], ['½ tablet', 'অর্ধেক'], ['2 tablets', '২টি'], ['1 spoon', '১ চামচ'], ['2 spoons', '২ চামচ'], ['1 drop', '১ ফোঁটা'], ['2 puffs', '২ পাফ']];
export const FREQUENCIES = ['1+0+1', '1+1+1', '1+0+0', '0+0+1', '0+1+0', '1+1+0', '1+1+1+1', '½+0+½'] as const;
export const DURATIONS: readonly Pair[] = [['3 days', '৩ দিন'], ['5 days', '৫ দিন'], ['7 days', '৭ দিন'], ['10 days', '১০ দিন'], ['14 days', '১৪ দিন'], ['1 month', '১ মাস'], ['2 months', '২ মাস'], ['Continue', 'চলবে']];
export const INSTRUCTIONS: readonly Pair[] = [['After meal', 'খাবারের পরে'], ['Before meal', 'খাবারের আগে'], ['30 min before meal', 'খাবারের ৩০ মিনিট আগে'], ['At bedtime', 'রাতে ঘুমানোর আগে'], ['If needed', 'প্রয়োজনে'], ['For fever or pain', 'জ্বর বা ব্যথা হলে']];
export const FOLLOW_UPS: readonly Pair[] = [['After 3 days', '৩ দিন পর'], ['After 7 days', '৭ দিন পর'], ['After 15 days', '১৫ দিন পর'], ['After 1 month', '১ মাস পর'], ['With reports', 'রিপোর্টসহ']];

/** Quick entries for the examination box; each is kept as a "label: value unit" line. No sample values: they could be taken for readings. */
export const VITALS = [['BP', 'mmHg'], ['Pulse', '/min'], ['Temp', '°F'], ['SpO₂', '%'], ['Weight', 'kg'], ['RR', '/min']] as const;
const isVital = (line: string) => VITALS.some(([label]) => line.startsWith(`${label}: `));
/** The examination text without the quick entries, and putting it back. */
export const findings = (text: string) => text.split('\n').filter((l) => !isVital(l)).join('\n');
export const setFindings = (text: string, notes: string) => [...text.split('\n').filter(isVital), notes].filter(Boolean).join('\n');
const lineOf = (label: string) => new RegExp(`^${label}: .*$`, 'm');
export function getVital(text: string, label: string, unit: string): string {
  const line = text.match(lineOf(label))?.[0].slice(label.length + 2) ?? '';
  return line.endsWith(` ${unit}`) ? line.slice(0, -unit.length - 1) : line;
}
export function setVital(text: string, label: string, unit: string, value: string): string {
  const line = value.trim() ? `${label}: ${value.trim()} ${unit}` : '';
  const next = lineOf(label).test(text) ? text.replace(lineOf(label), () => line) : [line, text].filter(Boolean).join('\n');
  return next.replace(/\n{2,}/g, '\n').replace(/^\n|\n$/g, '');
}

/** Boxes such as investigations hold one entry per line. */
export const lines = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean);
export const hasLine = (text: string, item: string) => lines(text).some((l) => l.toLowerCase() === item.toLowerCase());
export const toggleLine = (text: string, item: string) => (hasLine(text, item) ? lines(text).filter((l) => l.toLowerCase() !== item.toLowerCase()) : [...lines(text), item]).join('\n');
export const addLines = (text: string, items: string[]) => items.reduce((t, i) => (hasLine(t, i) ? t : [...lines(t), i].join('\n')), text);

/** "1+0+1" already says how much to take, so it needs no separate dose. */
export const isDosePattern = (frequency: string) => /^\s*[\d½¼¾.০-৯]+(\s*\+\s*[\d½¼¾.০-৯]+){1,3}/.test(frequency);
export function missingParts(m: { brand: string; dose: string; frequency: string; duration: string }): string[] {
  return (['brand', 'dose', 'frequency', 'duration'] as const).filter((k) => !m[k].trim() && !(k === 'dose' && isDosePattern(m.frequency)));
}

/** A body part followed closely by a word for pain is a complaint, however it is phrased: "হাঁটুর মধ্যে খুব ব্যথা করে". */
export const BODY: readonly Term[] = [
  ['Headache', 'মাথা'], ['Sore throat', 'গলা'], ['Chest pain', 'বুক'], ['Abdominal pain', 'পেট', 'তলপেট', 'নাভি'], ['Back pain', 'কোমর', 'মাজা', 'পিঠ'], ['Neck pain', 'ঘাড়'], ['Knee pain', 'হাঁটু'], ['Shoulder pain', 'কাঁধ'],
  ['Joint pain', 'গিরা', 'গিঁট', 'জয়েন্ট', 'জোড়া'], ['Leg pain', 'পা', 'পায়ে', 'পায়ের'], ['Hand pain', 'হাত'], ['Body ache', 'শরীর', 'সারা গা', 'গায়ে'], ['Eye pain', 'চোখ'], ['Ear pain', 'কান'], ['Toothache', 'দাঁত'], ['Heel pain', 'গোড়ালি'],
];
export const PAIN = ['ব্যথা', 'ব্যাথা', 'বেথা', 'পেইন', 'যন্ত্রণা', 'কামড়া', 'টনটন', 'মোচড়'] as const;

/**
 * Medicine names doctors in Bangladesh often say, as the speech engine writes them. Names only: used to notice that a
 * medicine was said. Strength, generic and form come from the doctor's own list, never from here.
 */
export const SPOKEN_MEDICINES: readonly Term[] = [
  ['Napa Extra', 'নাপা এক্সট্রা', 'নাপা একস্ট্রা'], ['Napa Extend', 'নাপা এক্সটেন্ড'], ['Napa', 'নাপা'], ['Ace Plus', 'এইস প্লাস'], ['Ace', 'এইস ট্যাবলেট', 'ট্যাবলেট এইস'], ['Paracetamol', 'প্যারাসিটামল', 'প্যারাসিটামোল'],
  ['Seclo', 'সেকলো', 'সেক্লো'], ['Sergel', 'সার্জেল', 'সারজেল'], ['Maxpro', 'ম্যাক্সপ্রো'], ['Losectil', 'লোসেকটিল', 'লোসেক্টিল'], ['Pantonix', 'প্যান্টোনিক্স'], ['Finix', 'ফিনিক্স'], ['Omeprazole', 'ওমিপ্রাজল'], ['Esomeprazole', 'ইসোমিপ্রাজল', 'এসোমিপ্রাজল'], ['Pantoprazole', 'প্যান্টোপ্রাজল'], ['Antacid', 'এন্টাসিড', 'অ্যান্টাসিড'],
  ['Fexo', 'ফেক্সো'], ['Alatrol', 'অ্যালাট্রল', 'এলাট্রল', 'এলাট্রোল'], ['Cetirizine', 'সিটিরিজিন', 'সেটিরিজিন'], ['Histacin', 'হিস্টাসিন'], ['Monas', 'মোনাস'], ['Montelukast', 'মন্টিলুকাস্ট'], ['Rupa', 'রুপা ট্যাবলেট', 'ট্যাবলেট রুপা'], ['Tusca', 'টুসকা'], ['Adovas', 'এডোভাস'],
  ['Zimax', 'জিম্যাক্স'], ['Azithromycin', 'এজিথ্রোমাইসিন', 'অ্যাজিথ্রোমাইসিন', 'এজিথ্রোমাইসিন'], ['Ciprocin', 'সিপ্রোসিন'], ['Ciprofloxacin', 'সিপ্রোফ্লক্সাসিন'], ['Cef-3', 'সেফ থ্রি', 'সেফথ্রি'], ['Cefixime', 'সেফিক্সিম'], ['Cefuroxime', 'সেফুরক্সিম'], ['Moxacil', 'মক্সাসিল'], ['Amoxicillin', 'অ্যামক্সিসিলিন', 'এমোক্সিসিলিন'], ['Flucloxacillin', 'ফ্লুক্লক্সাসিলিন'], ['Doxycycline', 'ডক্সিসাইক্লিন'], ['Filmet', 'ফিলমেট'], ['Amodis', 'এমোডিস', 'অ্যামোডিস'], ['Metronidazole', 'মেট্রোনিডাজল'],
  ['Tory', 'টোরি ট্যাবলেট', 'ট্যাবলেট টোরি'], ['Rolac', 'রোলাক'], ['Naproxen', 'ন্যাপ্রোক্সেন'], ['Ibuprofen', 'আইবুপ্রোফেন'], ['Diclofenac', 'ডাইক্লোফেনাক', 'ডাইক্লোফেনেক'], ['Aceclofenac', 'এসিক্লোফেনাক'], ['Tufnil', 'টাফনিল'], ['Algin', 'এলজিন', 'অ্যালজিন'],
  ['Emistat', 'এমিস্ট্যাট', 'ইমিস্ট্যাট'], ['Omidon', 'ওমিডন'], ['Domperidone', 'ডমপেরিডন'], ['Imotil', 'ইমোটিল'], ['Oral saline', 'ওরস্যালাইন', 'খাবার স্যালাইন', 'ওআরএস'],
  ['Comet', 'কমেট'], ['Metformin', 'মেটফরমিন', 'মেটফর্মিন'], ['Insulin', 'ইনসুলিন'], ['Osartil', 'ওসারটিল', 'ওসার্টিল'], ['Losartan', 'লোসারটান', 'লোসার্টান'], ['Amlodipine', 'এমলোডিপিন', 'অ্যামলোডিপিন'], ['Bisoprolol', 'বিসোপ্রোলল'], ['Atorvastatin', 'এটোরভাস্টাটিন'], ['Rosuvastatin', 'রোসুভাস্টাটিন'], ['Ecosprin', 'ইকোস্প্রিন'], ['Aspirin', 'এসপিরিন', 'অ্যাসপিরিন'],
  ['Calbo-D', 'ক্যালবো ডি', 'ক্যালবোডি'], ['Calbo', 'ক্যালবো'], ['Neuro-B', 'নিউরো বি', 'নিউরোবি'], ['Vitamin D', 'ভিটামিন ডি ক্যাপসুল', 'ক্যাপসুল ভিটামিন ডি'], ['Zinc', 'জিংক ট্যাবলেট', 'ট্যাবলেট জিংক', 'জিংক সিরাপ'], ['Thyrox', 'থাইরক্স'], ['Rivotril', 'রিভোট্রিল'], ['Salbutamol', 'সালবিউটামল'], ['Prednisolone', 'প্রেডনিসোলন'],
];

/**
 * Conditions worth considering for complaints heard together, for the doctor to accept or ignore. "all" must be present
 * with at least "some" of "any". Never entered as a diagnosis by itself.
 */
export const CONSIDER: readonly { name: string; all: string[]; any?: string[]; some?: number; not?: string[]; minAge?: number }[] = [
  { name: 'Acute coronary syndrome (rule out)', all: ['Chest pain'], any: ['Shortness of breath', 'Sweating', 'Palpitation'], some: 1 },
  { name: 'Pneumonia', all: ['Fever', 'Cough', 'Shortness of breath'] },
  { name: 'Dengue fever', all: ['Fever'], any: ['Body ache', 'Headache', 'Eye pain', 'Skin rash', 'Vomiting', 'Bleeding', 'Joint pain'], some: 2 },
  { name: 'Viral fever', all: ['Fever'], any: ['Body ache', 'Runny nose', 'Cough', 'Headache', 'Sore throat', 'Chills', 'Weakness'], some: 1 },
  { name: 'Upper respiratory tract infection', all: [], any: ['Cough', 'Runny nose', 'Sore throat'], some: 2 },
  { name: 'Asthma or COPD', all: ['Shortness of breath'], any: ['Cough'], some: 1, not: ['Fever'] },
  { name: 'Acute gastroenteritis', all: ['Loose motion'], any: ['Vomiting', 'Nausea', 'Abdominal pain', 'Fever'], some: 1 },
  { name: 'GERD or peptic ulcer disease', all: ['Heartburn'] },
  { name: 'Urinary tract infection', all: ['Burning urination'] },
  { name: 'Diabetes mellitus (check sugar)', all: ['Frequent urination'], any: ['Weight loss', 'Weakness', 'Blurred vision'], some: 1 },
  { name: 'Migraine or tension headache', all: ['Headache'], any: ['Nausea', 'Vomiting', 'Dizziness', 'Poor sleep'], some: 1, not: ['Fever'] },
  { name: 'Anaemia', all: ['Weakness', 'Dizziness'] },
  { name: 'Osteoarthritis of the knee', all: ['Knee pain'], minAge: 40 },
  { name: 'Mechanical low back pain', all: ['Back pain'] },
  { name: 'Cervical spondylosis', all: ['Neck pain'], any: ['Numbness', 'Hand pain', 'Shoulder pain', 'Dizziness'], some: 1 },
  { name: 'Conjunctivitis', all: ['Red eye'], any: ['Watering of eye', 'Itching', 'Eye pain'], some: 1 },
  { name: 'Scabies or allergic dermatitis', all: ['Itching'] },
];
