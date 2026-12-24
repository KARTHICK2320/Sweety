export const readingSlots = ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner'];

export function getTodayDateInIndia() {
  const indiaDateParts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const indiaDate = Object.fromEntries(indiaDateParts.map(({ type, value }) => [type, value]));
  return `${indiaDate.year}-${indiaDate.month}-${indiaDate.day}`;
}

export function validateGlucoseValue(value) {
  if (value === undefined || value === null || (typeof value === 'string' && !value.trim())) return 'Please enter a glucose value.';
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
