const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const customRangeValidationMessages = {
  date: 'Please choose both a start and an end date.',
  order: 'Start date must be on or before the end date.',
  future: 'End date cannot be in the future.',
  length: 'Please choose a range of 366 days or less.',
};

export function isValidDateString(dateString) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return false;
  const [year, month, day] = dateString.split('-').map(Number);
  if (year < 1 || month < 1 || month > 12) return false;
  const daysInMonth = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return day >= 1 && day <= daysInMonth;
}

function getDateOrdinal(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  const completedYears = year - 1;
  const daysBeforeYear = completedYears * 365 + Math.floor(completedYears / 4) - Math.floor(completedYears / 100) + Math.floor(completedYears / 400);
  const daysBeforeMonth = [0, 31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30];
  const completedMonths = daysBeforeMonth.slice(0, month).reduce((totalDays, days) => totalDays + days, 0);
  return daysBeforeYear + completedMonths + day;
}

export function getRangeLengthInDays(fromDate, toDate) {
  return getDateOrdinal(toDate) - getDateOrdinal(fromDate) + 1;
}

export function validateReportRange(fromDate, toDate, todayDate) {
  const errors = {};
  if (!isValidDateString(fromDate) || !isValidDateString(toDate)) {
    if (!isValidDateString(fromDate)) errors.from = customRangeValidationMessages.date;
    if (!isValidDateString(toDate)) errors.to = customRangeValidationMessages.date;
    return errors;
  }
  if (fromDate > toDate) return { from: customRangeValidationMessages.order };
  if (toDate > todayDate) return { to: customRangeValidationMessages.future };
  if (getRangeLengthInDays(fromDate, toDate) > 366) return { from: customRangeValidationMessages.length };
  return errors;
}

function formatReportDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return `${day} ${monthNames[month - 1]} ${year}`;
}

export function formatReportDateRange(fromDate, toDate) {
  const fromParts = fromDate.split('-');
  const toParts = toDate.split('-');
  const [fromYear, fromMonth, fromDay] = fromParts.map(Number);
  const [toYear, toMonth, toDay] = toParts.map(Number);
  const fromLabel = `${fromDay} ${monthNames[fromMonth - 1]}`;
  const toLabel = `${toDay} ${monthNames[toMonth - 1]}`;
  return fromYear === toYear
    ? `${fromLabel} – ${toLabel} ${toYear}`
    : `${formatReportDate(fromDate)} – ${formatReportDate(toDate)}`;
}

export function sortReportReadings(readings, readingSlots) {
  return [...readings].sort((first, second) => first.date.localeCompare(second.date)
    || readingSlots.indexOf(first.slot) - readingSlots.indexOf(second.slot));
}

export function isValidRangeReport(report, readingSlots) {
  if (!report || !Number.isInteger(report.count) || report.count < 0 || !Array.isArray(report.readings) || report.readings.length !== report.count) return false;
  if (report.count === 0) return report.highest === null && report.lowest === null && report.average === null;
  if (![report.highest, report.lowest, report.average].every((value) => typeof value === 'number' && Number.isFinite(value))) return false;
  return report.readings.every((reading) => reading
    && reading.id !== undefined
    && isValidDateString(reading.date)
    && readingSlots.includes(reading.slot)
    && typeof reading.value === 'number'
    && Number.isFinite(reading.value));
}

export function normalizeRangeReport(responseData) {
  if (!responseData || typeof responseData !== 'object' || !Array.isArray(responseData.readings)) return null;
  return {
    ...responseData,
    highest: responseData.highest === null ? null : Number(responseData.highest),
    lowest: responseData.lowest === null ? null : Number(responseData.lowest),
    average: responseData.average === null ? null : Number(responseData.average),
    count: Number(responseData.count),
    readings: responseData.readings.map((reading) => ({ ...reading, value: Number(reading.value) })),
  };
}

function isLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}
