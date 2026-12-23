// This hook loads and updates the demo readings in browser storage.
import { useState } from 'react';
import { initialReadings } from '../data/mockReadings.js';

function loadReadings(storageKey, isDemoAccount) {
  try {
    const savedReadings = localStorage.getItem(storageKey);
    return savedReadings ? JSON.parse(savedReadings) : isDemoAccount ? initialReadings : [];
  } catch {
    return isDemoAccount ? initialReadings : [];
  }
}

export default function useReadings() {
  const signedInUser = JSON.parse(localStorage.getItem('sweety-demo-user') || '{"email":"demo@sweety.app"}');
  const storageKey = `sweety-mock-readings:${signedInUser.email.toLowerCase()}`;
  const isDemoAccount = signedInUser.email.toLowerCase() === 'demo@sweety.app';
  const [readings, setReadings] = useState(() => loadReadings(storageKey, isDemoAccount));

  function saveReadings(nextReadings) {
    setReadings(nextReadings);
    localStorage.setItem(storageKey, JSON.stringify(nextReadings));
  }

  function addReading(reading) {
    saveReadings([...readings, { ...reading, id: crypto.randomUUID() }]);
  }

  function updateReading(updatedReading) {
    saveReadings(readings.map((reading) => reading.id === updatedReading.id ? updatedReading : reading));
  }

  function deleteReading(readingId) {
    saveReadings(readings.filter((reading) => reading.id !== readingId));
  }

  return { readings, addReading, updateReading, deleteReading };
}
