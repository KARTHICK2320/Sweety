// This is one report panel with shared statistics and reading-list content.
import { Activity, ArrowDown, ArrowUp, Hash } from 'lucide-react';
import ReportReadingList from './ReportReadingList.jsx';

const reportMetrics = [
  { key: 'highest', label: 'Highest', icon: ArrowUp, unit: 'mg/dl' },
  { key: 'lowest', label: 'Lowest', icon: ArrowDown, unit: 'mg/dl' },
  { key: 'average', label: 'Average', icon: Activity, unit: 'mg/dl' },
  { key: 'count', label: 'Number of readings', icon: Hash, unit: '' },
];

export default function ReportCard({
  id,
  title,
  description,
  report,
  readings = [],
  showDailyList = false,
  headerContent,
  loading = false,
  error = '',
  onRetry,
  ready = true,
  hint = '',
  children,
  metricsLayout = 'grid',
  summaryContent,
  showCount = true,
}) {
  return (
    <section className="report-section" id={id}>
      <div className="report-section-heading">
        <div className="report-heading-copy">
          <h2>{title}</h2>
          <p>{description}</p>
          {headerContent}
        </div>
        {showCount && ready && !loading && !error && <span className="report-count">{report.count} {report.count === 1 ? 'reading' : 'readings'}</span>}
      </div>
      {loading ? <div className="report-loading" role="status" aria-live="polite">Loading report…</div>
        : error ? <div className="report-error-wrap"><p className="validation-error report-error" role="alert">{error}</p>{onRetry && <button className="secondary-button report-retry-button" type="button" onClick={onRetry}>Retry</button>}</div>
          : !ready ? <p className="report-initial-hint" role="status">{hint}</p>
            : report.count ? <>
              {summaryContent || <div className={`report-metrics${metricsLayout === 'row' ? ' report-metrics-row' : ''}`}>
                {reportMetrics.map(({ key, label, icon: Icon, unit }) => <article className="metric-card" key={key}><div className="metric-label"><Icon size={16} aria-hidden="true" /> {label}</div><div className="metric-value">{key === 'average' ? report.average.toFixed(1) : report[key]}{unit && <span>{unit}</span>}</div></article>)}
              </div>}
              {showDailyList && <ReportReadingList readings={readings} />}
              {children}
            </> : <div className="empty-state compact-empty"><Activity size={25} aria-hidden="true" /><h3>No readings for this period.</h3></div>}
    </section>
  );
}
