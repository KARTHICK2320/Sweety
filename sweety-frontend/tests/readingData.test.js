import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateReport, getTodayDateInIndia, validateGlucoseValue, validateReading } from '../src/data/readingData.js';

test('validates required, whitespace, whole-number, and range rules for glucose values', () => {
  assert.equal(validateGlucoseValue(''), 'Please enter a glucose value.');
  assert.equal(validateGlucoseValue('   '), 'Please enter a glucose value.');
  assert.equal(validateGlucoseValue(null), 'Please enter a glucose value.');
  assert.equal(validateGlucoseValue(undefined), 'Please enter a glucose value.');
  assert.equal(validateGlucoseValue('abc'), 'Value must be between 40 and 600 mg/dl.');
  assert.equal(validateGlucoseValue(120.5), 'Value must be between 40 and 600 mg/dl.');
  assert.equal(validateGlucoseValue(39), 'Value must be between 40 and 600 mg/dl.');
  assert.equal(validateGlucoseValue(601), 'Value must be between 40 and 600 mg/dl.');
  assert.equal(validateGlucoseValue(40), '');
  assert.equal(validateGlucoseValue(600), '');
});

test('rejects future dates', () => {
  const futureDate = new Date(`${getTodayDateInIndia()}T12:00:00+05:30`);
  futureDate.setUTCDate(futureDate.getUTCDate() + 1);
  const futureDateString = futureDate.toISOString().slice(0, 10);
  const errors = validateReading({ date: futureDateString, slot: 'Morning (fasting)', value: 100 }, []);
  assert.equal(errors.date, 'Date cannot be in the future.');
});

test('rejects a duplicate time slot for the same date', () => {
  const date = getTodayDateInIndia();
  const readings = [{ id: 'one', date, slot: 'After lunch', value: 120 }];
  const errors = validateReading({ date, slot: 'After lunch', value: 125 }, readings);
  assert.equal(errors.slot, 'You already have an After lunch reading for this date.');
});

test('rejects a fifth reading for the same date', () => {
  const date = getTodayDateInIndia();
  const readings = ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner'].map((slot, index) => ({ id: String(index), date, slot, value: 100 }));
  const errors = validateReading({ date, slot: 'Morning (fasting)', value: 120 }, readings);
  assert.equal(errors.date, 'You can add only 4 readings per day.');
});

test('editing a reading does not count itself as a duplicate or fifth reading', () => {
  const date = getTodayDateInIndia();
  const reading = { id: 'one', date, slot: 'Morning (fasting)', value: 100 };
  assert.deepEqual(validateReading({ ...reading, value: 105 }, [reading], reading.id), {});
});

test('calculates report statistics and handles empty reports', () => {
  assert.deepEqual(calculateReport([{ value: 101 }, { value: 120 }, { value: 140 }]), { highest: 140, lowest: 101, average: 120.3, count: 3 });
  assert.deepEqual(calculateReport([]), { highest: null, lowest: null, average: null, count: 0 });
});
