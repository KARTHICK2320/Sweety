// This is the form used to add or edit a reading.
import { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { getTodayDateInIndia, readingSlots, validateReading } from '../data/readingData.js';
import { getSuggestedReadingSlot } from '../data/readingSlotWindows.js';

export default function ReadingForm({ readings, readingToEdit, initialDate, initialSlot = '', isSlotSuggested = false, onSave, onCancel, onSlotChange }) {
  const formDate = initialDate || getTodayDateInIndia();
  const [formValues, setFormValues] = useState(() => ({ date: formDate, slot: initialSlot || getSuggestedReadingSlot(formDate, readings, readingToEdit?.id), value: '' }));
  const [formErrors, setFormErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuggestionNote, setShowSuggestionNote] = useState(isSlotSuggested);
  const valueInputRef = useRef(null);

  useEffect(() => {
    const suggestedSlot = getSuggestedReadingSlot(initialDate || getTodayDateInIndia(), readings, readingToEdit?.id);
    const requestedSlot = initialSlot && !readings.some((reading) => reading.date === (initialDate || getTodayDateInIndia()) && reading.slot === initialSlot && reading.id !== readingToEdit?.id)
      ? initialSlot
      : suggestedSlot;
    const nextValues = readingToEdit
      ? { ...readingToEdit, value: String(readingToEdit.value) }
      : { date: initialDate || getTodayDateInIndia(), slot: requestedSlot, value: '' };
    setFormValues(nextValues);
    setShowSuggestionNote(!readingToEdit && isSlotSuggested && Boolean(nextValues.slot));
    setFormErrors({});
    setServerError('');
    setIsSubmitting(false);
    onSlotChange?.(nextValues.slot);
    valueInputRef.current?.focus();
  }, [readingToEdit, initialDate, initialSlot]);

  function handleFieldChange(event) {
    const { name, value } = event.target;
    if (name === 'date') {
      const canKeepCurrentSlot = formValues.slot && !readings.some((reading) => reading.date === value && reading.slot === formValues.slot && reading.id !== readingToEdit?.id);
      const availableSlot = canKeepCurrentSlot
        ? formValues.slot
        : getSuggestedReadingSlot(value, readings, readingToEdit?.id);
      setFormValues((currentValues) => ({ ...currentValues, date: value, slot: availableSlot }));
      setShowSuggestionNote(!readingToEdit && Boolean(availableSlot) && !canKeepCurrentSlot);
      onSlotChange?.(availableSlot);
    } else {
      setFormValues((currentValues) => ({ ...currentValues, [name]: value }));
      if (name === 'slot') {
        setShowSuggestionNote(false);
        onSlotChange?.(value);
      }
    }
    setFormErrors((currentErrors) => ({ ...currentErrors, [name]: '' }));
    setServerError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;
    const errors = validateReading(formValues, readings, readingToEdit?.id || null);
    setFormErrors(errors);
    if (Object.keys(errors).length) return;
    setServerError('');
    setIsSubmitting(true);
    try {
      await onSave({ ...formValues, value: Number(formValues.value) });
    } catch (error) {
      const message = error?.message || 'We could not save this reading. Please try again.';
      const messageLowerCase = message.toLowerCase();
      const fieldName = messageLowerCase.includes('glucose value') || messageLowerCase.includes('mg/dl')
        ? 'value'
        : messageLowerCase.includes('future') || messageLowerCase.includes('valid date') || messageLowerCase.includes('select a date')
          ? 'date'
          : messageLowerCase.includes('time slot') || messageLowerCase.includes('reading for this date')
            ? 'slot'
            : '';
      if (fieldName) setFormErrors((currentErrors) => ({ ...currentErrors, [fieldName]: message }));
      else setServerError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  const recordedSlots = new Set(readings
    .filter((reading) => reading.date === formValues.date && reading.id !== readingToEdit?.id)
    .map((reading) => reading.slot));

  return (
    <form className="reading-form" onSubmit={handleSubmit} noValidate>
      <div className="form-heading"><div><h2>{readingToEdit ? 'Edit Reading' : `Add Reading${formValues.slot ? `: ${formValues.slot}` : ''}`}</h2><p>Enter the date, time slot, and glucose value.</p></div></div>
      <div className="form-fields">
        <div className="form-field"><label htmlFor="reading-date">Date</label><input id="reading-date" name="date" type="date" value={formValues.date} max={getTodayDateInIndia()} onChange={handleFieldChange} aria-invalid={Boolean(formErrors.date)} aria-describedby={formErrors.date ? 'reading-date-error' : undefined} />{formErrors.date && <span className="validation-error" id="reading-date-error" role="alert">{formErrors.date}</span>}</div>
        <div className="form-field"><label htmlFor="reading-slot">Time Slot</label><select id="reading-slot" name="slot" value={formValues.slot} onChange={handleFieldChange} aria-invalid={Boolean(formErrors.slot)} aria-describedby={formErrors.slot ? 'reading-slot-error' : 'reading-slot-hint'}><option value="">Select a time slot</option>{readingSlots.map((slot) => <option key={slot} value={slot} disabled={recordedSlots.has(slot) && formValues.slot !== slot}>{slot}{recordedSlots.has(slot) && formValues.slot !== slot ? ' (recorded)' : ''}</option>)}</select>{formErrors.slot ? <span className="validation-error" id="reading-slot-error" role="alert">{formErrors.slot}</span> : <span className="field-hint" id="reading-slot-hint">{showSuggestionNote ? 'Slot suggested from the current time.' : 'Choose one of the four time slots.'}</span>}</div>
        <div className="form-field"><label htmlFor="reading-value">Glucose value (mg/dl)</label><input ref={valueInputRef} id="reading-value" name="value" type="text" inputMode="numeric" required aria-required="true" placeholder="e.g. 110" value={formValues.value} onChange={handleFieldChange} aria-invalid={Boolean(formErrors.value)} aria-describedby={formErrors.value ? 'reading-value-error' : 'reading-value-hint'} />{formErrors.value ? <span className="validation-error" id="reading-value-error" role="alert">{formErrors.value}</span> : <span className="field-hint" id="reading-value-hint">The Glucose value should be from 40(mg/dl) to 600(mg/dl).</span>}</div>
      </div>
      {serverError && <p className="validation-error form-server-error" role="alert">{serverError}</p>}
      <div className="form-actions"><button className="primary-button" type="submit" disabled={isSubmitting}><Check size={17} aria-hidden="true" /> {isSubmitting ? 'Saving…' : readingToEdit ? 'Update Reading' : 'Add Reading'}</button><button className="secondary-button" type="button" onClick={onCancel} disabled={isSubmitting}><X size={17} aria-hidden="true" /> Cancel</button></div>
    </form>
  );
}
