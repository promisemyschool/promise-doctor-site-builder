import type { SectionType } from './types';

type Base = { key: string; label?: string; help?: string };

export type FieldDef =
  | (Base & {
      kind: 'text' | 'textarea' | 'url' | 'image' | 'color' | 'number';
    })
  /** Link target: a page, a #section anchor or an external URL. */
  | (Base & { kind: 'href' })
  | (Base & { kind: 'boolean' })
  | (Base & { kind: 'select'; options: Array<[value: string, label: string]> })
  | (Base & { kind: 'list'; itemFields: FieldDef[]; addLabel?: string; max?: number })
  | (Base & { kind: 'stringList'; addLabel?: string })
  /** Rendered by a dedicated editor component (e.g. the hero layout picker). */
  | (Base & { kind: 'custom'; editor: 'hero' });

export type FieldGroup = {
  group: 'Content' | 'Media' | 'Buttons' | 'Labels' | 'Style' | 'Animation';
  fields: FieldDef[];
};

const t = (key: string, label?: string, help?: string): FieldDef => ({ key, kind: 'text', label, help });
const ta = (key: string, label?: string, help?: string): FieldDef => ({ key, kind: 'textarea', label, help });
const img = (key: string, label = 'Image', help?: string): FieldDef => ({ key, kind: 'image', label, help });
const url = (key: string, label?: string, help?: string): FieldDef => ({ key, kind: 'url', label, help });
const href = (key: string, label?: string, help?: string): FieldDef => ({ key, kind: 'href', label, help });
const bool = (key: string, label?: string, help?: string): FieldDef => ({ key, kind: 'boolean', label, help });
const list = (key: string, label: string, itemFields: FieldDef[], addLabel = 'Add item', max?: number): FieldDef => ({
  key,
  kind: 'list',
  label,
  itemFields,
  addLabel,
  max,
});

export const ANIMATION_OPTIONS: Array<[string, string]> = [
  ['inherit', 'Same as site'],
  ['none', 'None'],
  ['fade', 'Fade in'],
  ['fade-up', 'Fade up'],
  ['fade-down', 'Fade down'],
  ['slide-left', 'Slide from right'],
  ['slide-right', 'Slide from left'],
  ['zoom', 'Zoom in'],
  ['blur', 'Blur in'],
];

/** Keys older data may still carry; kept readable but never shown as plain fields. */
export const LEGACY_HERO_KEYS = ['imageMode', 'images'] as const;

