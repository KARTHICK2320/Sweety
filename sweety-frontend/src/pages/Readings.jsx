// This is the Readings dashboard page. It brings the tracker panels together.
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import ReadingForm from '../components/ReadingForm.jsx';
import ReadingCard from '../components/ReadingCard.jsx';
import ReadingProgress from '../components/ReadingProgress.jsx';
import RecentReadings from '../components/RecentReadings.jsx';
import DashboardSummary from '../components/DashboardSummary.jsx';
import useReadings from '../hooks/useReadings.js';
import { getTodayDateInIndia, readingSlots } from '../data/readingData.js';
import { getCurrentReadingSlot, getSuggestedReadingSlot } from '../data/readingSlotWindows.js';
import usePageTitle from '../hooks/usePageTitle.js';

function formatDate(dateString) {
  if (!dateString) return '';
  return new Date(`${dateString}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export default function Readings() {
  const location = useLocation();
  usePageTitle('Readings');
  const [selectedDate, setSelectedDate] = useState(getTodayDateInIndia());
  const [readingToEdit, setReadingToEdit] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [initialFormSlot, setInitialFormSlot] = useState('');
  const [isInitialSlotSuggested, setIsInitialSlotSuggested] = useState(false);
  const [activeFormSlot, setActiveFormSlot] = useState('');
  const [deletingReadingId, setDeletingReadingId] = useState(null);
  const [notice, setNotice] = useState(location.state?.notice || '');
  const formPanelRef = useRef(null);
  const { readings, monthToDateReadings, loading: isReadingsLoading, error: readingsError, refreshReadings, addReading, updateReading, deleteReading } = useReadings(selectedDate);
  const dayReadings = readings.filter((reading) => reading.date === selectedDate).sort((first, second) => readingSlots.indexOf(first.slot) - readingSlots.indexOf(second.slot));
  const isTodaySelected = selectedDate === getTodayDateInIndia();
  const currentSlot = isTodaySelected ? getCurrentReadingSlot(selectedDate) : '';
  const previousMonthDate = new Date(`${selectedDate}T12:00:00`);
  previousMonthDate.setMonth(previousMonthDate.getMonth() - 1);
  const previousMonthName = previousMonthDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  useEffect(() => {
    if (!isFormOpen) return;
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    formPanelRef.current?.scrollIntoView?.({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'nearest' });
  }, [isFormOpen]);

  function handleAddReading(slot = '') {
    const nextSlot = slot || getSuggestedReadingSlot(selectedDate, readings);
    if (!nextSlot) {
      setNotice('All 4 readings are recorded for this date. Use Edit to change one.');
      return;
    }
    setReadingToEdit(null);
    setInitialFormSlot(nextSlot);
    setIsInitialSlotSuggested(!slot);
    setActiveFormSlot(nextSlot);
    setIsFormOpen(true);
    setNotice('');
  }

  function handleEditReading(reading) {
    setReadingToEdit(reading);
    setInitialFormSlot(reading.slot);
    setIsInitialSlotSuggested(false);
    setActiveFormSlot(reading.slot);
    setIsFormOpen(true);
    setNotice('');
  }

  async function handleSaveReading(reading) {
    if (readingToEdit) {
      await updateReading({ ...reading, id: readingToEdit.id });
      setNotice('Reading updated.');
      setReadingToEdit(null);
    } else {
      await addReading(reading);
      setNotice('Reading saved.');
    }
    setSelectedDate(reading.date);
    setInitialFormSlot('');
    setIsInitialSlotSuggested(false);
    setActiveFormSlot('');
    setIsFormOpen(false);
  }

  async function handleDeleteReading(readingId) {
    if (deletingReadingId !== null) return;
    if (!window.confirm('Are you sure you want to delete this reading?')) return;
    setDeletingReadingId(readingId);
    try {
      await deleteReading(readingId);
      if (readingToEdit?.id === readingId) {
        setReadingToEdit(null);
        setIsFormOpen(false);
      }
      setNotice('Reading deleted.');
    } catch (error) {
      setNotice(error.message || 'We could not delete this reading. Please try again.');
    } finally {
      setDeletingReadingId(null);
    }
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
          {readingsError && <p className="status-notice" role="alert">{readingsError}<button className="status-retry-button" type="button" onClick={() => refreshReadings().catch(() => {})}>Retry</button></p>}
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
                isHighlighted={isFormOpen && activeFormSlot === slot}
                isCurrent={currentSlot === slot}
                isDisabled={isReadingsLoading || Boolean(readingsError) || deletingReadingId !== null}
              />
            ))}
          </section>

          {dayReadings.length === readingSlots.length && <p className="all-readings-recorded" role="status">All 4 readings are recorded for this date. Use Edit to change one.</p>}

          {/* This is the shared add/edit reading form when opened. */}
          {isFormOpen && (
            <section ref={formPanelRef} className="content-panel form-panel add-reading-panel">
              <ReadingForm
                key={readingToEdit?.id || initialFormSlot || 'new-reading'}
                readings={readings}
                readingToEdit={readingToEdit}
                initialDate={selectedDate}
                initialSlot={initialFormSlot}
                isSlotSuggested={isInitialSlotSuggested}
                onSave={handleSaveReading}
                onSlotChange={setActiveFormSlot}
                onCancel={() => { setReadingToEdit(null); setInitialFormSlot(''); setIsInitialSlotSuggested(false); setActiveFormSlot(''); setIsFormOpen(false); }}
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
