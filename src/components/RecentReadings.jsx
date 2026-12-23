// This is the Recent Readings panel on the dashboard.
import { Coffee, Moon, Sun, Utensils } from 'lucide-react';
import { Link } from 'react-router-dom';

const slotIcons = {
  'Morning (fasting)': Sun,
  'After breakfast': Coffee,
  'After lunch': Utensils,
  'After dinner': Moon,
};

export default function RecentReadings({ readings }) {
  return (
    <section className="recent-readings-panel">
      <div className="dashboard-card-heading recent-readings-heading">
        <div><h2>Recent Readings</h2><p>Readings recorded for the selected date</p></div>
        <Link to="/reports#daily-report">View All <span aria-hidden="true">→</span></Link>
      </div>
      {readings.length ? (
        <div className="recent-readings-list">
          {readings.slice(0, 3).map((reading) => {
            const SlotIcon = slotIcons[reading.slot];
            return <div className="recent-reading-row" key={reading.id}><span className="recent-reading-icon"><SlotIcon size={18} aria-hidden="true" /></span><span className="recent-reading-slot">{reading.slot}</span><strong>{reading.value} mg/dl</strong></div>;
          })}
        </div>
      ) : <p className="summary-empty-state">No readings for this period.</p>}
    </section>
  );
}
