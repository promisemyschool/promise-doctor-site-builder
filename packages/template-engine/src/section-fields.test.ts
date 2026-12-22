import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sectionValidators } from './validators';
import { SECTION_FIELDS, sectionFieldKeys, LEGACY_HERO_KEYS } from './section-fields';
import type { SectionType } from './types';

const sectionsDir = join(__dirname, 'sections');
const files = ['ContentSections.tsx', 'ExtraSections.tsx', 'InteractiveSections.tsx', 'HeroSection.tsx'];

/** schema variable name -> section type */
const schemaToType = new Map<string, SectionType>();
for (const [type, schema] of Object.entries(sectionValidators)) {
  const name = Object.entries(require('./validators')).find(([, v]) => v === schema)?.[0];
  if (name) schemaToType.set(name, type as SectionType);
}

function shapeKeys(type: SectionType): Set<string> {
  const schema = sectionValidators[type] as unknown as { _def: { shape?: () => Record<string, unknown> } };
  return new Set(Object.keys(schema._def.shape?.() ?? {}));
}

test('every key a section component reads is editable and in its schema', () => {
  let checked = 0;
  for (const file of files) {
    const source = readFileSync(join(sectionsDir, file), 'utf8');
    // Split into component functions: "export function XSection(" ... next one.
    const parts = source.split(/(?=^export function \w+Section\()/m).slice(1);
    for (const part of parts) {
      const schemaName = part.match(/(\w+Schema)\.parse\(/)?.[1];
      assert.ok(schemaName, `no schema parse found in ${part.slice(0, 60)}`);
      const type = schemaToType.get(schemaName);
      assert.ok(type, `${schemaName} is not a registered section validator`);
      const read = new Set([...part.matchAll(/\bd\.(\w+)/g)].map((m) => m[1]));
      const schemaKeys = shapeKeys(type);
      const { top } = sectionFieldKeys(type);
      for (const key of read) {
        assert.ok(schemaKeys.has(key), `${type}: component reads "${key}" but heroSchema/schema lacks it`);
        assert.ok(top.has(key), `${type}: component reads "${key}" but SECTION_FIELDS has no field for it`);
        checked++;
      }
    }
  }
  assert.ok(checked > 40, 'expected to check many keys');
});

test('every descriptor field exists in the schema (no dead editor fields)', () => {
  for (const type of Object.keys(SECTION_FIELDS) as SectionType[]) {
    const schemaKeys = shapeKeys(type);
    for (const group of SECTION_FIELDS[type]) {
      for (const field of group.fields) {
        assert.ok(schemaKeys.has(field.key), `${type}: editor field "${field.key}" is not in the schema`);
        if (field.kind === 'list') {
          const parsed = sectionValidators[type].parse({ [field.key]: [{}] }) as Record<string, Array<Record<string, unknown>>>;
          const itemKeys = Object.keys(parsed[field.key][0] ?? {});
          for (const item of field.itemFields) {
            assert.ok(itemKeys.includes(item.key), `${type}.${field.key}: item field "${item.key}" is not in the schema`);
          }
        }
      }
    }
  }
});

test('every schema key is editable or explicitly legacy', () => {
  for (const type of Object.keys(SECTION_FIELDS) as SectionType[]) {
    const { top } = sectionFieldKeys(type);
    for (const key of shapeKeys(type)) {
      const legacy = type === 'hero' && (LEGACY_HERO_KEYS as readonly string[]).includes(key);
      assert.ok(top.has(key) || legacy, `${type}: schema key "${key}" has no editor field`);
    }
  }
});

test('list item keys read by components exist in the descriptors', () => {
  for (const type of Object.keys(SECTION_FIELDS) as SectionType[]) {
    const parsed = sectionValidators[type].parse({ items: [{}] }) as { items?: Array<Record<string, unknown>> };
    const itemKeys = Object.keys(parsed.items?.[0] ?? {});
    if (!itemKeys.length) continue;
    const described = sectionFieldKeys(type).items.get('items');
    assert.ok(described, `${type}: schema has items but no list field`);
    for (const key of itemKeys) assert.ok(described.has(key), `${type}.items: "${key}" has no editor field`);
  }
});

test('safeUserHref blocks script URLs and keeps normal links', async () => {
  const { safeUserHref } = await import('./href');
  assert.equal(safeUserHref('javascript:alert(1)'), '');
  assert.equal(safeUserHref('//evil.example'), '');
  assert.equal(safeUserHref('#appointment'), '#appointment');
  assert.equal(safeUserHref('/about'), '/about');
  assert.equal(safeUserHref('https://example.com/x'), 'https://example.com/x');
  assert.equal(safeUserHref('tel:+880171'), 'tel:+880171');
});

test('localized text resolves per language with fallbacks', async () => {
  const { resolveLocalized, setLocalized, pickLocalized } = await import('./localized-text');
  const { heroSchema } = await import('./validators');
  const data = { headline: { en: 'Hello', bn: 'হ্যালো' }, sub: { en: 'Only English' }, items: [{ t: { en: 'A', bn: 'এ' } }] };
  assert.deepEqual(resolveLocalized(data, 'bn'), { headline: 'হ্যালো', sub: 'Only English', items: [{ t: 'এ' }] });
  assert.deepEqual(resolveLocalized(data, 'en'), { headline: 'Hello', sub: 'Only English', items: [{ t: 'A' }] });
  assert.equal(resolveLocalized({ x: { en: 'Hi' } }, 'bn', () => 'ফallback').x, 'ফallback');
  assert.equal(pickLocalized({ en: 'Hi', bn: '  ' }, 'bn'), 'Hi');
  // editor helpers
  assert.equal(setLocalized('Hello', 'en', 'Hey'), 'Hey');
  assert.deepEqual(setLocalized('Hello', 'bn', 'হ্যালো'), { en: 'Hello', bn: 'হ্যালো' });
  assert.equal(setLocalized({ en: 'Hello', bn: 'x' }, 'bn', ''), 'Hello');
  // schemas accept the object and yield English
  assert.equal(heroSchema.parse({ headline: { en: 'Hello', bn: 'হ্যালো' } }).headline, 'Hello');
});

test('localizeSections uses the doctor Bangla text and leaves English sites unchanged', async () => {
  const { localizeSections } = await import('./localize');
  const sections: any[] = [{ id: 'a', type: 'faq', enabled: true, order: 0, data: { title: { en: 'FAQ', bn: 'প্রশ্ন' } } }];
  assert.equal(localizeSections(sections, 'bn')[0].data.title, 'প্রশ্ন');
  assert.equal(localizeSections(sections, 'en')[0].data.title, 'FAQ');
});

test('section style: defaults add no wrapper attributes; options map to attributes', async () => {
  const { sectionBlockAttrs, sanitizeAnchorId, parseSectionStyle } = await import('./section-style');
  assert.deepEqual(sectionBlockAttrs(undefined), { attrs: {}, imageUrl: '', anchorId: '' });
  assert.deepEqual(sectionBlockAttrs({ background: 'bogus', spacing: 'huge' }).attrs, {});
  const r = sectionBlockAttrs({ background: 'primary', align: 'center', spacing: 'roomy', showTitle: false, anchorId: ' #my offers! ' });
  assert.deepEqual(r.attrs, { 'data-bg': 'primary', 'data-align': 'center', 'data-spacing': 'roomy', 'data-hide-title': 'true' });
  assert.equal(r.anchorId, 'my-offers');
  assert.equal(sanitizeAnchorId('"><script>'), 'script');
  // image background needs a safe url, otherwise falls back to default
  assert.deepEqual(sectionBlockAttrs({ background: 'image', backgroundImageUrl: 'javascript:x' }).attrs, {});
  assert.equal(sectionBlockAttrs({ background: 'image', backgroundImageUrl: '/uploads/a.jpg' }).imageUrl, '/uploads/a.jpg');
  assert.equal(parseSectionStyle({ animation: 'nope' }).animation, 'inherit');
});

test('server validation accepts everything the templates and the editor produce', async () => {
  const reg: any = await import('./templates/registry');
  const { validateSectionData, validateTheme } = await import('./validate');
  const { parseSectionData } = await import('./validators');
  const templates: any[] = Object.values(reg).flatMap((v: any) => (Array.isArray(v) ? v : [])).filter((t: any) => t?.defaultSections);
  assert.ok(templates.length > 0, 'expected templates in registry');
  for (const t of templates) {
    const th = validateTheme(JSON.parse(JSON.stringify(t.theme)));
    assert.deepEqual(th.errors, [], `${t.slug} theme`);
    for (const s of t.defaultSections) {
      const raw = JSON.parse(JSON.stringify(s.data ?? {}));
      assert.deepEqual(validateSectionData(s.type, raw).errors, [], `${t.slug}/${s.type} template data`);
      // what the builder sends back: parsed defaults merged under the stored data
      const sent = JSON.parse(JSON.stringify({ ...parseSectionData(s.type, raw), ...raw }));
      assert.deepEqual(validateSectionData(s.type, sent).errors, [], `${t.slug}/${s.type} editor payload`);
    }
  }
});

test('server validation rejects bad shapes and unsafe values', async () => {
  const { validateSectionData, validateTheme } = await import('./validate');
  const bad = (type: string, data: unknown) => validateSectionData(type, data).errors.join('|');
  assert.match(bad('nope', {}), /not a known section type/);
  assert.match(bad('faq', 'x'), /must be an object/);
  assert.match(bad('faq', { items: 'x' }), /items: must be a list/);
  assert.match(bad('faq', { title: 5 }), /title: must be text/);
  assert.match(bad('cta', { buttonHref: 'javascript:alert(1)' }), /not a safe link/);
  assert.match(bad('cta', { backgroundImageUrl: 'javascript:x' }), /usable image/);
  assert.match(bad('videos', { channelUrl: 'ftp://x' }), /http\(s\)/);
  assert.match(bad('gallery', { animation: 'spin' }), /allowed option/);
  assert.match(bad('hero', { display: 'wall' }), /must be one of/);
  assert.match(bad('hero', { slides: Array.from({ length: 7 }, () => ({})) }), /max 6/);
  assert.match(bad('hero', { banner: { overlayOpacity: 99 } }), /0 to 80/);
  assert.match(bad('faq', { style: { background: 'neon' } }), /style\.background/);
  assert.match(bad('faq', { items: Array.from({ length: 101 }, () => ({})) }), /too many/);
  assert.match(bad('faq', { title: 'x'.repeat(2001) }), /too long/);
  assert.equal(validateSectionData('faq', { title: { en: 'FAQ', bn: 'প্রশ্ন' }, style: { background: 'primary' } }).ok, true);
  assert.equal(validateSectionData('about', { name: 'Dr' }).ok, true); // alias of doctor-profile
  const t = (x: unknown) => validateTheme(x).errors.join('|');
  assert.match(t('x'), /must be an object/);
  assert.match(t({ primaryColor: 'red; background:url(x)' }), /colour/);
  assert.match(t({ borderRadius: '1px;color:red' }), /size/);
  assert.match(t({ layoutStyle: 'weird' }), /layoutStyle/);
  assert.match(t({ chrome: { headerCtaHref: 'javascript:x' } }), /safe link/);
  assert.match(t({ revealAnimation: { style: 'spin' } }), /allowed style/);
  assert.equal(validateTheme({ primaryColor: '#0f766e', revealAnimation: { style: 'fade-up', duration: 'slow', stagger: true, once: true } }).ok, true);
});

test('every template ships a hero display and scroll reveal that fit its layout', async () => {
  const { templates, mazharReferenceTemplate, LAYOUT_DEFAULTS } = await import('./templates/registry');
  const { resolveHeroDisplay } = await import('./hero-model');
  const { heroSchema } = await import('./validators');
  assert.equal(templates.length, 78);
  for (const t of [...templates, mazharReferenceTemplate]) {
    const hero = t.defaultSections.find((s) => s.type === 'hero')!;
    assert.ok(hero.data.display, `${t.slug}: hero has an explicit display`);
    assert.equal(hero.data.imageMode, undefined, `${t.slug}: no legacy imageMode`);
    assert.ok(t.theme.revealAnimation, `${t.slug}: theme has revealAnimation`);
    if (t !== mazharReferenceTemplate) {
      const want = LAYOUT_DEFAULTS[t.layoutStyle];
      assert.equal(hero.data.display, want.heroDisplay, `${t.slug} display`);
      assert.deepEqual(t.theme.revealAnimation, want.reveal, `${t.slug} reveal`);
    }
    assert.equal(resolveHeroDisplay(heroSchema.parse(hero.data), t.layoutStyle), hero.data.display);
  }
  // overlay templates open as a full-width banner, bold bands never slide sideways
  assert.equal(LAYOUT_DEFAULTS['overlay-hero'].heroDisplay, 'banner');
  for (const [layout, d] of Object.entries(LAYOUT_DEFAULTS))
    if (layout === 'bold-bands') assert.ok(!d.reveal.style.startsWith('slide'));
});
