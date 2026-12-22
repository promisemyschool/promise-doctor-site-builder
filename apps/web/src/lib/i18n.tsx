'use client';

import { createContext, useContext, useEffect, useState } from 'react';

export type Lang = 'en' | 'bn';
const KEY = 'ds_lang';

/** English is the key; anything not listed here stays in English. */
const BN: Record<string, string> = {
  Overview: 'সারসংক্ষেপ',
  Profile: 'প্রোফাইল',
  Website: 'ওয়েবসাইট',
  Chambers: 'চেম্বার',
  Services: 'সেবা',
  Appointments: 'অ্যাপয়েন্টমেন্ট',
  Patients: 'রোগী',
  Blog: 'ব্লগ',
  Analytics: 'পরিসংখ্যান',
  Billing: 'বিল',
  Settings: 'সেটিংস',
  Support: 'সহায়তা',
  'Sign out': 'সাইন আউট',
  'Doctor Portal': 'ডক্টর পোর্টাল',
  'View my site': 'আমার সাইট দেখুন',
  Welcome: 'স্বাগতম',
  "Today's appointments": 'আজকের অ্যাপয়েন্টমেন্ট',
  'Booked for today': 'আজকের জন্য বুক করা',
  'Pending requests': 'অপেক্ষমাণ অনুরোধ',
  'You are all caught up': 'কোনো অনুরোধ বাকি নেই',
  'Waiting for you to accept or reject': 'আপনার অনুমোদনের অপেক্ষায়',
  'Visitors, last 7 days': 'গত ৭ দিনের দর্শক',
  'Fees booked today': 'আজকের বুক করা ফি',
  'Onboarding checklist': 'শুরুর তালিকা',
  'Quick actions': 'দ্রুত কাজ',
  Requests: 'অনুরোধ',
  Upcoming: 'আসন্ন',
  Past: 'অতীত',
  All: 'সব',
  Week: 'সপ্তাহ',
  'Add appointment': 'অ্যাপয়েন্টমেন্ট যোগ করুন',
  'Export CSV': 'CSV ডাউনলোড',
  Print: 'প্রিন্ট',
  Accept: 'গ্রহণ',
  Reject: 'বাতিল',
  Reschedule: 'সময় বদলান',
  'Send reminder': 'রিমাইন্ডার পাঠান',
  Language: 'ভাষা',
  Email: 'ইমেইল',
  'Welcome back': 'আবার স্বাগতম',
  'Sign in to manage your website and appointments.': 'ওয়েবসাইট ও অ্যাপয়েন্টমেন্ট পরিচালনা করতে সাইন ইন করুন।',
  'Back to homepage': 'হোমপেজে ফিরুন',
  'Sign-in method': 'সাইন ইন পদ্ধতি',
  'One-time code': 'ওয়ান-টাইম কোড',
  Password: 'পাসওয়ার্ড',
  'Mobile number': 'মোবাইল নম্বর',
  'Email address': 'ইমেইল ঠিকানা',
  'Forgot password?': 'পাসওয়ার্ড ভুলে গেছেন?',
  'Remember me on this device': 'এই ডিভাইসে মনে রাখুন',
  'Send code by SMS': 'SMS-এ কোড পাঠান',
  'Send code by email': 'ইমেইলে কোড পাঠান',
  'Sign in': 'সাইন ইন',
  'New to Doctor Pages?': 'Doctor Pages-এ নতুন?',
  'Create an account': 'অ্যাকাউন্ট খুলুন',
  'Change password': 'পাসওয়ার্ড বদলান',
  'Two-step sign-in': 'দুই ধাপে সাইন ইন',
  'Change mobile number': 'মোবাইল নম্বর বদলান',
  'Staff accounts': 'সহকারীর অ্যাকাউন্ট',
  'Sign out everywhere': 'সব ডিভাইস থেকে সাইন আউট',
  'Download your data': 'আপনার তথ্য ডাউনলোড করুন',
};

const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({
  lang: 'en',
  setLang: () => undefined,
});

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');
  useEffect(() => {
    if (window.localStorage?.getItem(KEY) === 'bn') setLangState('bn');
  }, []);
  const setLang = (next: Lang) => {
    window.localStorage?.setItem(KEY, next);
    setLangState(next);
  };
  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

export function useT() {
  const { lang } = useLang();
  return (text: string) => (lang === 'bn' ? (BN[text] ?? text) : text);
}
