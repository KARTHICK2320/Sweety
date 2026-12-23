// This is the Reports page. It displays Daily, Month-to-date, and Monthly Reports.
import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import ReportCard from '../components/ReportCard.jsx';
import useReadings from '../hooks/useReadings.js';
import { calculateReport, getTodayDateInIndia, readingSlots } from '../data/mockReadings.js';
import usePageTitle from '../hooks/usePageTitle.js';

function formatShortDate(dateString) {
  return new Date(`${dateString}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function getMonthStart(dateString) {
  return `${dateString.slice(0, 7)}-01`;
}

function getPreviousMonthRange(dateString) {
  const selectedDate = new Date(`${dateString}T12:00:00`);
  const previousMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1, 1);
  const rangeStart = [previousMonth.getFullYear(), String(previousMonth.getMonth() + 1).padStart(2, '0'), '01'].join('-');
  const rangeEnd = [previousMonth.getFullYear(), String(previousMonth.getMonth() + 1).padStart(2, '0'), String(new Date(previousMonth.getFullYear(), previousMonth.getMonth() + 1, 0).getDate()).padStart(2, '0')].join('-');
  return { rangeStart, rangeEnd, monthName: previousMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) };
}

export default function Reports() {
  const location = useLocation();
  usePageTitle('Reports');
  const { readings } = useReadings();
  const [selectedDate, setSelectedDate] = useState(getTodayDateInIndia());
  const reportData = useMemo(() => {
    const dailyReadings = readings.filter((reading) => reading.date === selectedDate).sort((first, second) => readingSlots.indexOf(first.slot) - readingSlots.indexOf(second.slot));
    const monthToDateReadings = readings.filter((reading) => reading.date >= getMonthStart(selectedDate) && reading.date <= selectedDate);
    const previousMonth = getPreviousMonthRange(selectedDate);
    const monthlyReadings = readings.filter((reading) => reading.date >= previousMonth.rangeStart && reading.date <= previousMonth.rangeEnd);
    return { dailyReadings, monthToDateReadings, monthlyReadings, previousMonth };
  }, [readings, selectedDate]);

  useEffect(() => {
    if (!location.hash) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [location.hash]);

  return (
    <div className="page-stack">
      {/* This is the Reports page heading. */}
      <section className="page-heading">
        <div><span className="eyebrow">Your reports</span><h1>Reports</h1><p>Review readings for the selected day and month.</p></div>
      </section>

      {/* This date picker selects the day used by the reports. */}
      <section className="content-panel date-panel report-date-panel">
        <div className="date-panel-label"><CalendarDays size={19} aria-hidden="true" /><span>Report date</span></div>
        <div className="date-controls">
          <label className="visually-hidden" htmlFor="report-date">Choose report date</label>
          <input id="report-date" type="date" value={selectedDate} max={getTodayDateInIndia()} onChange={(event) => event.target.value && setSelectedDate(event.target.value)} />
        </div>
        <span className="selected-date-readable">Daily Report for {formatShortDate(selectedDate)}</span>
      </section>

      {/* These are the Daily, Month-to-date, and Monthly Report cards. */}
      <div className="reports-grid">
        <ReportCard id="daily-report" title="Daily Report" description={formatShortDate(selectedDate)} report={calculateReport(reportData.dailyReadings)} readings={reportData.dailyReadings} showDailyList />
        <ReportCard id="month-to-date-report" title="Month-to-date Report" description={`1–${Number(selectedDate.slice(8, 10))} ${new Date(`${selectedDate}T12:00:00`).toLocaleDateString('en-IN', { month: 'short' })}`} report={calculateReport(reportData.monthToDateReadings)} readings={reportData.monthToDateReadings} />
        <ReportCard id="monthly-report" title="Monthly Report" description={reportData.previousMonth.monthName} report={calculateReport(reportData.monthlyReadings)} readings={reportData.monthlyReadings} />
      </div>
    </div>
  );
}
