// This is the monthly reading progress panel on the dashboard.
import { ChartNoAxesColumn } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function MonthlyProgress({ readingCount, daysWithReadings, daysInPeriod }) {
  const progressPercentage = daysInPeriod ? Math.round((daysWithReadings / daysInPeriod) * 100) : 0;
  const [displayProgressPercentage, setDisplayProgressPercentage] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayProgressPercentage(progressPercentage);
      return undefined;
    }

    const animationFrameId = window.requestAnimationFrame(() => setDisplayProgressPercentage(progressPercentage));
    return () => window.cancelAnimationFrame(animationFrameId);
  }, [progressPercentage]);

  const ringStyle = { '--progress-percentage': `${displayProgressPercentage}%` };

  return (
    <section className="monthly-progress-panel">
      <div className="dashboard-card-heading">
        <span className="dashboard-card-icon"><ChartNoAxesColumn size={19} aria-hidden="true" /></span>
        <h2>This Month</h2>
      </div>
      <div className="monthly-progress-content">
        <div className="monthly-progress-ring" style={ringStyle} role="progressbar" aria-label="Days with readings this month" aria-valuemin="0" aria-valuemax={daysInPeriod} aria-valuenow={daysWithReadings} aria-valuetext={`${daysWithReadings} of ${daysInPeriod} days with readings, ${progressPercentage}%`}>
          <div className="monthly-progress-center"><strong>{progressPercentage}%</strong><span>{daysWithReadings} of {daysInPeriod} days</span></div>
        </div>
        <div className="monthly-progress-note"><span>Your log this month</span><strong>{readingCount} {readingCount === 1 ? 'reading' : 'readings'}</strong><span>across {daysWithReadings} {daysWithReadings === 1 ? 'day' : 'days'}</span></div>
      </div>
    </section>
  );
}
