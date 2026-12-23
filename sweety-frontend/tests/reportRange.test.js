import test from 'node:test';
import assert from 'node:assert/strict';
import { formatReportDateRange, getRangeLengthInDays, isValidRangeReport, normalizeRangeReport, sortReportReadings, validateReportRange } from '../src/data/reportRange.js';
import { readingSlots } from '../src/data/mockReadings.js';

test('validates missing or invalid dates before other range errors', () => {
  assert.deepEqual(validateReportRange('', '', '2026-12-31'), {
    from: 'Please choose both a start and an end date.',
    to: 'Please choose both a start and an end date.',
  });
  assert.deepEqual(validateReportRange('2026-02-30', '2026-01-01', '2026-12-31'), {
    from: 'Please choose both a start and an end date.',
  });
});

test('validates date ordering, future end dates, and the 366-day maximum', () => {
  assert.deepEqual(validateReportRange('2026-11-02', '2026-11-01', '2026-12-31'), {
    from: 'Start date must be on or before the end date.',
  });
  assert.deepEqual(validateReportRange('2026-11-01', '2027-01-01', '2026-12-31'), {
    to: 'End date cannot be in the future.',
  });
  assert.deepEqual(validateReportRange('2026-01-01', '2027-01-02', '2027-12-31'), {
    from: 'Please choose a range of 366 days or less.',
  });
  assert.deepEqual(validateReportRange('2026-01-01', '2027-01-01', '2027-12-31'), {});
});

test('counts both range endpoints and formats month and year boundaries', () => {
  assert.equal(getRangeLengthInDays('2026-10-20', '2026-10-20'), 1);
  assert.equal(getRangeLengthInDays('2026-12-31', '2027-01-01'), 2);
  assert.equal(formatReportDateRange('2026-10-20', '2026-11-20'), '20 Oct – 20 Nov 2026');
  assert.equal(formatReportDateRange('2026-12-20', '2027-01-05'), '20 Dec 2026 – 5 Jan 2027');
});

test('sorts readings by date then assignment time-slot order', () => {
  const sorted = sortReportReadings([
    { id: 'later', date: '2026-10-20', slot: 'After dinner' },
    { id: 'earlier-date', date: '2026-10-19', slot: 'After lunch' },
    { id: 'morning', date: '2026-10-20', slot: 'Morning (fasting)' },
  ], readingSlots);
  assert.deepEqual(sorted.map(({ id }) => id), ['earlier-date', 'morning', 'later']);
});

test('normalizes numeric PostgreSQL JSON values and validates empty response shape', () => {
  const normalizedReport = normalizeRangeReport({
    highest: '145',
    lowest: '105',
    average: '125.0',
    count: '1',
    readings: [{ id: 'r1', date: '2026-10-20', slot: 'Morning (fasting)', value: '105' }],
  });
  assert.deepEqual(normalizedReport, {
    highest: 145,
    lowest: 105,
    average: 125,
    count: 1,
    readings: [{ id: 'r1', date: '2026-10-20', slot: 'Morning (fasting)', value: 105 }],
  });
  assert.equal(isValidRangeReport(normalizedReport, readingSlots), true);
  assert.equal(isValidRangeReport(normalizeRangeReport({ highest: null, lowest: null, average: null, count: 0, readings: [] }), readingSlots), true);
});
