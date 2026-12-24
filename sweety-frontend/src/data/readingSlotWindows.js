import { getTodayDateInIndia, readingSlots } from './readingData.js';

export const readingSlotWindows = [
  { slot: readingSlots[0], label: 'before 10 AM', startsAt: 0, endsAt: 10 },
  { slot: readingSlots[1], label: '10 AM to 2 PM', startsAt: 10, endsAt: 14 },
  { slot: readingSlots[2], label: '2 PM to 8 PM', startsAt: 14, endsAt: 20 },
  { slot: readingSlots[3], label: 'after 8 PM', startsAt: 20, endsAt: 24 },
];

export function getCurrentReadingSlot(dateString, now = new Date()) {
  if (dateString !== getTodayDateInIndia()) return '';
  return readingSlotWindows.find(({ startsAt, endsAt }) => now.getHours() >= startsAt && now.getHours() < endsAt)?.slot || '';
}

export function getSuggestedReadingSlot(dateString, readings, editingId = null, now = new Date()) {
  const availableSlots = readingSlots.filter((slot) => !readings.some((reading) => reading.date === dateString && reading.slot === slot && reading.id !== editingId));
  if (!availableSlots.length) return '';
  if (dateString !== getTodayDateInIndia()) return availableSlots[0];

  const currentSlot = getCurrentReadingSlot(dateString, now);
  const currentIndex = readingSlots.indexOf(currentSlot);
  if (availableSlots.includes(currentSlot)) return currentSlot;

  const laterAvailableSlot = readingSlots.slice(currentIndex + 1).find((slot) => availableSlots.includes(slot));
  if (laterAvailableSlot) return laterAvailableSlot;
  return [...readingSlots.slice(0, currentIndex)].reverse().find((slot) => availableSlots.includes(slot)) || '';
}
