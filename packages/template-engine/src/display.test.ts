import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatPostDate, isProfileUrl } from './display';

test('platform home pages are not profiles', () => {
  assert.equal(isProfileUrl('https://www.facebook.com/'), false);
  assert.equal(isProfileUrl('https://www.youtube.com'), false);
  assert.equal(isProfileUrl('https://www.facebook.com/dr.rahim'), true);
  assert.equal(isProfileUrl('https://facebook.com/profile.php?id=1'), true);
});

test('post dates are readable', () => {
  assert.equal(formatPostDate('2026-12-20T18:17:54.662Z', 'en'), '21 Dec 2026');
});
