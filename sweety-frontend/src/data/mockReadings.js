// This file contains mock readings, validation rules, and report calculations.
export const readingSlots = ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner'];

export function getTodayDateInIndia() {
  const indiaDateParts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const indiaDate = Object.fromEntries(indiaDateParts.map(({ type, value }) => [type, value]));
  return `${indiaDate.year}-${indiaDate.month}-${indiaDate.day}`;
}

function getDateInIndiaDaysAgo(daysAgo) {
  const date = new Date(`${getTodayDateInIndia()}T12:00:00+05:30`);
  date.setUTCDate(date.getUTCDate() - daysAgo);
  return date.toISOString().slice(0, 10);
}

export const initialReadings = [
  { id: 'r1', date: getDateInIndiaDaysAgo(0), slot: 'Morning (fasting)', value: 112 },
  { id: 'r2', date: getDateInIndiaDaysAgo(0), slot: 'After breakfast', value: 148 },
  { id: 'r3', date: getDateInIndiaDaysAgo(0), slot: 'After lunch', value: 136 },
  { id: 'r4', date: getDateInIndiaDaysAgo(0), slot: 'After dinner', value: 129 },
  { id: 'r5', date: getDateInIndiaDaysAgo(1), slot: 'Morning (fasting)', value: 106 },
  { id: 'r6', date: getDateInIndiaDaysAgo(1), slot: 'After breakfast', value: 142 },
  { id: 'r7', date: getDateInIndiaDaysAgo(2), slot: 'Morning (fasting)', value: 119 },
  { id: 'r8', date: getDateInIndiaDaysAgo(2), slot: 'After lunch', value: 153 },
  { id: 'r9', date: getDateInIndiaDaysAgo(3), slot: 'Morning (fasting)', value: 109 },
  { id: 'r10', date: getDateInIndiaDaysAgo(3), slot: 'After dinner', value: 131 },
  { id: 'r11', date: getDateInIndiaDaysAgo(40), slot: 'Morning (fasting)', value: 114 },
  { id: 'r12', date: getDateInIndiaDaysAgo(50), slot: 'After lunch', value: 145 },
];

export function validateGlucoseValue(value) {
  if (value === '' || value === null || value === undefined) return 'Please enter a glucose value.';
  const number = Number(value);
  if (!Number.isInteger(number) || number < 40 || number > 600) return 'Value must be between 40 and 600 mg/dl.';
  return '';
}

export function validateReading(reading, readings, editingId = null) {
  const errors = {};
  const valueError = validateGlucoseValue(reading.value);
  if (valueError) errors.value = valueError;
  const todayString = getTodayDateInIndia();
  if (!reading.date) errors.date = 'Please select a date.';
  else if (reading.date > todayString) errors.date = 'Date cannot be in the future.';
  if (!reading.slot) errors.slot = 'Please select a time slot.';
  const sameDay = readings.filter((entry) => entry.date === reading.date && entry.id !== editingId);
  if (!errors.date && sameDay.length >= 4) errors.date = 'You can add only 4 readings per day.';
  if (!errors.date && sameDay.some((entry) => entry.slot === reading.slot)) {
    const article = /^[aeiou]/i.test(reading.slot) ? 'an' : 'a';
    errors.slot = `You already have ${article} ${reading.slot} reading for this date.`;
  }
  return errors;
}

export function calculateReport(readings) {
  const values = readings.map((reading) => Number(reading.value));
  if (!values.length) return { highest: null, lowest: null, average: null, count: 0 };
  return {
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)),
    count: values.length,
  };
}

export function calculateReadingProgress(readingCount) {
  return Math.round((readingCount / 4) * 100);
}
