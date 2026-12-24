// This is one reading time-slot card, with Add, Edit, and Delete actions.
import { Check, Circle, Coffee, Moon, Pencil, Plus, Sun, Trash2, Utensils } from 'lucide-react';
import { readingSlotWindows } from '../data/readingSlotWindows.js';

const slotIcons = {
  'Morning (fasting)': Sun,
  'After breakfast': Coffee,
  'After lunch': Utensils,
  'After dinner': Moon,
};

const slotClasses = {
  'Morning (fasting)': 'morning-reading',
  'After breakfast': 'breakfast-reading',
  'After lunch': 'lunch-reading',
  'After dinner': 'dinner-reading',
};

export default function ReadingCard({ slot, reading, onAdd, onEdit, onDelete, isHighlighted = false, isCurrent = false, isDisabled = false }) {
  const SlotIcon = slotIcons[slot];
  const slotClass = slotClasses[slot];

  return (
    <article className={`reading-card ${slotClass}${reading ? ' is-recorded' : ' is-unrecorded'}${isHighlighted ? ' is-highlighted' : ''}${isCurrent ? ' is-current' : ''}`} aria-label={slot}>
      {reading ? <span className="reading-card-status-badge" aria-label="Reading recorded"><Check size={18} aria-hidden="true" /></span> : <Circle className="reading-card-empty-mark" size={27} aria-hidden="true" />}
      <div className="reading-card-heading">
        <span className="reading-card-icon"><SlotIcon size={20} aria-hidden="true" /></span>
        <span className="reading-card-slot">{slot}{isCurrent && <span className="reading-card-now">Now</span>}<span className="reading-card-time-window">{readingSlotWindows.find((window) => window.slot === slot)?.label}</span></span>
      </div>
      {reading ? (
        <>
          <div className="reading-card-value">{reading.value}<span>mg/dl</span></div>
          <div className="reading-card-actions">
          <button className="card-action-button" type="button" onClick={() => onEdit(reading)} aria-label={`Edit ${slot} reading`} disabled={isDisabled}><Pencil size={16} aria-hidden="true" /> Edit</button>
          <button className="card-action-button delete-action" type="button" onClick={() => onDelete(reading.id)} aria-label={`Delete ${slot} reading`} disabled={isDisabled}><Trash2 size={16} aria-hidden="true" /> Delete</button>
          </div>
        </>
      ) : (
        <>
          <p className="reading-card-status">Not recorded</p>
          <button className="card-add-button" type="button" aria-label={`Add reading for ${slot}`} onClick={() => onAdd(slot)} disabled={isDisabled}><Plus size={17} aria-hidden="true" /> Add Reading</button>
        </>
      )}
    </article>
  );
}
