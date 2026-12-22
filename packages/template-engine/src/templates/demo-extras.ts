import type { SectionConfig, SectionType } from '../types';

type Item = Record<string, unknown>;

/**
 * Extra sample items for the public template demos only, so the sliders have
 * enough to slide. They are not part of `defaultSections`: a new doctor's site
 * and the database seed still start with the short defaults.
 */
const EXTRAS: Partial<Record<SectionType, Item[]>> = {
  specialties: [
    { name: 'Second opinions', description: 'A fresh look at earlier reports before you decide on treatment.' },
    { name: 'Report review', description: 'Test results explained in plain words, with what to do next.' },
    { name: 'Long-term follow-up', description: 'Planned reviews so changes are noticed early.' },
  ],
  testimonials: [
    { quote: 'Every question was answered before we left the room.', author: 'Patient', role: 'First visit' },
    { quote: 'The written plan made it easy to follow the medicines at home.', author: 'Patient', role: 'Follow-up visit' },
  ],
  'patient-guides': [
    {
      title: 'Taking your medicines safely',
      category: 'Medicines',
      excerpt: 'Timing, missed doses, and what to tell the chamber.',
      slug: 'medicines',
      content:
        'Take medicines at the times written on your prescription. If you miss a dose or notice a side effect, call the chamber before changing anything.',
    },
  ],
};

export function withDemoExtras(sections: SectionConfig[]): SectionConfig[] {
  return sections.map((section) => {
    const extra = EXTRAS[section.type as SectionType];
    if (!extra || !Array.isArray(section.data.items)) return section;
    return { ...section, data: { ...section.data, items: [...section.data.items, ...extra] } };
  });
}
