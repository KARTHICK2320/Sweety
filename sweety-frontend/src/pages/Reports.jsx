// This is the Reports page. It displays the required reports and a custom date range.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import ReportCard from '../components/ReportCard.jsx';
import ReportReadingList from '../components/ReportReadingList.jsx';
import MonthToDateChart from '../components/MonthToDateChart.jsx';
import useReadings from '../hooks/useReadings.js';
import { calculateReport, getTodayDateInIndia, readingSlots } from '../data/mockReadings.js';
import { getMonthDateBounds, getMonthRange, getPreviousMonthValue } from '../data/reportMonths.js';
import { formatReportDateRange, isValidRangeReport, normalizeRangeReport, sortReportReadings, validateReportRange } from '../data/reportRange.js';
import { ApiRequestError, expiredSessionMessage, getJson, reportLoadErrorMessage } from '../services/api.js';
import usePageTitle from '../hooks/usePageTitle.js';

function formatShortDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 1)));
  return `${day} ${monthLabel} ${year}`;
}

function formatMonthToDateRange(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 1)));
  return `1 ${monthLabel} – ${day} ${monthLabel} ${year}`;
}

function getMonthStart(dateString) {
  return `${dateString.slice(0, 7)}-01`;
}

function getEmptyReport() {
  return { highest: null, lowest: null, average: null, count: 0 };
}

function getRangeReportUrl(fromDate, toDate) {
  return `/reports/range?from=${encodeURIComponent(fromDate)}&to=${encodeURIComponent(toDate)}`;
}