export const SECTION_FIELDS: Record<SectionType, FieldGroup[]> = {
  hero: [
    {
      group: 'Content',
      fields: [
        t('eyebrow', 'Small label above the headline'),
        t('headline'),
        ta('subheadline'),
        t('designation', 'Designation', 'Shown under the qualifications. Empty uses the small label.'),
        t('qualifications', 'Qualifications', 'e.g. MBBS, FCPS (Medicine)'),
        t('institution', 'Institution'),
        t('phone', 'Phone for the Call button'),
        t('chamberName', 'Chamber card title'),
        t('chamberHours', 'Chamber card hours'),
      ],
    },
    {
      group: 'Media',
      fields: [
        { key: 'display', kind: 'custom', editor: 'hero', label: 'Hero layout' },
        { key: 'banner', kind: 'custom', editor: 'hero' },
        { key: 'carousel', kind: 'custom', editor: 'hero' },
        { key: 'slides', kind: 'custom', editor: 'hero' },
        img('imageUrl', 'Portrait image', 'Empty uses the template image.'),
        t('imageAlt', 'Image description (alt)'),
      ],
    },
    {
      group: 'Buttons',
      fields: [
        t('primaryCtaLabel', 'Main button label'),
        href('primaryCtaHref', 'Main button link'),
        t('secondaryCtaLabel', 'Second button label'),
        href('secondaryCtaHref', 'Second button link'),
        bool('showCallButton', 'Show call button (when a phone is set)'),
        t('callLabel', 'Call button label'),
        bool('showClinicsButton', 'Show clinics button'),
        t('clinicsLabel', 'Clinics button label'),
      ],
    },
  ],
  'doctor-profile': [
    {
      group: 'Content',
      fields: [
        t('name'),
        t('title'),
        ta('bio'),
        { key: 'yearsExperience', kind: 'number', label: 'Years of experience' },
        { key: 'languages', kind: 'stringList', label: 'Languages', addLabel: 'Add language' },
        { key: 'highlights', kind: 'stringList', label: 'Highlights', addLabel: 'Add highlight' },
      ],
    },
    { group: 'Media', fields: [img('photoUrl', 'Photo')] },
    {
      group: 'Labels',
      fields: [
        t('aboutLabel', '"About the doctor" heading label'),
        t('languagesLabel', '"Languages" label'),
      ],
    },
  ],
  qualifications: [
    {
      group: 'Content',
      fields: [
        t('title'),
        list('items', 'Degrees', [t('degree'), t('institution'), t('year')], 'Add degree'),
        { key: 'achievements', kind: 'stringList', label: 'Achievements', addLabel: 'Add achievement' },
      ],
    },
  ],
  experience: [
    {
      group: 'Content',
      fields: [
        t('title'),
        list('items', 'Roles', [t('role'), t('organization'), t('period'), ta('description')], 'Add role'),
      ],
    },
  ],
  specialties: [
    { group: 'Content', fields: [t('title'), list('items', 'Specialties', [t('name'), ta('description')], 'Add specialty')] },
  ],
  services: [
    {
      group: 'Content',
      fields: [
        t('title'),
        list('items', 'Services', [t('name'), ta('description'), t('duration'), t('fee')], 'Add service'),
      ],
    },
  ],
  'hospital-affiliations': [
    {
      group: 'Content',
      fields: [t('title'), list('items', 'Hospitals', [t('name'), t('role'), t('location')], 'Add hospital')],
    },
  ],
  chambers: [
    {
      group: 'Content',
      fields: [
        t('title'),
        list(
          'items',
          'Chambers',
          [t('name'), t('address'), t('room'), url('mapsUrl', 'Map link'), t('phone'), t('schedule')],
          'Add chamber',
        ),
      ],
    },
    {
      group: 'Labels',
      fields: [
        t('phoneLabel', 'Call button label'),
        t('directionsLabel', 'Directions link label'),
      ],
    },
  ],
  'appointment-booking': [
    {
      group: 'Content',
      fields: [t('title'), ta('description'), t('submitLabel', 'Submit button label'), ta('successMessage')],
    },
    {
      group: 'Labels',
      fields: [
        t('chamberLabel', 'Chamber field label'),
        t('nameLabel', 'Name field label'),
        t('phoneLabel', 'Phone field label'),
        t('dateLabel', 'Date field label'),
        t('timeLabel', 'Time field label'),
        t('notesLabel', 'Notes field label'),
        t('consentLabel', 'Consent text'),
        t('privacyLinkText', 'Privacy link text'),
      ],
    },
  ],
  testimonials: [
    {
      group: 'Content',
      fields: [t('title'), list('items', 'Stories', [ta('quote'), t('author'), t('role')], 'Add story')],
    },
  ],
  'blog-posts': [
    {
      group: 'Content',
      fields: [
        t('title'),
        list(
          'items',
          'Posts',
          [t('title'), ta('excerpt'), t('slug'), t('publishedAt', 'Published date'), img('coverUrl', 'Cover image')],
          'Add post',
        ),
      ],
    },
  ],
  faq: [
    { group: 'Content', fields: [t('title'), list('items', 'Questions', [t('question'), ta('answer')], 'Add question')] },
  ],
  gallery: [
    {
      group: 'Content',
      fields: [
        t('title'),
        list('items', 'Photos', [img('url', 'Photo'), t('alt', 'Description (alt)'), t('caption')], 'Add photo'),
      ],
    },
    {
      group: 'Animation',
      fields: [
        {
          key: 'animation',
          kind: 'select',
          label: 'Gallery animation',
          options: [
            ['none', 'None'],
            ['fade', 'Fade in'],
            ['zoom', 'Zoom in'],
            ['slide', 'Slide in'],
            ['kenburns', 'Ken Burns'],
          ],
        },
      ],
    },
  ],
  videos: [
    {
      group: 'Content',
      fields: [
        t('title'),
        ta('description'),
        url('channelUrl', 'Channel link'),
        list(
          'items',
          'Videos',
          [t('title'), url('youtubeUrl', 'YouTube link'), t('category'), t('duration')],
          'Add video',
        ),
      ],
    },
    {
      group: 'Labels',
      fields: [
        t('channelLabel', 'Channel link label'),
      ],
    },
  ],
  'patient-guides': [
    {
      group: 'Content',
      fields: [
        t('title'),
        ta('description'),
        list(
          'items',
          'Guides',
          [t('title'), t('category'), ta('excerpt'), t('slug'), ta('content')],
          'Add guide',
        ),
      ],
    },
    {
      group: 'Labels',
      fields: [
        t('readLabel', '"Read guide" link label'),
      ],
    },
  ],
  'social-platforms': [
    {
      group: 'Content',
      fields: [
        t('title'),
        ta('description'),
        list('items', 'Platforms', [t('platform'), url('url', 'Link'), t('label')], 'Add platform'),
      ],
    },
  ],
  contact: [
    {
      group: 'Content',
      fields: [t('title'), t('phone'), t('email'), ta('address'), ta('hours'), url('mapEmbedUrl', 'Map embed link')],
    },
    {
      group: 'Labels',
      fields: [
        t('submitLabel', 'Send button label'),
        t('successMessage', 'Success message'),
        t('namePlaceholder', 'Name placeholder'),
        t('emailPlaceholder', 'Email placeholder'),
        t('phonePlaceholder', 'Phone placeholder'),
        t('messagePlaceholder', 'Message placeholder'),
        t('consentLabel', 'Consent text'),
        t('privacyLinkText', 'Privacy link text'),
      ],
    },
  ],
  cta: [
    {
      group: 'Content',
      fields: [t('headline'), ta('description')],
    },
    { group: 'Buttons', fields: [t('buttonLabel', 'Button label'), href('buttonHref', 'Button link')] },
    {
      group: 'Style',
      fields: [
        {
          key: 'ctaStyle',
          kind: 'select',
          label: 'Style',
          options: [
            ['band', 'Colour band'],
            ['card', 'Card'],
            ['image', 'Background image'],
          ],
        },
        img('backgroundImageUrl', 'Background image', 'Used by the "Background image" style.'),
      ],
    },
  ],
};

/** Keys of one section type, including list item keys as `items.key`. */
export function sectionFieldKeys(type: SectionType): { top: Set<string>; items: Map<string, Set<string>> } {
  const top = new Set<string>();
  const items = new Map<string, Set<string>>();
  for (const group of SECTION_FIELDS[type]) {
    for (const field of group.fields) {
      top.add(field.key);
      if (field.kind === 'list') items.set(field.key, new Set(field.itemFields.map((f) => f.key)));
    }
  }
  return { top, items };
}

const PLAIN_KEYS = new Set([
  'slug',
  'phone',
  'email',
  'publishedAt',
  'year',
  'platform',
]);

/** Text a doctor may write in both English and Bangla. */
export function isTranslatableField(field: FieldDef): boolean {
  return (field.kind === 'text' || field.kind === 'textarea') && !PLAIN_KEYS.has(field.key);
}

/** Sensible label when a descriptor gives none ("primaryCtaHref" -> "Primary cta href"). */
export function fieldLabel(field: Pick<FieldDef, 'key'> & { label?: string }): string {
  if (field.label) return field.label;
  const words = field.key.replace(/([A-Z])/g, ' $1').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
