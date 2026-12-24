// This hook loads the selected date and month-to-date readings from the API.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createReading as createReadingRequest, deleteReading as deleteReadingRequest, getReadings, updateReading as updateReadingRequest } from '../services/api.js';

export default function useReadings(selectedDate) {
  const [readings, setReadings] = useState([]);
  const [monthToDateReadings, setMonthToDateReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestController = useRef(null);

  const refreshReadings = useCallback(async (date = selectedDate) => {
    requestController.current?.abort();
    const controller = new AbortController();
    requestController.current = controller;
    const monthStart = `${date.slice(0, 7)}-01`;
    setLoading(true);
    setError('');

    try {
      const [dailyReadings, currentMonthReadings] = await Promise.all([
        getReadings({ date, signal: controller.signal }),
        getReadings({ from: monthStart, to: date, signal: controller.signal }),
      ]);
      if (requestController.current === controller) {
        setReadings(dailyReadings);
        setMonthToDateReadings(currentMonthReadings);
      }
      return dailyReadings;
    } catch (requestError) {
      if (requestError.name !== 'AbortError' && requestController.current === controller) setError(requestError.message);
      throw requestError;
    } finally {
      if (requestController.current === controller) setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    setReadings([]);
    setMonthToDateReadings([]);
    refreshReadings(selectedDate).catch(() => {});
    return () => requestController.current?.abort();
  }, [refreshReadings, selectedDate]);

  async function addReading(reading) {
    const savedReading = await createReadingRequest(reading);
    await refreshReadings(reading.date);
    return savedReading;
  }

  async function updateReading(reading) {
    const savedReading = await updateReadingRequest(reading);
    await refreshReadings(reading.date);
    return savedReading;
  }

  async function removeReading(readingId) {
    await deleteReadingRequest(readingId);
    await refreshReadings();
  }

  return { readings, monthToDateReadings, loading, error, refreshReadings, addReading, updateReading, deleteReading: removeReading };
}
