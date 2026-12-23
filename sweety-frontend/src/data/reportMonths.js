const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function getMonthIndex(dateString) {
  const [year, month] = dateString.slice(0, 7).split('-').map(Number);
  return year * 12 + month - 1;
}

function formatMonthIndex(monthIndex) {
  const year = Math.floor(monthIndex / 12);
  const month = monthIndex % 12;
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

export function getMonthDateBounds(monthValue) {
  const [year, month] = monthValue.split('-').map(Number);
  const daysInMonth = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return {
    rangeStart: `${monthValue}-01`,
    rangeEnd: `${monthValue}-${String(daysInMonth).padStart(2, '0')}`,
  };
}

export function getPreviousMonthValue(dateString) {
  return formatMonthIndex(getMonthIndex(dateString) - 1);
}

export function getMonthRange(monthValue) {
  const [year, month] = monthValue.split('-').map(Number);
  const { rangeEnd } = getMonthDateBounds(monthValue);
  const monthLabel = monthNames[month - 1].slice(0, 3);
  return `1 ${monthLabel} – ${Number(rangeEnd.slice(8, 10))} ${monthLabel} ${year}`;
}

function isLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}
