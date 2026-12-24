import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Reports from '../src/pages/Reports.jsx';
import { getTodayDateInIndia } from '../src/data/readingData.js';
import { ApiRequestError } from '../src/services/api.js';

const api = vi.hoisted(() => ({
  getReports: vi.fn(),
  getReadings: vi.fn(),
  getRangeReport: vi.fn(),
}));

vi.mock('../src/services/api.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getReports: api.getReports,
  getReadings: api.getReadings,
  getRangeReport: api.getRangeReport,
}));

const today = getTodayDateInIndia();
const monthStart = `${today.slice(0, 7)}-01`;

function renderReports() {
  return render(
    <MemoryRouter initialEntries={['/reports']}>
      <Routes>
        <Route path="/reports" element={<Reports />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Reports page API integration', () => {
  it('loads and renders Daily, Month-to-date, and Previous Month reports from the API', async () => {
    api.getReports.mockResolvedValue({
      daily: {
        highest: 152,
        lowest: 98,
        average: 125.0,
        count: 2,
        readings: [
          { id: 1, date: today, slot: 'Morning (fasting)', value: 98 },
          { id: 2, date: today, slot: 'After lunch', value: 152 },
        ],
      },
      monthToDate: { highest: 170, lowest: 90, average: 130.5, count: 4 },
      previousMonth: { highest: 164, lowest: 88, average: 121.2, count: 6 },
    });
    api.getReadings.mockResolvedValue([
      { id: 1, date: today, slot: 'Morning (fasting)', value: 98 },
      { id: 2, date: today, slot: 'After lunch', value: 152 },
    ]);

    const { container } = renderReports();

    const dailySection = container.querySelector('#daily-report');
    expect(await within(dailySection).findByText('152')).toBeInTheDocument();
    expect(within(dailySection).getByText('98')).toBeInTheDocument();
    expect(within(dailySection).getByText('125.0')).toBeInTheDocument();
    expect(within(dailySection).getByText('2')).toBeInTheDocument();
    expect(within(dailySection).getByText('Highest')).toBeInTheDocument();
    expect(within(dailySection).getByText('Lowest')).toBeInTheDocument();
    expect(within(dailySection).getByText('Average')).toBeInTheDocument();
    expect(within(dailySection).getByText('Number of readings')).toBeInTheDocument();
    expect(within(dailySection).getByText('Morning (fasting)')).toBeInTheDocument();
    expect(within(dailySection).getByText('After lunch')).toBeInTheDocument();

    const monthToDateSection = container.querySelector('#month-to-date-report');
    expect(within(monthToDateSection).getByText('170')).toBeInTheDocument();
    expect(within(monthToDateSection).getByText('90')).toBeInTheDocument();
    expect(within(monthToDateSection).getByText('130.5')).toBeInTheDocument();
    expect(within(monthToDateSection).getByText('4')).toBeInTheDocument();
    expect(within(monthToDateSection).getByText('4 readings')).toBeInTheDocument();
    expect(within(monthToDateSection).getByText('Highest')).toBeInTheDocument();
    expect(within(monthToDateSection).getByText('Lowest')).toBeInTheDocument();
    expect(within(monthToDateSection).getByText('Average')).toBeInTheDocument();
    expect(within(monthToDateSection).getByText('Number of readings')).toBeInTheDocument();
    const mtdMetrics = monthToDateSection.querySelector('.report-metrics');
    const mtdChart = monthToDateSection.querySelector('.month-to-date-chart');
    expect(mtdMetrics).toBeInTheDocument();
    expect(mtdChart).toBeInTheDocument();
    expect(mtdMetrics.compareDocumentPosition(mtdChart) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const previousMonthSection = container.querySelector('#monthly-report');
    expect(within(previousMonthSection).getByText('164')).toBeInTheDocument();
    expect(within(previousMonthSection).getByText('88')).toBeInTheDocument();
    expect(within(previousMonthSection).getByText('121.2')).toBeInTheDocument();
    expect(within(previousMonthSection).getByText('6')).toBeInTheDocument();
    expect(within(previousMonthSection).getByText('Highest')).toBeInTheDocument();
    expect(within(previousMonthSection).getByText('Lowest')).toBeInTheDocument();
    expect(within(previousMonthSection).getByText('Average')).toBeInTheDocument();
    expect(within(previousMonthSection).getByText('Number of readings')).toBeInTheDocument();

    expect(api.getReports).toHaveBeenCalledWith(today, expect.any(AbortSignal));
    expect(api.getReadings).toHaveBeenCalledWith({ from: monthStart, to: today, signal: expect.any(AbortSignal) });
  });

  it('displays the empty state when Daily, Month-to-date, and Previous Month have no readings', async () => {
    const empty = { highest: null, lowest: null, average: null, count: 0 };
    api.getReports.mockResolvedValue({
      daily: { ...empty, readings: [] },
      monthToDate: empty,
      previousMonth: empty,
    });
    api.getReadings.mockResolvedValue([]);

    const { container } = renderReports();

    for (const selector of ['#daily-report', '#month-to-date-report', '#monthly-report']) {
      const section = container.querySelector(selector);
      expect(await within(section).findByText('No readings for this period.')).toBeInTheDocument();
      expect(section.querySelector('.report-metrics')).not.toBeInTheDocument();
      expect(section.querySelector('.month-to-date-chart')).not.toBeInTheDocument();
    }
  });

  it('shows the server error and Retry button when reports fail to load', async () => {
    api.getReports.mockRejectedValue(new ApiRequestError("We couldn't reach the server. Please check that the backend is running and try again.", { retryable: true }));
    api.getReadings.mockResolvedValue([]);

    renderReports();

    const alerts = await screen.findAllByRole('alert');
    expect(alerts[0]).toHaveTextContent("We couldn't reach the server. Please check that the backend is running and try again.");
    expect(screen.getAllByRole('button', { name: 'Retry' }).length).toBeGreaterThan(0);
  });
});
