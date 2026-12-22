import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ctaHref } from './href';
import { findSectionPost, pathSlug } from './section-post';

test('booking anchor works from any page', () => {
  assert.equal(ctaHref('#appointment', 'en', { currentPath: '/' }), '#appointment');
  assert.equal(ctaHref('#appointment', 'en', { currentPath: '/about' }), '#appointment');
  assert.equal(ctaHref('#appointment', 'bn', { currentPath: '/blog/x' }), '/?lang=bn#appointment');
});

test('article lookup', () => {
  assert.equal(pathSlug(`/blog/${encodeURIComponent('টেস্ট')}`), 'টেস্ট');
  const sections = [
    { id: '1', type: 'blog-posts', enabled: true, order: 0, data: { items: [{ slug: 'a', title: 'A', excerpt: 'Body' }] } },
  ] as never;
  assert.equal(findSectionPost(sections, '/blog/a')?.content, 'Body');
  assert.equal(findSectionPost(sections, '/blog/missing'), undefined);
});
