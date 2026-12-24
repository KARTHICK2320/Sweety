import { afterEach, describe, expect, it, vi } from 'vitest';
import { getTodayDateInIndia, readingSlots } from '../src/data/readingData.js';
import { getCurrentReadingSlot, getSuggestedReadingSlot } from '../src/data/readingSlotWindows.js';

describe('reading slot time suggestions', () => {
  afterEach(() => vi.useRealTimers());

  it('suggests the time-matched slot for today and chooses the nearest later empty slot when it is recorded', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 24, 11, 30));
    const today = getTodayDateInIndia();

    expect(getCurrentReadingSlot(today)).toBe(readingSlots[1]);
    expect(getSuggestedReadingSlot(today, [])).toBe(readingSlots[1]);
    expect(getSuggestedReadingSlot(today, [{ id: 'existing', date: today, slot: readingSlots[1], value: 120 }])).toBe(readingSlots[2]);
  });

  it('chooses the nearest earlier empty slot when no later slot is available', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 24, 19, 0));
    const today = getTodayDateInIndia();
    const readings = [readingSlots[2], readingSlots[3]].map((slot, index) => ({ id: `existing-${index}`, date: today, slot, value: 120 }));

    expect(getSuggestedReadingSlot(today, readings)).toBe(readingSlots[1]);
  });

  it('chooses the first empty slot for a past selected date', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 24, 11, 30));
    expect(getSuggestedReadingSlot('2026-12-23', [])).toBe(readingSlots[0]);
  });
});
