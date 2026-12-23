// This is one report panel with statistics and its optional reading list.
import { Activity, ArrowDown, ArrowUp, Hash } from 'lucide-react';

const reportMetrics = [
  { key: 'highest', label: 'Highest', icon: ArrowUp, unit: 'mg/dl' },
  { key: 'lowest', label: 'Lowest', icon: ArrowDown, unit: 'mg/dl' },
  { key: 'average', label: 'Average', icon: Activity, unit: 'mg/dl' },
  { key: 'count', label: 'Number of readings', icon: Hash, unit: '' },
];

export default function ReportCard({ id, title, description, report, readings, showDailyList = false }) {
  return <section className="report-section" id={id}><div className="report-section-heading"><div><h2>{title}</h2><p>{description}</p></div><span className="report-count">{report.count} {report.count === 1 ? 'reading' : 'readings'}</span></div>{report.count ? <><div className="report-metrics">{reportMetrics.map(({ key, label, icon: Icon, unit }) => <article className="metric-card" key={key}><div className="metric-label"><Icon size={16} aria-hidden="true" /> {label}</div><div className="metric-value">{key === 'average' ? report.average.toFixed(1) : report[key]}{unit && <span>{unit}</span>}</div></article>)}</div>{showDailyList && <div className="daily-report-list"><h3>Daily readings</h3>{readings.map((reading) => <div className="daily-report-row" key={reading.id}><span>{reading.slot}</span><strong>{reading.value} mg/dl</strong></div>)}</div>}</> : <div className="empty-state compact-empty"><Activity size={25} aria-hidden="true" /><h3>No readings for this period.</h3></div>}</section>;
}
