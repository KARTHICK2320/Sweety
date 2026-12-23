const millisecondsPerDay = 24 * 60 * 60 * 1000;

export function isValidDateString(dateString) {
  if (typeof dateString !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return false;
  const [year, month, day] = dateString.split('-').map(Number);
  if (year < 1 || month < 1 || month > 12) return false;
  const daysInMonth = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return day >= 1 && day <= daysInMonth;
}

export function getTodayInTimeZone(timeZone = process.env.APP_TIMEZONE || 'Asia/Kolkata') {
  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const dateValues = Object.fromEntries(dateParts.map(({ type, value }) => [type, value]));
  return `${dateValues.year}-${dateValues.month}-${dateValues.day}`;
}

export function getReportDateRanges(selectedDate) {
  if (!isValidDateString(selectedDate)) throw new TypeError('selectedDate must be a real YYYY-MM-DD date.');
  const [year, month] = selectedDate.split('-').map(Number);
  const previousMonthIndex = year * 12 + month - 2;
  const previousYear = Math.floor(previousMonthIndex / 12);
  const previousMonth = (previousMonthIndex % 12) + 1;
  const previousMonthValue = `${previousYear}-${String(previousMonth).padStart(2, '0')}`;
  const previousMonthDays = [31, isLeapYear(previousYear) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][previousMonth - 1];
  const monthStart = `${selectedDate.slice(0, 7)}-01`;
  return {
    daily: { from: selectedDate, to: selectedDate },
    monthToDate: { from: monthStart, to: selectedDate },
    previousMonth: { from: `${previousMonthValue}-01`, to: `${previousMonthValue}-${String(previousMonthDays).padStart(2, '0')}` },
  };
}

export function getInclusiveDays(fromDate, toDate) {
  if (!isValidDateString(fromDate) || !isValidDateString(toDate)) return NaN;
  const fromTime = toUtcTime(fromDate);
  const toTime = toUtcTime(toDate);
  return Math.floor((toTime - fromTime) / millisecondsPerDay) + 1;
}

export function addDays(dateString, dayOffset) {
  if (!isValidDateString(dateString)) throw new TypeError('dateString must be a real YYYY-MM-DD date.');
  const [year, month, day] = dateString.split('-').map(Number);
  const shiftedDate = new Date(toUtcTime(dateString) + dayOffset * millisecondsPerDay);
  return `${String(shiftedDate.getUTCFullYear()).padStart(4, '0')}-${String(shiftedDate.getUTCMonth() + 1).padStart(2, '0')}-${String(shiftedDate.getUTCDate()).padStart(2, '0')}`;
}

function toUtcTime(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getTime();
}

function isLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}
