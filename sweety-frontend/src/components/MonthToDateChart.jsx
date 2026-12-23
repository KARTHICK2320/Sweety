// This chart displays each reading in the selected month-to-date period.
import { sortReportReadings } from '../data/reportRange.js';
import { readingSlots } from '../data/mockReadings.js';

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const chartViewBox = { width: 740, height: 340 };
const chartPlot = { left: 70, right: 22, top: 20, bottom: 58 };

function getAxisScale(readings) {
  const values = readings.map(({ value }) => Number(value));
  const minimumValue = Math.min(...values);
  const maximumValue = Math.max(...values);
  const valueRange = maximumValue - minimumValue;
  const step = valueRange <= 80 ? 20 : valueRange <= 160 ? 40 : valueRange <= 320 ? 80 : 100;
  const minimumTick = Math.max(0, Math.floor(minimumValue / step) * step - step);
  const maximumTick = Math.ceil(maximumValue / step) * step;
  const adjustedMaximumTick = maximumTick > minimumTick ? maximumTick : minimumTick + step * 4;
  const tickCount = Math.round((adjustedMaximumTick - minimumTick) / step) + 1;
  return { minimumTick, maximumTick: adjustedMaximumTick, step, tickCount };
}

function getDateTicks(daysInPeriod) {
  return [...new Set([1, Math.max(1, Math.round(daysInPeriod / 3)), Math.max(1, Math.round((daysInPeriod * 2) / 3)), daysInPeriod])].sort((first, second) => first - second);
}

function formatReadingDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return `${day} ${monthNames[month - 1]} ${year}`;
}

export default function MonthToDateChart({ readings, selectedDate }) {
  const orderedReadings = sortReportReadings(readings, readingSlots);
  if (!orderedReadings.length) return null;

  const [year, month, selectedDay] = selectedDate.split('-').map(Number);
  const daysInPeriod = selectedDay;
  const plotWidth = chartViewBox.width - chartPlot.left - chartPlot.right;
  const plotHeight = chartViewBox.height - chartPlot.top - chartPlot.bottom;
  const axisScale = getAxisScale(orderedReadings);

  function getXPosition(dateString) {
    const readingDay = Number(dateString.slice(8, 10));
    return chartPlot.left + ((readingDay - 1) / Math.max(daysInPeriod - 1, 1)) * plotWidth;
  }

  function getYPosition(value) {
    const valueRatio = (Number(value) - axisScale.minimumTick) / (axisScale.maximumTick - axisScale.minimumTick);
    return chartPlot.top + plotHeight - valueRatio * plotHeight;
  }

  const chartPoints = orderedReadings.map((reading) => ({
    ...reading,
    x: getXPosition(reading.date),
    y: getYPosition(reading.value),
  }));
  const chartLine = chartPoints.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
  const dateTicks = getDateTicks(daysInPeriod);

  return (
    <div className="month-to-date-chart">
      <svg className="month-to-date-chart-graphic" viewBox={`0 0 ${chartViewBox.width} ${chartViewBox.height}`} role="img" aria-labelledby="month-to-date-chart-title month-to-date-chart-description">
        <title id="month-to-date-chart-title">Month-to-date glucose readings</title>
        <desc id="month-to-date-chart-description">A line chart of {orderedReadings.length} glucose readings from 1 {monthNames[month - 1]} through {selectedDay} {monthNames[month - 1]} {year}. Each point represents one reading, ordered by date and time slot.</desc>

        {Array.from({ length: axisScale.tickCount }, (_, index) => {
          const tickValue = axisScale.minimumTick + index * axisScale.step;
          const yPosition = getYPosition(tickValue);
          return <g className="month-to-date-chart-y-tick" key={tickValue}><line x1={chartPlot.left} y1={yPosition} x2={chartViewBox.width - chartPlot.right} y2={yPosition} /><text x={chartPlot.left - 12} y={yPosition + 5} textAnchor="end">{tickValue}</text></g>;
        })}

        {dateTicks.map((day) => {
          const xPosition = chartPlot.left + ((day - 1) / Math.max(daysInPeriod - 1, 1)) * plotWidth;
          return <g className="month-to-date-chart-x-tick" key={day}><line x1={xPosition} y1={chartPlot.top} x2={xPosition} y2={chartViewBox.height - chartPlot.bottom} /><text x={xPosition} y={chartViewBox.height - 22} textAnchor="middle">{day} {monthNames[month - 1]}</text></g>;
        })}

        <text className="month-to-date-chart-axis-label" transform={`translate(19 ${chartViewBox.height / 2}) rotate(-90)`} textAnchor="middle">Glucose Value (mg/dl)</text>
        <path className="month-to-date-chart-line" d={chartLine} />
        {chartPoints.map((reading) => <circle className="month-to-date-chart-point" key={reading.id} cx={reading.x} cy={reading.y} r="5"><title>{formatReadingDate(reading.date)}, {reading.slot}: {reading.value} mg/dl</title></circle>)}
      </svg>
      <p className="month-to-date-chart-count">{orderedReadings.length} {orderedReadings.length === 1 ? 'reading' : 'readings'}</p>
    </div>
  );
}
