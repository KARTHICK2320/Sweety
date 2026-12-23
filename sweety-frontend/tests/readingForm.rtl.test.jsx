import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ReadingForm from '../src/components/ReadingForm.jsx';
import { getTodayDateInIndia, validateGlucoseValue } from '../src/data/mockReadings.js';

const selectedDate = getTodayDateInIndia();
const selectedSlot = 'Morning (fasting)';
const glucoseValueError = 'Value must be between 40 and 600 mg/dl.';

function renderAddReadingForm({ readings = [], initialSlot = selectedSlot } = {}) {
  const onSave = vi.fn();
  const onCancel = vi.fn();
  render(<ReadingForm readings={readings} readingToEdit={null} initialDate={selectedDate} initialSlot={initialSlot} onSave={onSave} onCancel={onCancel} />);
  return { onSave, onCancel };
}

function renderEditReadingForm(reading) {
  const onSave = vi.fn();
  const onCancel = vi.fn();
  render(<ReadingForm readings={[reading]} readingToEdit={reading} initialDate={selectedDate} initialSlot={reading.slot} onSave={onSave} onCancel={onCancel} />);
  return { onSave, onCancel };
}

describe('ReadingForm', () => {
  it('renders the date, time slot, glucose value, Save, and Cancel controls in edit mode', () => {
    const reading = { id: 'reading-1', date: selectedDate, slot: selectedSlot, value: 120 };
    renderEditReadingForm(reading);

    expect(screen.getByLabelText('Date')).toBeInTheDocument();
    expect(screen.getByLabelText('Time Slot')).toBeInTheDocument();
    expect(screen.getByLabelText('Glucose Value (mg/dl)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  it('shows the required glucose message for an empty value and does not save', async () => {
    const user = userEvent.setup();
    const { onSave } = renderAddReadingForm();
    await user.click(screen.getByRole('button', { name: 'Add Reading' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value.');
    expect(onSave).not.toHaveBeenCalled();
  });

  it.each([39, 601, 120.5])('rejects glucose value %s in the form', async (value) => {
    const user = userEvent.setup();
    const { onSave } = renderAddReadingForm();
    fireEvent.change(screen.getByLabelText('Glucose Value (mg/dl)'), { target: { value: String(value) } });
    await user.click(screen.getByRole('button', { name: 'Add Reading' }));

    expect(screen.getByRole('alert')).toHaveTextContent(glucoseValueError);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('validates non-numeric text with the glucose validator', () => {
    expect(validateGlucoseValue('abc')).toBe(glucoseValueError);
  });

  it.each([40, 600])('accepts the boundary glucose value %s and saves a number', async (value) => {
    const user = userEvent.setup();
    const { onSave } = renderAddReadingForm();
    fireEvent.change(screen.getByLabelText('Glucose Value (mg/dl)'), { target: { value: String(value) } });
    await user.click(screen.getByRole('button', { name: 'Add Reading' }));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith({ date: selectedDate, slot: selectedSlot, value });
  });

  it('shows the future-date validation message without saving', async () => {
    const user = userEvent.setup();
    const { onSave } = renderAddReadingForm();
    const futureDate = new Date(`${selectedDate}T00:00:00Z`);
    futureDate.setUTCDate(futureDate.getUTCDate() + 1);
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: futureDate.toISOString().slice(0, 10) } });
    fireEvent.change(screen.getByLabelText('Glucose Value (mg/dl)'), { target: { value: '120' } });
    await user.click(screen.getByRole('button', { name: 'Add Reading' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Date cannot be in the future.');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('shows an existing duplicate-slot validation message without saving', async () => {
    const user = userEvent.setup();
    const existingReading = { id: 'existing', date: selectedDate, slot: selectedSlot, value: 110 };
    const { onSave } = renderAddReadingForm({ readings: [existingReading] });
    fireEvent.change(screen.getByLabelText('Glucose Value (mg/dl)'), { target: { value: '120' } });
    await user.click(screen.getByRole('button', { name: 'Add Reading' }));

    expect(screen.getByRole('alert')).toHaveTextContent('You already have a Morning (fasting) reading for this date.');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('prefills edit mode and saves the changed value with the existing reading details', async () => {
    const user = userEvent.setup();
    const reading = { id: 'reading-1', date: selectedDate, slot: 'After breakfast', value: 140 };
    const { onSave } = renderEditReadingForm(reading);
    const dateInput = screen.getByLabelText('Date');
    const slotSelect = screen.getByLabelText('Time Slot');
    const valueInput = screen.getByLabelText('Glucose Value (mg/dl)');

    expect(dateInput).toHaveValue(selectedDate);
    expect(slotSelect).toHaveValue('After breakfast');
    expect(valueInput).toHaveValue(140);
    fireEvent.change(valueInput, { target: { value: '155' } });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith({ ...reading, value: 155 });
  });

  it('closes through Cancel without saving', async () => {
    const user = userEvent.setup();
    const reading = { id: 'reading-1', date: selectedDate, slot: selectedSlot, value: 120 };
    const onSave = vi.fn();

    function ReadingFormHarness() {
      const [isOpen, setIsOpen] = useState(true);
      return isOpen
        ? <ReadingForm readings={[reading]} readingToEdit={reading} initialDate={selectedDate} initialSlot={selectedSlot} onSave={onSave} onCancel={() => setIsOpen(false)} />
        : <p>Reading form closed</p>;
    }

    render(<ReadingFormHarness />);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByText('Reading form closed')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });
});
