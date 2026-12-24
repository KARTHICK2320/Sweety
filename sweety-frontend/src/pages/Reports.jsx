// This is the Reports page. It displays the required reports and a custom date range.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import ReportCard from '../components/ReportCard.jsx';
import ReportReadingList from '../components/ReportReadingList.jsx';
import MonthToDateChart from '../components/MonthToDateChart.jsx';
import { getTodayDateInIndia, readingSlots } from '../data/readingData.js';
import { getMonthRange, getPreviousMonthValue } from '../data/reportMonths.js';
import { formatReportDateRange, isValidRangeReport, normalizeRangeReport, sortReportReadings, validateReportRange } from '../data/reportRange.js';
import { ApiRequestError, getRangeReport, getReadings, getReports, reportLoadErrorMessage } from '../services/api.js';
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

export default function Reports() {
  const location = useLocation();
  usePageTitle('Reports');
  const todayDate = getTodayDateInIndia();
  const [selectedDate, setSelectedDate] = useState(todayDate);
  const [reportData, setReportData] = useState({ daily: null, monthToDate: null, previousMonth: null, monthToDateReadings: [] });
  const [reportRequestState, setReportRequestState] = useState({ loading: true, error: '', retryable: false });
  const [reportRetryCount, setReportRetryCount] = useState(0);
  const [rangeFromDate, setRangeFromDate] = useState('');
  const [rangeToDate, setRangeToDate] = useState('');
  const [rangeValidationErrors, setRangeValidationErrors] = useState({});
  const [submittedRange, setSubmittedRange] = useState(null);
  const [rangeReportState, setRangeReportState] = useState({ status: 'idle', report: null, error: '', retryable: false });
  const rangeRequestController = useRef(null);

  const previousMonthValue = getPreviousMonthValue(selectedDate);
  const emptyReport = { highest: null, lowest: null, average: null, count: 0 };

  const sortedRangeReadings = useMemo(() => {
    if (!rangeReportState.report?.readings) return [];
    return sortReportReadings(rangeReportState.report.readings, readingSlots);
  }, [rangeReportState.report]);

  useEffect(() => {
    if (!location.hash) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [location.hash]);

  useEffect(() => () => rangeRequestController.current?.abort(), []);

  useEffect(() => {
    const abortController = new AbortController();
    setReportRequestState({ loading: true, error: '', retryable: false });
    Promise.all([
      getReports(selectedDate, abortController.signal),
      getReadings({ from: getMonthStart(selectedDate), to: selectedDate, signal: abortController.signal }),
    ]).then(([reports, monthToDateReadings]) => {
      if (abortController.signal.aborted) return;
      setReportData({ ...reports, monthToDateReadings });
      setReportRequestState({ loading: false, error: '', retryable: false });
    }).catch((error) => {
      if (abortController.signal.aborted || error.name === 'AbortError') return;
      setReportRequestState({ loading: false, error: error.message || reportLoadErrorMessage, retryable: Boolean(error.retryable) });
    });
    return () => abortController.abort();
  }, [selectedDate, reportRetryCount]);

  async function fetchCustomRangeReport(fromDate, toDate) {
    rangeRequestController.current?.abort();
    const abortController = new AbortController();
    rangeRequestController.current = abortController;
    setSubmittedRange({ from: fromDate, to: toDate });
    setRangeReportState({ status: 'loading', report: null, error: '', retryable: false });

    try {
      const responseData = await getRangeReport(fromDate, toDate, abortController.signal);
      const normalizedReport = normalizeRangeReport(responseData);
      if (!isValidRangeReport(normalizedReport, readingSlots)) {
        throw new ApiRequestError(reportLoadErrorMessage, { retryable: false });
      }
      setRangeReportState({ status: 'success', report: normalizedReport, error: '', retryable: false });
    } catch (error) {
      if (error.name === 'AbortError') return;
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

  function handleReportsRetry() {
    setReportRetryCount((currentCount) => currentCount + 1);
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
        <ReportCard id="daily-report" title="Daily Report" description={formatShortDate(selectedDate)} report={reportData.daily || emptyReport} readings={reportData.daily?.readings || []} showDailyList loading={reportRequestState.loading} error={reportRequestState.error} onRetry={reportRequestState.retryable ? handleReportsRetry : undefined} />
        <ReportCard id="month-to-date-report" title="Month-to-date Report" description={formatMonthToDateRange(selectedDate)} report={reportData.monthToDate || emptyReport} readings={reportData.monthToDateReadings} loading={reportRequestState.loading} error={reportRequestState.error} onRetry={reportRequestState.retryable ? handleReportsRetry : undefined}>
          <MonthToDateChart readings={reportData.monthToDateReadings} selectedDate={selectedDate} />
        </ReportCard>
        <ReportCard id="monthly-report" title="Previous Month" description={getMonthRange(previousMonthValue)} report={reportData.previousMonth || emptyReport} loading={reportRequestState.loading} error={reportRequestState.error} onRetry={reportRequestState.retryable ? handleReportsRetry : undefined} />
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
