import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { templates } from '../packages/template-engine/src/templates/registry';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const payload = templates.map((template) => ({
  slug: template.slug,
  name: template.name,
  specialty: template.specialty,
  description: template.description,
  layoutStyle: template.layoutStyle,
  previewImage: template.previewImage,
  theme: {
    ...template.theme,
    layoutStyle: template.layoutStyle,
  },
  defaultSections: template.defaultSections.map((section) => ({
    type: section.type,
    sectionKey: section.id,
    enabled: section.enabled,
    sortOrder: section.order,
    data: section.data,
  })),
  defaultPages: template.defaultPages.map((page, index) => ({
    title: page.title,
    slug: page.slug === '/' ? 'home' : page.slug.replace(/^\//, ''),
    path: page.slug === '/' ? '/' : page.slug,
    isHome: Boolean(page.isHome) || page.slug === '/',
    navOrder: index,
    showInNav: true,
    seoTitle: page.seoTitle ?? null,
    seoDescription: page.seoDescription ?? null,
  })),
}));

const out = join(
  root,
  'apps/api/src/database/seeds/specialty-templates.json',
);
writeFileSync(out, `${JSON.stringify(payload, null, 2)}\n`);
console.log(`Wrote ${payload.length} templates to ${out}`);
