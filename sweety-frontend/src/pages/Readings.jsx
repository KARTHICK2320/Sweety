// This is the Readings dashboard page. It brings the tracker panels together.
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import ReadingForm from '../components/ReadingForm.jsx';
import ReadingCard from '../components/ReadingCard.jsx';
import ReadingProgress from '../components/ReadingProgress.jsx';
import RecentReadings from '../components/RecentReadings.jsx';
import DashboardSummary from '../components/DashboardSummary.jsx';
import useReadings from '../hooks/useReadings.js';
import { getTodayDateInIndia, readingSlots } from '../data/mockReadings.js';
import usePageTitle from '../hooks/usePageTitle.js';

function formatDate(dateString) {
  if (!dateString) return '';
  return new Date(`${dateString}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export default function Readings() {
  const location = useLocation();
  usePageTitle('Readings');
  const { readings, addReading, updateReading, deleteReading } = useReadings();
  const [selectedDate, setSelectedDate] = useState(getTodayDateInIndia());
  const [readingToEdit, setReadingToEdit] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [initialFormSlot, setInitialFormSlot] = useState('');
  const [notice, setNotice] = useState(location.state?.notice || '');
  const dayReadings = readings.filter((reading) => reading.date === selectedDate).sort((first, second) => readingSlots.indexOf(first.slot) - readingSlots.indexOf(second.slot));
  const monthToDateReadings = readings.filter((reading) => reading.date >= `${selectedDate.slice(0, 7)}-01` && reading.date <= selectedDate);
  const isTodaySelected = selectedDate === getTodayDateInIndia();
  const previousMonthDate = new Date(`${selectedDate}T12:00:00`);
  previousMonthDate.setMonth(previousMonthDate.getMonth() - 1);
  const previousMonthName = previousMonthDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  function handleAddReading(slot = '') {
    setReadingToEdit(null);
    setInitialFormSlot(slot);
    setIsFormOpen(true);
    setNotice('');
  }

  function handleEditReading(reading) {
    setReadingToEdit(reading);
    setInitialFormSlot(reading.slot);
    setIsFormOpen(true);
    setNotice('');
  }

  function handleSaveReading(reading) {
    if (readingToEdit) {
      updateReading(reading);
      setNotice('Reading updated.');
      setReadingToEdit(null);
    } else {
      addReading(reading);
      setNotice('Reading added.');
    }
    setIsFormOpen(false);
  }

  function handleDeleteReading(readingId) {
    if (!window.confirm('Delete this reading?')) return;
    deleteReading(readingId);
    if (readingToEdit?.id === readingId) {
      setReadingToEdit(null);
      setIsFormOpen(false);
    }
    setNotice('Reading deleted.');
  }

  function handleDateStep(dayOffset) {
    const currentDate = new Date(`${selectedDate}T12:00:00`);
    currentDate.setDate(currentDate.getDate() + dayOffset);
    const nextDate = [currentDate.getFullYear(), String(currentDate.getMonth() + 1).padStart(2, '0'), String(currentDate.getDate()).padStart(2, '0')].join('-');
    if (nextDate <= getTodayDateInIndia()) setSelectedDate(nextDate);
  }

  return (
    <div className="page-stack readings-page">
      {/* This is the page heading and selected-date summary. */}
      <section className="page-heading readings-page-heading">
        <div><span className="eyebrow">Personal log</span><h1>Readings</h1><p>Record your glucose readings for the selected date.</p></div>
        <div className="selected-date-summary"><CalendarDays size={18} aria-hidden="true" /><span>{formatDate(selectedDate)}</span></div>
      </section>

      {/* This is the date picker and previous/next day navigation. */}
      <section className="content-panel date-panel" aria-label="Reading date selection">
        <div className="date-panel-label"><CalendarDays size={19} aria-hidden="true" /><span>Selected date</span></div>
        <div className="date-controls">
          <button className="icon-button" type="button" aria-label="Previous day" onClick={() => handleDateStep(-1)}><ChevronLeft size={19} /></button>
          <label className="visually-hidden" htmlFor="selected-date">Choose reading date</label>
          <input id="selected-date" type="date" value={selectedDate} max={getTodayDateInIndia()} onChange={(event) => event.target.value && setSelectedDate(event.target.value)} />
          <button className="icon-button" type="button" aria-label="Next day" disabled={selectedDate >= getTodayDateInIndia()} onClick={() => handleDateStep(1)}><ChevronRight size={19} /></button>
        </div>
      </section>

      <div className="dashboard-content-grid">
        <div className="dashboard-main-column">
          {/* This is the Today's Tracker progress panel. */}
          <ReadingProgress readingCount={dayReadings.length} title={isTodaySelected ? "Today's Tracker" : 'Daily Tracker'} />
          {/* This is the feedback message shown after a reading action. */}
          {notice && <p className="status-notice" role="status">{notice}<button type="button" aria-label="Dismiss notification" onClick={() => setNotice('')}>×</button></p>}

          {/* These are the four reading cards, one for each Time Slot. */}
          <section className="reading-card-grid" aria-label="Readings by time slot" style={{ '--connector-progress': `${Math.round((dayReadings.length / 4) * 100)}%` }}>
            {readingSlots.map((slot) => (
              <ReadingCard
                key={slot}
                slot={slot}
                reading={dayReadings.find((reading) => reading.slot === slot)}
                onAdd={handleAddReading}
                onEdit={handleEditReading}
                onDelete={handleDeleteReading}
              />
            ))}
          </section>

          {/* This button opens the form for a new reading. */}
          <button className="add-reading-button" type="button" onClick={() => handleAddReading()}>
            <span className="add-reading-icon"><Plus size={21} aria-hidden="true" /></span>
            <span>Add Reading</span>
          </button>

          {/* This is the shared add/edit reading form when opened. */}
          {isFormOpen && (
            <section className="content-panel form-panel add-reading-panel" aria-live="polite">
              <ReadingForm
                key={readingToEdit?.id || initialFormSlot || 'new-reading'}
                readings={readings}
                readingToEdit={readingToEdit}
                initialDate={selectedDate}
                initialSlot={initialFormSlot}
                onSave={handleSaveReading}
                onCancel={() => { setReadingToEdit(null); setIsFormOpen(false); }}
              />
            </section>
          )}

          {/* This is the recent readings list for the selected date. */}
          <RecentReadings readings={dayReadings} />
        </div>

        {/* This contains the daily statistics, quick reports, and monthly progress. */}
        <DashboardSummary
          selectedDate={selectedDate}
          dailyReadings={dayReadings}
          monthToDateReadings={monthToDateReadings}
          previousMonthName={previousMonthName}
        />
      </div>
    </div>
  );
}
