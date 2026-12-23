/* Orthopedics */
import type { SpecialityPack } from './pack';
import { font } from './pack';

export const ORTHOPEDIC: SpecialityPack = {
  templates: [
    {
      name: 'Orthopedics Spine',
      description: 'The spine from the side, settling into place along the edge of the portrait.',
      theme: {
        primaryColor: '#1f5f5b', secondaryColor: '#12302e', accentColor: '#1f5f5b',
        backgroundColor: '#f1f6f4', surfaceColor: '#ffffff', textColor: '#142422', mutedTextColor: '#50625d',
        fontHeading: font('source-serif'), fontBody: font('source-sans'), borderRadius: '10px',
      },
    },
    {
      name: 'Orthopedics Knee',
      description: 'A bent knee frames the round portrait, its shin swinging slowly through a few degrees.',
      theme: {
        primaryColor: '#2a55a8', secondaryColor: '#14274d', accentColor: '#2a55a8',
        backgroundColor: '#eff3fa', surfaceColor: '#ffffff', textColor: '#131c30', mutedTextColor: '#525d74',
        fontHeading: font('outfit'), fontBody: font('outfit'), borderRadius: '24px',
      },
    },
    {
      name: 'Orthopedics Range',
      description: 'A straight leg raise beside the portrait, read off a quiet scale of degrees.',
      theme: {
        primaryColor: '#4c661f', secondaryColor: '#25330f', accentColor: '#4c661f',
        backgroundColor: '#f4f7ec', surfaceColor: '#ffffff', textColor: '#1d2611', mutedTextColor: '#58634a',
        fontHeading: font('nunito-sans'), fontBody: font('nunito-sans'), borderRadius: '18px',
      },
    },
    {
      name: 'Orthopedics Hip',
      description: 'The portrait is the ball of a hip joint, with the thigh bone turning gently in its socket.',
      theme: {
        primaryColor: '#8c2f56', secondaryColor: '#3a1526', accentColor: '#8c2f56',
        backgroundColor: '#f8f2f5', surfaceColor: '#ffffff', textColor: '#2b1420', mutedTextColor: '#6e5561',
        fontHeading: font('fraunces'), fontBody: font('dm-sans'), borderRadius: '6px',
      },
    },
    {
      name: 'Orthopedics X-ray',
      description: 'Two films on a dark viewer: a hand and wrist in soft tones, and the portrait beside it.',
      theme: {
        primaryColor: '#1f6a80', secondaryColor: '#0f212a', accentColor: '#1f6a80',
        backgroundColor: '#eef3f5', surfaceColor: '#ffffff', textColor: '#10222a', mutedTextColor: '#50636c',
        fontHeading: font('ibm-plex'), fontBody: font('ibm-plex'), borderRadius: '8px',
      },
    },
    {
      name: 'Orthopedics Recovery',
      description: 'Four small figures go from crutches to a run on the ground where the portrait stands.',
      theme: {
        primaryColor: '#b0371c', secondaryColor: '#232a34', accentColor: '#b0371c',
        backgroundColor: '#eff1f4', surfaceColor: '#ffffff', textColor: '#171c24', mutedTextColor: '#565e6a',
        fontHeading: font('dm-sans'), fontBody: font('dm-sans'), borderRadius: '14px',
      },
    },
  ],
  services: [
    { name: 'Knee and joint pain', description: 'Finding out why a joint hurts or swells, and easing it step by step.', duration: '20–30 min', fee: '' },
    { name: 'Fracture and plaster care', description: 'Setting a broken bone, applying the plaster and checking that it heals straight.', duration: '30–45 min', fee: '' },
    { name: 'Back and neck pain', description: 'Examining the spine and nerves, with an X-ray or MRI only when it is needed.', duration: '30 min', fee: '' },
    { name: 'Sports and ligament injuries', description: 'Sprains, torn ligaments and meniscus injuries, with a safe plan to return to play.', duration: '30 min', fee: '' },
    { name: 'Hip and knee replacement advice', description: 'When a replacement helps, what the operation involves and how recovery goes.', duration: '30–45 min', fee: '' },
    { name: 'Physiotherapy and recovery plan', description: 'Exercises to bring back strength and movement after an injury or operation.', duration: '30 min', fee: '' },
  ],
  bn: {
    'Knee and joint pain': 'হাঁটু ও জয়েন্টের ব্যথা',
    'Finding out why a joint hurts or swells, and easing it step by step.': 'জয়েন্ট কেন ব্যথা করে বা ফোলে তা খুঁজে বের করা এবং ধাপে ধাপে কমানো।',
    'Fracture and plaster care': 'হাড় ভাঙা ও প্লাস্টার',
    'Setting a broken bone, applying the plaster and checking that it heals straight.': 'ভাঙা হাড় ঠিক জায়গায় বসানো, প্লাস্টার করা এবং ঠিকভাবে জোড়া লাগছে কি না দেখা।',
    'Back and neck pain': 'কোমর ও ঘাড়ের ব্যথা',
    'Examining the spine and nerves, with an X-ray or MRI only when it is needed.': 'মেরুদণ্ড ও স্নায়ুর পরীক্ষা; এক্স-রে বা এমআরআই শুধু প্রয়োজন হলে।',
    'Sports and ligament injuries': 'খেলার চোট ও লিগামেন্ট ইনজুরি',
    'Sprains, torn ligaments and meniscus injuries, with a safe plan to return to play.': 'মচকানো, লিগামেন্ট বা মেনিসকাস ছেঁড়ার চিকিৎসা এবং নিরাপদে খেলায় ফেরার পরিকল্পনা।',
    'Hip and knee replacement advice': 'হিপ ও হাঁটু প্রতিস্থাপন পরামর্শ',
    'When a replacement helps, what the operation involves and how recovery goes.': 'কখন প্রতিস্থাপন দরকার, অপারেশনে কী হয় এবং সেরে উঠতে কেমন সময় লাগে।',
    'Physiotherapy and recovery plan': 'ফিজিওথেরাপি ও পুনর্বাসন পরিকল্পনা',
    'Exercises to bring back strength and movement after an injury or operation.': 'চোট বা অপারেশনের পর শক্তি ও নড়াচড়া ফিরিয়ে আনার ব্যায়াম।',
    '30 min': '৩০ মিনিট',
    '20–30 min': '২০–৩০ মিনিট',
  },
};
