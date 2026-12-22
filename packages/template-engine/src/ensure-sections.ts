import type { SectionConfig } from './types';
import { getTemplate, templates } from './templates/registry';

export function ensureTemplateSections(
  sections: SectionConfig[],
  templateSlugOrId?: string | null,
): SectionConfig[] {
  const template =
    (templateSlugOrId ? getTemplate(templateSlugOrId) : undefined) || templates[0];
  const defaults = template?.defaultSections || [];
  const next = sections.map((section) => {
    const fallback = defaults.find((item) => item.type === section.type);
    if (section.type === 'qualifications') {
      const data = { ...section.data };
      if (!data.title || data.title === 'Qualifications') {
        data.title = 'Educational Background & Achievements';
      }
      if (!Array.isArray(data.achievements) || data.achievements.length === 0) {
        data.achievements = Array.isArray(fallback?.data.achievements)
          ? fallback.data.achievements
          : [];
      }
      return { ...section, data };
    }
    if (section.type === 'hero') {
      const data = { ...section.data };
      if (data.imageMode !== 'carousel') data.imageMode = data.imageMode || 'single';
      if (!Array.isArray(data.images)) {
        data.images = data.imageUrl
          ? [{ url: data.imageUrl, alt: data.imageAlt || '' }]
          : [];
      }
      return { ...section, data };
    }
    return section;
  });

  const present = new Set(next.map((section) => section.type));
  let order = next.reduce((max, section) => Math.max(max, section.order), -1);
  for (const fallback of defaults) {
    if (present.has(fallback.type)) continue;
    order += 1;
    next.push({
      ...fallback,
      id: `pending-${fallback.type}`,
      order,
      data: { ...fallback.data },
    });
  }
  return next;
}