export default function Reports() {
  const location = useLocation();
  const navigate = useNavigate();
  usePageTitle('Reports');
  const { readings } = useReadings();
  const todayDate = getTodayDateInIndia();
  const [selectedDate, setSelectedDate] = useState(todayDate);
  const [rangeFromDate, setRangeFromDate] = useState('');
  const [rangeToDate, setRangeToDate] = useState('');
  const [rangeValidationErrors, setRangeValidationErrors] = useState({});
  const [submittedRange, setSubmittedRange] = useState(null);
  const [rangeReportState, setRangeReportState] = useState({ status: 'idle', report: null, error: '', retryable: false });
  const rangeRequestController = useRef(null);

  const reportData = useMemo(() => {
    const dailyReadings = readings.filter((reading) => reading.date === selectedDate).sort((first, second) => readingSlots.indexOf(first.slot) - readingSlots.indexOf(second.slot));
    const monthToDateReadings = readings.filter((reading) => reading.date >= getMonthStart(selectedDate) && reading.date <= selectedDate);
    const previousMonthValue = getPreviousMonthValue(selectedDate);
    const previousMonthBounds = getMonthDateBounds(previousMonthValue);
    const previousMonthReadings = readings.filter((reading) => reading.date >= previousMonthBounds.rangeStart && reading.date <= previousMonthBounds.rangeEnd);
    return { dailyReadings, monthToDateReadings, previousMonthReadings, previousMonthValue };
  }, [readings, selectedDate]);

  const sortedRangeReadings = useMemo(() => {
    if (!rangeReportState.report?.readings) return [];
    return sortReportReadings(rangeReportState.report.readings, readingSlots);
  }, [rangeReportState.report]);

  useEffect(() => {
    if (!location.hash) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [location.hash]);

  useEffect(() => () => rangeRequestController.current?.abort(), []);

  async function fetchCustomRangeReport(fromDate, toDate) {
    rangeRequestController.current?.abort();
    const abortController = new AbortController();
    rangeRequestController.current = abortController;
    setSubmittedRange({ from: fromDate, to: toDate });
    setRangeReportState({ status: 'loading', report: null, error: '', retryable: false });

    try {
      const responseData = await getJson(getRangeReportUrl(fromDate, toDate), { signal: abortController.signal });
      const normalizedReport = normalizeRangeReport(responseData);
      if (!isValidRangeReport(normalizedReport, readingSlots)) {
        throw new ApiRequestError(reportLoadErrorMessage, { retryable: false });
      }
      setRangeReportState({ status: 'success', report: normalizedReport, error: '', retryable: false });
    } catch (error) {
      if (error.name === 'AbortError') return;
      if (error.status === 401) {
        navigate('/login', { replace: true, state: { sessionError: expiredSessionMessage } });
        return;
      }
      const requestError = error instanceof ApiRequestError
        ? error
        : new ApiRequestError(reportLoadErrorMessage, { retryable: false });
      setRangeReportState({ status: 'error', report: null, error: requestError.message, retryable: requestError.retryable });
    }
  }

  function handleCustomRangeSubmit(event) {
    event.preventDefault();
    const validationErrors = validateReportRange(rangeFromDate, rangeToDate, getTodayDateInIndia());
    setRangeValidationErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;
    fetchCustomRangeReport(rangeFromDate, rangeToDate);
  }

  function handleRangeDateInput(fieldName, value) {
    if (fieldName === 'from') setRangeFromDate(value);
    else setRangeToDate(value);
    setRangeValidationErrors({});
    setSubmittedRange(null);
    rangeRequestController.current?.abort();
    setRangeReportState({ status: 'idle', report: null, error: '', retryable: false });
  }

  function handleCustomRangeRetry() {
    if (submittedRange) fetchCustomRangeReport(submittedRange.from, submittedRange.to);
  }

  function handleReportDateChange(event) {
    const nextDate = event.target.value;
    if (nextDate) setSelectedDate(nextDate);
  }

  const isRangeReady = rangeReportState.status === 'success' && Boolean(rangeReportState.report);
  const customRangeDescription = isRangeReady && submittedRange
    ? formatReportDateRange(submittedRange.from, submittedRange.to)
    : 'Choose any start and end date.';
  const customRangeError = rangeValidationErrors;

  return (
    <div className="page-stack">
      {/* This is the Reports page heading. */}
      <section className="page-heading">
        <div><span className="eyebrow">Your reports</span><h1>Reports</h1><p>Review readings for the selected day and month.</p></div>
      </section>

      {/* This date picker selects the day used by the required reports. */}
      <section className="content-panel date-panel report-date-panel">
        <div className="date-panel-label"><CalendarDays size={19} aria-hidden="true" /><span>Report date</span></div>
        <div className="date-controls">
          <label className="visually-hidden" htmlFor="report-date">Choose report date</label>
          <input id="report-date" type="date" value={selectedDate} max={todayDate} onChange={handleReportDateChange} />
        </div>
        <span className="selected-date-readable">Daily Report for {formatShortDate(selectedDate)}</span>
      </section>

      {/* These three report cards retain the assignment's default behavior. */}
      <div className="reports-grid">
        <ReportCard id="daily-report" title="Daily Report" description={formatShortDate(selectedDate)} report={calculateReport(reportData.dailyReadings)} readings={reportData.dailyReadings} showDailyList />
        <ReportCard id="month-to-date-report" title="Month-to-date Report" description={formatMonthToDateRange(selectedDate)} report={calculateReport(reportData.monthToDateReadings)} readings={reportData.monthToDateReadings} showCount={false} summaryContent={<MonthToDateChart readings={reportData.monthToDateReadings} selectedDate={selectedDate} />} />
        <ReportCard id="monthly-report" title="Previous Month" description={getMonthRange(reportData.previousMonthValue)} report={calculateReport(reportData.previousMonthReadings)} readings={reportData.previousMonthReadings} />
      </div>

      {/* This custom date-range report uses the existing report-card and stat layout. */}
      <ReportCard
        id="custom-period-report"
        title="Custom Period Report"
        description={customRangeDescription}
        report={rangeReportState.report || getEmptyReport()}
        loading={rangeReportState.status === 'loading'}
        error={rangeReportState.status === 'error' ? rangeReportState.error : ''}
        onRetry={rangeReportState.retryable ? handleCustomRangeRetry : undefined}
        ready={isRangeReady}
        hint="Pick a start and end date, then choose Show report."
        metricsLayout="row"
        headerContent={(
          <form className="report-range-form" onSubmit={handleCustomRangeSubmit} noValidate>
            <div className="report-range-field">
              <label htmlFor="report-range-from">From</label>
              <input id="report-range-from" type="date" max={todayDate} value={rangeFromDate} onChange={(event) => handleRangeDateInput('from', event.target.value)} aria-invalid={Boolean(customRangeError.from)} aria-describedby={customRangeError.from ? 'report-range-from-error' : undefined} />
              {customRangeError.from && <span className="validation-error" id="report-range-from-error" role="alert">{customRangeError.from}</span>}
            </div>
            <div className="report-range-field">
              <label htmlFor="report-range-to">To</label>
              <input id="report-range-to" type="date" max={todayDate} value={rangeToDate} onChange={(event) => handleRangeDateInput('to', event.target.value)} aria-invalid={Boolean(customRangeError.to)} aria-describedby={customRangeError.to ? 'report-range-to-error' : undefined} />
              {customRangeError.to && <span className="validation-error" id="report-range-to-error" role="alert">{customRangeError.to}</span>}
            </div>
            <button className="primary-button report-range-submit" type="submit" disabled={rangeReportState.status === 'loading'}>Show report</button>
          </form>
        )}
      >
        {isRangeReady && rangeReportState.report.count > 0 && <ReportReadingList readings={sortedRangeReadings} title="Readings in this period" showDates expandable />}
      </ReportCard>
    </div>
  );
}
