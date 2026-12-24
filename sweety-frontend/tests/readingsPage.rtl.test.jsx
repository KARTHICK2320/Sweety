import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Readings from '../src/pages/Readings.jsx';
import { getTodayDateInIndia, readingSlots } from '../src/data/readingData.js';

const api = vi.hoisted(() => ({
  getReadings: vi.fn(),
  createReading: vi.fn(),
  updateReading: vi.fn(),
  deleteReading: vi.fn(),
}));

vi.mock('../src/services/api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getReadings: api.getReadings,
  createReading: api.createReading,
  updateReading: api.updateReading,
  deleteReading: api.deleteReading,
}));

const today = getTodayDateInIndia();
let serverReadings = [];

function renderReadings(readings = serverReadings) {
  serverReadings = readings.map((reading) => ({ ...reading }));
  api.getReadings.mockImplementation(async ({ date, from, to }) => serverReadings.filter((reading) => date ? reading.date === date : reading.date >= from && reading.date <= to));
  api.createReading.mockImplementation(async (reading) => {
    const savedReading = { ...reading, id: 'created-reading' };
    serverReadings.push(savedReading);
    return savedReading;
  });
  api.updateReading.mockImplementation(async (reading) => {
    serverReadings = serverReadings.map((existingReading) => existingReading.id === reading.id ? reading : existingReading);
    return reading;
  });
  api.deleteReading.mockImplementation(async (readingId) => {
    serverReadings = serverReadings.filter((reading) => reading.id !== readingId);
  });
  return render(<MemoryRouter initialEntries={['/']}><Routes><Route path="/" element={<Readings />} /></Routes></MemoryRouter>);
}

beforeEach(() => {
  vi.clearAllMocks();
  serverReadings = [];
});

describe('Readings page slot cards and form', () => {
  it('removes the large Add Reading button and keeps Add Reading actions in empty slot cards', () => {
    renderReadings();

    expect(screen.getAllByRole('button', { name: /^Add reading for /i })).toHaveLength(4);
    expect(screen.queryByRole('button', { name: 'Add Reading' })).not.toBeInTheDocument();
  });

  it('opens Add Reading with the chosen card slot selected and highlighted', async () => {
    const user = userEvent.setup();
    renderReadings();

    await waitFor(() => expect(screen.getByRole('button', { name: 'Add reading for After lunch' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Add reading for After lunch' }));

    expect(screen.getByRole('heading', { name: 'Add Reading: After lunch' })).toBeInTheDocument();
    expect(screen.getByLabelText('Time Slot')).toHaveValue('After lunch');
    expect(screen.getByRole('article', { name: 'After lunch' })).toHaveClass('is-highlighted');
    expect(screen.getByLabelText('Glucose value (mg/dl)')).toHaveFocus();
  });

  it('marks recorded slots unavailable while allowing the slot being edited', async () => {
    const user = userEvent.setup();
    const morningReading = { id: 'morning-1', date: today, slot: readingSlots[0], value: 110 };
    renderReadings([morningReading]);

    await waitFor(() => expect(screen.getByRole('button', { name: 'Add reading for After lunch' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Add reading for After lunch' }));
    expect(screen.getByRole('option', { name: `${readingSlots[0]} (recorded)` })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: `Edit ${readingSlots[0]} reading` }));

    expect(screen.getByRole('option', { name: readingSlots[0] })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Update Reading' })).toBeInTheDocument();
  });

  it('updates the recorded card immediately after editing a value', async () => {
    const user = userEvent.setup();
    const morningReading = { id: 'morning-1', date: today, slot: readingSlots[0], value: 110 };
    renderReadings([morningReading]);

    await waitFor(() => expect(screen.getByRole('button', { name: `Edit ${readingSlots[0]} reading` })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: `Edit ${readingSlots[0]} reading` }));
    const glucoseInput = screen.getByLabelText('Glucose value (mg/dl)');
    await user.clear(glucoseInput);
    await user.type(glucoseInput, '166');
    await user.click(screen.getByRole('button', { name: 'Update Reading' }));

    const morningCard = screen.getByRole('article', { name: readingSlots[0] });
    expect(within(morningCard).getByText('166')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Reading updated.');
  });

  it('shows guidance instead of opening an empty form when all four slots are recorded', async () => {
    const readings = readingSlots.map((slot, index) => ({ id: `reading-${index}`, date: today, slot, value: 100 + index }));
    renderReadings(readings);

    expect(await screen.findByRole('status')).toHaveTextContent('All 4 readings are recorded for this date. Use Edit to change one.');
    expect(screen.queryByRole('heading', { name: /Add Reading/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Add reading for /i })).not.toBeInTheDocument();
  });

  it('deletes a reading through the API and refreshes the visible cards', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const morningReading = { id: 'morning-1', date: today, slot: readingSlots[0], value: 118 };
    renderReadings([morningReading]);

    await waitFor(() => expect(screen.getByRole('button', { name: `Delete ${readingSlots[0]} reading` })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: `Delete ${readingSlots[0]} reading` }));

    await waitFor(() => expect(api.deleteReading).toHaveBeenCalledWith('morning-1'));
    const morningCard = screen.getByRole('article', { name: readingSlots[0] });
    expect(await within(morningCard).findByText('Not recorded')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Reading deleted.');
    confirmSpy.mockRestore();
  });

  it('adds a reading through the API and refreshes the visible cards', async () => {
    const user = userEvent.setup();
    renderReadings();

    await waitFor(() => expect(screen.getByRole('button', { name: 'Add reading for After lunch' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Add reading for After lunch' }));
    await user.type(screen.getByLabelText('Glucose value (mg/dl)'), '153');
    await user.click(screen.getByRole('button', { name: 'Add Reading' }));

    const lunchCard = screen.getByRole('article', { name: 'After lunch' });
    await within(lunchCard).findByText('153');
    expect(api.createReading).toHaveBeenCalledWith({ date: today, slot: readingSlots[2], value: 153 });
    expect(api.getReadings).toHaveBeenCalledTimes(4);
  });
});
