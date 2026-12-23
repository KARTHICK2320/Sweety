import { describe, expect, test } from '@jest/globals';
import { getInclusiveDays, getReportDateRanges, isValidDateString } from '../src/utils/dateRanges.js';

describe('date range utilities', () => {
  test('builds daily, month-to-date, and previous-month ranges for a mid-year date', () => {
    expect(getReportDateRanges('2026-06-18')).toEqual({
      daily: { from: '2026-06-18', to: '2026-06-18' },
      monthToDate: { from: '2026-06-01', to: '2026-06-18' },
      previousMonth: { from: '2026-05-01', to: '2026-05-31' },
    });
  });

  test('handles January rollover and leap-year February', () => {
    expect(getReportDateRanges('2027-01-14').previousMonth).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(getReportDateRanges('2024-03-01').previousMonth).toEqual({ from: '2024-02-01', to: '2024-02-29' });
  });

  test('validates real calendar dates and counts both inclusive endpoints', () => {
    expect(isValidDateString('2026-02-29')).toBe(false);
    expect(isValidDateString('2024-02-29')).toBe(true);
    expect(getInclusiveDays('2026-12-31', '2027-01-01')).toBe(2);
  });
});
