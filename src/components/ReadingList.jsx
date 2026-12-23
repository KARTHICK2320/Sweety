// This is the reusable list of readings shown in a report.
import { CalendarDays, Pencil, Trash2 } from 'lucide-react';

export default function ReadingList({ readings, onEdit, onDelete }) {
  if (!readings.length) return <div className="empty-state"><CalendarDays size={28} aria-hidden="true" /><h3>No readings for this date</h3><p>Add a reading using the form to start your daily log.</p></div>;
  return <div className="reading-list" aria-label="Readings for selected date">{readings.map((reading) => <article className="reading-row" key={reading.id}><div className="reading-time"><span className="reading-dot" aria-hidden="true" /><span>{reading.slot}</span></div><strong className="reading-measurement">{reading.value}<span> mg/dl</span></strong><div className="row-actions"><button className="icon-button" type="button" aria-label={`Edit ${reading.slot} reading`} onClick={() => onEdit(reading)}><Pencil size={17} /></button><button className="icon-button danger-button" type="button" aria-label={`Delete ${reading.slot} reading`} onClick={() => onDelete(reading.id)}><Trash2 size={17} /></button></div></article>)}</div>;
}
