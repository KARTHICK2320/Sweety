// This is the form used to add or edit a reading.
import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { getTodayDateInIndia, readingSlots, validateReading } from '../data/mockReadings.js';

export default function ReadingForm({ readings, readingToEdit, initialDate, initialSlot = '', onSave, onCancel }) {
  const [formValues, setFormValues] = useState({ date: initialDate || getTodayDateInIndia(), slot: initialSlot, value: '' });
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    setFormValues(readingToEdit ? { ...readingToEdit } : { date: initialDate || getTodayDateInIndia(), slot: initialSlot, value: '' });
    setFormErrors({});
  }, [readingToEdit, initialDate, initialSlot]);

  function handleFieldChange(event) {
    const { name, value } = event.target;
    setFormValues((currentValues) => ({ ...currentValues, [name]: name === 'value' && value !== '' ? Number(value) : value }));
    setFormErrors((currentErrors) => ({ ...currentErrors, [name]: '' }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const errors = validateReading(formValues, readings, readingToEdit?.id || null);
    setFormErrors(errors);
    if (Object.keys(errors).length) return;
    onSave(formValues);
    if (!readingToEdit) setFormValues({ date: initialDate || getTodayDateInIndia(), slot: initialSlot, value: '' });
  }

  return (
    <form className="reading-form" onSubmit={handleSubmit} noValidate>
      <div className="form-heading"><div><h2>{readingToEdit ? 'Edit Reading' : 'Add Reading'}</h2><p>Enter the date, time slot, and glucose value.</p></div>{readingToEdit && <button className="icon-button" type="button" aria-label="Cancel editing" onClick={onCancel}><X size={19} /></button>}</div>
      <div className="form-fields">
        <div className="form-field"><label htmlFor="reading-date">Date</label><input id="reading-date" name="date" type="date" value={formValues.date} max={getTodayDateInIndia()} onChange={handleFieldChange} aria-invalid={Boolean(formErrors.date)} aria-describedby={formErrors.date ? 'reading-date-error' : undefined} />{formErrors.date && <span className="validation-error" id="reading-date-error" role="alert">{formErrors.date}</span>}</div>
        <div className="form-field"><label htmlFor="reading-slot">Time Slot</label><select id="reading-slot" name="slot" value={formValues.slot} onChange={handleFieldChange} aria-invalid={Boolean(formErrors.slot)} aria-describedby={formErrors.slot ? 'reading-slot-error' : undefined}><option value="">Select a time slot</option>{readingSlots.map((slot) => <option key={slot} value={slot}>{slot}</option>)}</select>{formErrors.slot && <span className="validation-error" id="reading-slot-error" role="alert">{formErrors.slot}</span>}</div>
        <div className="form-field"><label htmlFor="reading-value">Glucose Value (mg/dl)</label><input id="reading-value" name="value" type="number" inputMode="numeric" min="40" max="600" step="1" placeholder="e.g. 110" value={formValues.value} onChange={handleFieldChange} aria-invalid={Boolean(formErrors.value)} aria-describedby={formErrors.value ? 'reading-value-error' : 'reading-value-hint'} />{formErrors.value ? <span className="validation-error" id="reading-value-error" role="alert">{formErrors.value}</span> : <span className="field-hint" id="reading-value-hint">Enter a whole number from 40 to 600.</span>}</div>
      </div>
      <div className="form-actions"><button className="primary-button" type="submit"><Check size={17} aria-hidden="true" /> {readingToEdit ? 'Save changes' : 'Add Reading'}</button>{readingToEdit && <button className="secondary-button" type="button" onClick={onCancel}>Cancel</button>}</div>
    </form>
  );
}
