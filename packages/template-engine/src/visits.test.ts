import assert from 'node:assert/strict';
import test from 'node:test';
import { clockLabel, upcomingVisits } from './visits';

const chamber = {
  name: 'Radium',
  hours: [6, 0, 2, 4].map((day) => ({ day, open: '17:00', close: '21:00' })),
};
const at = (iso: string) => Date.parse(`${iso}+06:00`);

test('finds the next opening and moves on once today has closed', () => {
  // 24 December 2026 is a Thursday.
  assert.equal(upcomingVisits([chamber], at('2026-12-24T10:00'))[0].inDays, 0);
  assert.equal(upcomingVisits([chamber], at('2026-12-24T18:00'))[0].now, true);
  assert.equal(upcomingVisits([chamber], at('2026-12-24T21:00'))[0].date, '2026-12-26');
  // Just after midnight in Dhaka it is still the previous day in UTC.
  assert.equal(upcomingVisits([chamber], at('2026-12-26T00:30'))[0].inDays, 0);
});

test('skips dates marked closed, and has nothing to say without hours', () => {
  const closed = { ...chamber, closedDates: ['2026-12-26'] };
  assert.deepEqual(upcomingVisits([closed], at('2026-12-25T10:00'), 2).map((v) => v.date), ['2026-12-27', '2026-12-29']);
  assert.deepEqual(upcomingVisits([{ name: 'x' }], at('2026-12-25T10:00')), []);
});

test('writes times the local way', () => {
  assert.equal(clockLabel('17:00', 'en'), '5 PM');
  assert.equal(clockLabel('17:00', 'bn'), 'বিকেল ৫টা');
  assert.equal(clockLabel('00:30', 'en'), '12:30 AM');
});
