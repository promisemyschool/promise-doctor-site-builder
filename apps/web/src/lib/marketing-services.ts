export type MarketingService = {
  slug: string;
  group: 'Setup' | 'Monthly' | 'Optional';
  title: string;
  summary: string;
  intro: string;
  /** Codes in the price list (/service-offerings) that this service is sold as. */
  offeringCodes: string[];
  /** Each step is illustrated by /marketing/services/<slug>-<n>.webp */
  steps: { title: string; body: string; alt: string }[];
  included: string[];
  needed: string[];
};

/** Promise Lab services shown on the home page and at /services/<slug>. */
export const MARKETING_SERVICES: MarketingService[] = [
  {
    slug: 'social-media-setup',
    group: 'Setup',
    title: 'Social media account setup',
    summary: 'Facebook, Instagram and YouTube profiles with branded visuals, bios and contact links.',
    intro:
      'Patients often look a doctor up on social media before they call. We create your profiles, or tidy up the ones you have, so each one looks professional and leads to your chamber.',
    offeringCodes: ['SOCIAL_SETUP'],
    steps: [
      {
        title: 'A profile that looks like you',
        body: 'Your photo, cover image, specialty and qualifications are set up in one consistent style.',
        alt: 'Sample doctor page with a cover image, profile photo and contact buttons',
      },
      {
        title: 'The same identity everywhere',
        body: 'Facebook, Instagram and YouTube share the same name, photo and look, so patients know they have found the right doctor.',
        alt: 'Matching sample profiles for Facebook, Instagram and YouTube',
      },
      {
        title: 'A clear way to reach you',
        body: 'Every profile carries your serial number, chamber location and website link.',
        alt: 'Profile details: bio, serial number, chamber location and website link',
      },
    ],
    included: [
      'Facebook, Instagram and YouTube setup or optimization',
      'Branded profile and cover visuals',
      'Professional bio with your specialty and qualifications',
      'Phone, chamber and website links',
    ],
    needed: ['A good portrait photo', 'Your qualifications and current position', 'Chamber addresses and serial numbers', 'Access to any existing pages'],
  },
  {
    slug: 'google-business-profile',
    group: 'Setup',
    title: 'Google Business Profile',
    summary: 'An eligible listing with your map location, chamber hours and appointment link.',
    intro:
      'A Google Business Profile can show your chamber on Google Search and Maps. We prepare the listing, fill in the details and guide you through Google’s verification.',
    offeringCodes: ['GOOGLE_BUSINESS'],
    steps: [
      {
        title: 'Your chamber on the map',
        body: 'We set the correct address and pin, so patients get directions to the right door.',
        alt: 'Sample map with a pin on a chamber in Dhanmondi',
      },
      {
        title: 'Accurate visiting hours',
        body: 'Your chamber days and times are entered, so patients can check before they travel.',
        alt: 'Sample weekly chamber hours',
      },
      {
        title: 'One tap to act',
        body: 'Call, directions, website and appointment links sit together on the listing.',
        alt: 'Sample listing with call, directions, website and appointment buttons',
      },
    ],
    included: [
      'Eligibility check and listing setup',
      'Map location, category and contact details',
      'Chamber hours and appointment link',
      'Help with Google’s verification steps',
    ],
    needed: ['Your chamber address and hours', 'A phone number patients can call', 'Photos of the chamber', 'Someone available to complete verification'],
  },
  {
    slug: 'website-and-seo',
    group: 'Setup',
    title: 'Practice website and initial SEO',
    summary: 'Search optimization for your priority pages, specialty and booking details.',
    intro:
      'We put your practice website together and prepare its most important pages for search, so Google and your patients can both understand what you treat and where you sit.',
    offeringCodes: ['SEO_INITIAL_5', 'SEO_INITIAL_10', 'WEBSITE_DEVELOPMENT'],
    steps: [
      {
        title: 'A website for your practice',
        body: 'Your profile, services, chambers and appointment details are arranged in a design suited to your specialty.',
        alt: 'Sample cardiology website in a browser window',
      },
      {
        title: 'Bengali and English',
        body: 'Both languages are filled in, and patients switch between them with one tap.',
        alt: 'The same sample website shown in Bengali',
      },
      {
        title: 'Pages prepared for search',
        body: 'Priority pages get clear titles, descriptions and headings that match your specialty and area.',
        alt: 'Page title and description fields beside a sample search result',
      },
    ],
    included: [
      'Website setup with your content',
      'Search optimization for 5 or 10 priority pages',
      'Page titles, descriptions and headings',
      'Chamber, contact and booking details',
    ],
    needed: ['Your profile, services and qualifications', 'Chamber addresses, hours and phone numbers', 'Photos you want to use', 'The conditions or treatments you want to focus on'],
  },
  {
    slug: 'social-media-management',
    group: 'Monthly',
    title: 'Social media management',
    summary: 'A content calendar, post designs and publishing of approved posts and videos.',
    intro:
      'Keep your pages active without spending your evenings on them. We plan the month, design the posts and publish them once you approve.',
    offeringCodes: ['SOCIAL_MANAGEMENT'],
    steps: [
      {
        title: 'A plan for the month',
        body: 'Health tips, chamber notices and videos are laid out on a content calendar you can review.',
        alt: 'Sample monthly content calendar',
      },
      {
        title: 'Nothing goes out without your approval',
        body: 'We design each post in your branding and send it to you first. You check the medical content.',
        alt: 'Sample health tip post marked as approved',
      },
      {
        title: 'Published on your pages',
        body: 'Approved posts and videos go out on your social pages on the planned day.',
        alt: 'Sample posts published on Facebook, Instagram and YouTube',
      },
    ],
    included: ['Monthly content calendar', 'Post designs in your branding', 'Publishing of approved posts', 'Publishing of approved videos'],
    needed: ['Access to your social pages', 'Topics you want to talk about', 'Timely review and approval', 'Notice of chamber or schedule changes'],
  },
  {
    slug: 'seo-and-site-care',
    group: 'Monthly',
    title: 'Ongoing SEO and site care',
    summary: 'Search tracking, site updates, backups and agreed content changes.',
    intro:
      'A website needs attention after launch. We watch how it appears in search, keep it up to date and make the content changes we agree with you.',
    offeringCodes: ['SEO_ONGOING', 'WEBSITE_MAINTENANCE'],
    steps: [
      {
        title: 'Search tracking',
        body: 'We follow the searches that matter to your practice and which of your pages answer them.',
        alt: 'Sample list of tracked searches and the pages that match them',
      },
      {
        title: 'Changes made for you',
        body: 'New chamber hours, a new service or a new photo: send it to us and we update the site.',
        alt: 'Sample chamber hours being updated on a website',
      },
      {
        title: 'Updates and backups',
        body: 'Your site is kept updated and backed up, so your content is not lost.',
        alt: 'Site care checklist with updates and backups',
      },
    ],
    included: ['Search tracking for your priority topics', 'Site updates', 'Backups', 'Agreed content changes'],
    needed: ['A published website', 'Your priority services and areas', 'New information when something changes', 'One contact person for approvals'],
  },
  {
    slug: 'video-production',
    group: 'Optional',
    title: 'Video production and editing',
    summary: 'A planned shoot, subtitled edits and exports for Reels, Shorts and YouTube.',
    intro:
      'Short videos let patients see and hear you before they visit. We plan the shoot, film you and deliver finished, subtitled videos. Already have footage? We can edit that too.',
    offeringCodes: ['VIDEO_PRODUCTION', 'VIDEO_EDITING'],
    steps: [
      {
        title: 'A planned shoot',
        body: 'Topics and shots are agreed beforehand, so your time in front of the camera is well used.',
        alt: 'Sample shot list for a doctor video',
      },
      {
        title: 'Clean edits with subtitles',
        body: 'We trim, brand and subtitle each video, so it can be followed without sound.',
        alt: 'Sample video edit with subtitles and a timeline',
      },
      {
        title: 'Ready for every platform',
        body: 'You receive vertical versions for Reels and Shorts, and a wide version for YouTube.',
        alt: 'Vertical and wide versions of a sample video',
      },
    ],
    included: ['Topic and shot planning', 'Filming session', 'Editing with subtitles', 'Exports for Reels, Shorts and YouTube'],
    needed: ['The topics you want to cover', 'A quiet room or chamber for filming', 'Written consent from any patient who appears', 'Review of the medical content before release'],
  },
];
