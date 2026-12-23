// This is the dashboard summary, quick report links, and monthly progress area.
import { Activity, ArrowRight, ArrowUp, ArrowDown, CalendarDays, ChartNoAxesColumn, Hash } from 'lucide-react';
import { Link } from 'react-router-dom';
import { calculateReport } from '../data/mockReadings.js';
import MonthlyProgress from './MonthlyProgress.jsx';

const summaryMetrics = [
  { key: 'highest', label: 'Highest', icon: ArrowUp },
  { key: 'lowest', label: 'Lowest', icon: ArrowDown },
  { key: 'average', label: 'Average', icon: Activity },
];

export default function DashboardSummary({ selectedDate, dailyReadings, monthToDateReadings, previousMonthName }) {
  const dailyReport = calculateReport(dailyReadings);
  const daysWithReadings = new Set(monthToDateReadings.map((reading) => reading.date)).size;
  const daysInPeriod = Number(selectedDate.slice(8, 10));
  const selectedDateLabel = new Date(`${selectedDate}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const monthLabel = new Date(`${selectedDate}T12:00:00`).toLocaleDateString('en-IN', { month: 'short' });

  return (
    <aside className="dashboard-summary-column" aria-label="Reading summaries and quick reports">
      <section className="today-summary-panel">
        <div className="dashboard-card-heading">
          <span className="dashboard-card-icon summary-chart-icon"><ChartNoAxesColumn size={19} aria-hidden="true" /></span>
          <h2>{selectedDate === new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) ? 'Today’s Summary' : 'Daily Summary'}</h2>
        </div>
        {dailyReport.count ? (
          <>
            <div className="summary-metric-grid">
              {summaryMetrics.map(({ key, label, icon: Icon }) => (
                <article className={`summary-metric summary-${key}`} key={key}>
                  <Icon size={15} aria-hidden="true" />
                  <strong>{key === 'average' ? dailyReport.average.toFixed(1) : dailyReport[key]}</strong>
                  <span>{label}</span>
                </article>
              ))}
            </div>
            <p className="summary-reading-count"><Hash size={16} aria-hidden="true" /> Based on {dailyReport.count} {dailyReport.count === 1 ? 'reading' : 'readings'} on {selectedDateLabel}</p>
          </>
        ) : <p className="summary-empty-state">No readings for this period.</p>}
      </section>

      <section className="quick-reports-panel">
        <div className="dashboard-card-heading">
          <span className="dashboard-card-icon"><ChartNoAxesColumn size={19} aria-hidden="true" /></span>
          <h2>Quick Reports</h2>
        </div>
        <nav className="quick-reports-list" aria-label="Quick reports">
          <Link to="/reports#daily-report"><span className="quick-report-icon"><CalendarDays size={19} aria-hidden="true" /></span><span className="quick-report-copy"><strong>Daily Report</strong><small>Selected date</small></span><ArrowRight size={17} aria-hidden="true" /></Link>
          <Link to="/reports#month-to-date-report"><span className="quick-report-icon"><ChartNoAxesColumn size={19} aria-hidden="true" /></span><span className="quick-report-copy"><strong>Month-to-date Report</strong><small>1st–{Number(selectedDate.slice(8, 10))} {monthLabel}</small></span><ArrowRight size={17} aria-hidden="true" /></Link>
          <Link to="/reports#monthly-report"><span className="quick-report-icon"><CalendarDays size={19} aria-hidden="true" /></span><span className="quick-report-copy"><strong>Monthly Report</strong><small>{previousMonthName}</small></span><ArrowRight size={17} aria-hidden="true" /></Link>
        </nav>
      </section>

      <MonthlyProgress readingCount={monthToDateReadings.length} daysWithReadings={daysWithReadings} daysInPeriod={daysInPeriod} />
    </aside>
  );
}
