import test from 'node:test';
import assert from 'node:assert/strict';
import { getMonthDateBounds, getMonthRange, getPreviousMonthValue } from '../src/data/reportMonths.js';

test('default Previous Month uses the full month before the selected report date', () => {
  assert.equal(getPreviousMonthValue('2026-10-15'), '2026-09');
  assert.deepEqual(getMonthDateBounds('2026-09'), { rangeStart: '2026-09-01', rangeEnd: '2026-09-30' });
  assert.equal(getMonthRange('2026-09'), '1 Sep – 30 Sep 2026');
});

test('Previous Month date calculations handle leap years and January rollover', () => {
  assert.deepEqual(getMonthDateBounds('2024-02'), { rangeStart: '2024-02-01', rangeEnd: '2024-02-29' });
  assert.equal(getPreviousMonthValue('2027-01-15'), '2026-12');
  assert.equal(getMonthRange('2026-12'), '1 Dec – 31 Dec 2026');
});
