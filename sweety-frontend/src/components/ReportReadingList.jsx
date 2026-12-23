// This list presents readings within a report, with optional dates and expansion.
import { useEffect, useState } from 'react';

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatReadingDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return `${day} ${monthNames[month - 1]} ${year}`;
}

export default function ReportReadingList({ readings, title = 'Daily readings', showDates = false, expandable = false }) {
  const [showAllReadings, setShowAllReadings] = useState(false);

  useEffect(() => {
    setShowAllReadings(false);
  }, [readings]);

  const visibleReadings = expandable && !showAllReadings ? readings.slice(0, 20) : readings;

  return (
    <div className="daily-report-list">
      <h3>{title}</h3>
      <div className="report-reading-list" aria-label={title}>
        {visibleReadings.map((reading) => (
          <div className="daily-report-row" key={reading.id}>
            <span className="report-reading-description">{showDates && <span>{formatReadingDate(reading.date)} · </span>}{reading.slot}</span>
            <strong>{reading.value} mg/dl</strong>
          </div>
        ))}
      </div>
      {expandable && !showAllReadings && readings.length > 20 && <button className="secondary-button report-show-more" type="button" onClick={() => setShowAllReadings(true)}>Show more</button>}
    </div>
  );
}
