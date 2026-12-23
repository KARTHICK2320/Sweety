// This is the Today's Tracker panel with the reading count and progress bar.
import { useEffect, useState } from 'react';
import { calculateReadingProgress } from '../data/mockReadings.js';

export default function ReadingProgress({ readingCount, title }) {
  const progressPercentage = calculateReadingProgress(readingCount);
  const [displayPercentage, setDisplayPercentage] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayPercentage(progressPercentage);
      return undefined;
    }

    const animationStart = performance.now();
    let animationFrameId;

    function updatePercentage(currentTime) {
      const animationProgress = Math.min((currentTime - animationStart) / 360, 1);
      setDisplayPercentage(Math.round(progressPercentage * animationProgress));
      if (animationProgress < 1) animationFrameId = window.requestAnimationFrame(updatePercentage);
    }

    animationFrameId = window.requestAnimationFrame(updatePercentage);
    return () => window.cancelAnimationFrame(animationFrameId);
  }, [progressPercentage]);

  return (
    <section className="reading-progress-panel" aria-labelledby="today-tracker-title">
      <div className="reading-progress-copy">
        <div>
          <h2 id="today-tracker-title">{title}</h2>
          <p>{readingCount} of 4 readings recorded</p>
        </div>
        <strong className="reading-progress-percentage">{displayPercentage}%</strong>
      </div>
      <div className="reading-progress-track" role="progressbar" aria-label="Readings recorded today" aria-valuemin="0" aria-valuemax="4" aria-valuenow={readingCount} aria-valuetext={`${readingCount} of 4 readings, ${progressPercentage}%`}>
        <span key={progressPercentage} className="reading-progress-fill" style={{ width: `${progressPercentage}%` }} />
      </div>
    </section>
  );
}
