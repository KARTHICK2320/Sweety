import { isValidDateString } from './dateRanges.js';

export const readingSlots = ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner'];

export function validateReadingFields(payload, todayDate) {
  const rawValue = payload?.value;
  if (rawValue === undefined || rawValue === null || (typeof rawValue === 'string' && !rawValue.trim()) || !Number.isFinite(Number(rawValue))) {
    return { error: 'Please enter a glucose value.' };
  }

  const value = Number(rawValue);
  if (!Number.isInteger(value) || value < 40 || value > 600) {
    return { error: 'Value must be between 40 and 600 mg/dl.' };
  }

  const date = payload?.date;
  if (!isValidDateString(date)) return { error: 'Please choose a valid date.' };
  if (date > todayDate) return { error: 'Date cannot be in the future.' };

  const slot = payload?.slot;
  if (!readingSlots.includes(slot)) return { error: 'Please choose a valid time slot.' };

  return { value: { date, slot, slotIndex: readingSlots.indexOf(slot), value } };
}

export function validateReportDate(date, todayDate) {
  if (!isValidDateString(date)) return 'Please select a valid report date.';
  if (date > todayDate) return 'Date cannot be in the future.';
  return '';
}

export function parsePaginationParameters(query) {
  const hasPagination = Object.hasOwn(query, 'page') || Object.hasOwn(query, 'limit');
  if (!hasPagination) return { hasPagination: false };

  const page = parsePositiveWholeNumber(query.page ?? '1');
  const limit = parsePositiveWholeNumber(query.limit ?? '20');
  if (page === null || limit === null || limit > 100) return { error: 'page must be a whole number of 1 or more and limit between 1 and 100.' };
  const offset = (page - 1) * limit;
  if (!Number.isSafeInteger(offset)) return { error: 'page must be a whole number of 1 or more and limit between 1 and 100.' };
  return { hasPagination: true, page, limit, offset };
}

function parsePositiveWholeNumber(value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const parsedValue = Number(value);
  return Number.isSafeInteger(parsedValue) && parsedValue >= 1 ? parsedValue : null;
}
