import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ensureTemplateSections } from './ensure-sections';

const hero = { id: 'h', type: 'hero', enabled: true, order: 0, data: { headline: 'A' } } as const;

test('fills in section types the site never stored', () => {
  const types = ensureTemplateSections([hero], 'medicine-01').map((s) => s.type);
  assert.ok(types.includes('testimonials'));
});

test('does not bring back sections the doctor switched off', () => {
  const types = ensureTemplateSections([hero], 'medicine-01', ['testimonials', 'blog']).map((s) => s.type);
  assert.ok(!types.includes('testimonials'));
  assert.ok(!types.includes('blog-posts'));
  assert.ok(types.includes('faq'));
});
