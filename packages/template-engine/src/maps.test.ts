import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chamberMapEmbedSrc, isGoogleMapsKey } from './maps';

const key = `AIza${'x'.repeat(35)}`;

test('only Google-shaped keys are accepted', () => {
  assert.equal(isGoogleMapsKey(key), true);
  assert.equal(isGoogleMapsKey(` ${key} `), true);
  for (const bad of ['', null, undefined, 'NotAKey123!', key.slice(1), `${key}x`]) {
    assert.equal(isGoogleMapsKey(bad), false);
  }
});

test('a value that is not a key never reaches the page', () => {
  assert.ok(chamberMapEmbedSrc('Dhaka', key).includes(key));
  const src = chamberMapEmbedSrc('Dhaka', 'NotAKey123!');
  assert.ok(!src.includes('NotAKey'));
  assert.ok(src.startsWith('https://maps.google.com/maps?q=Dhaka'));
});
