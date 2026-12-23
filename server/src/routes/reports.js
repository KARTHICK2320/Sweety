import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getInclusiveDays, getReportDateRanges, getTodayInTimeZone, isValidDateString } from '../utils/dateRanges.js';
import { ApiError } from '../utils/errors.js';
import { readingSlots, validateReportDate } from '../utils/validation.js';

function serializeReading(reading) {
  return { id: reading.id, date: reading.date, slot: readingSlots[reading.slot], value: Number(reading.value) };
}

async function getSummary(pool, userId, fromDate, toDate) {
  const result = await pool.query(
    `SELECT MAX(value)::int AS highest,
            MIN(value)::int AS lowest,
            ROUND(AVG(value)::numeric, 1)::double precision AS average,
            COUNT(*)::int AS count
       FROM readings
      WHERE user_id = $1 AND reading_date >= $2 AND reading_date <= $3`,
    [userId, fromDate, toDate],
  );
  return result.rows[0];
}

async function getReadings(pool, userId, fromDate, toDate) {
  const result = await pool.query(
    `SELECT id, reading_date AS date, slot, value
       FROM readings
      WHERE user_id = $1 AND reading_date >= $2 AND reading_date <= $3
      ORDER BY reading_date ASC, slot ASC, id ASC`,
    [userId, fromDate, toDate],
  );
  return result.rows.map(serializeReading);
}

export function createReportsRouter(pool) {
  const router = express.Router();
  router.use(requireAuth);

  router.get('/', async (request, response) => {
    const selectedDate = request.query.date ?? getTodayInTimeZone();
    const dateError = validateReportDate(selectedDate, getTodayInTimeZone());
    if (dateError) throw new ApiError(400, dateError);

    const dateRanges = getReportDateRanges(selectedDate);
    const [daily, monthToDate, previousMonth] = await Promise.all([
      getSummary(pool, request.user.id, dateRanges.daily.from, dateRanges.daily.to),
      getSummary(pool, request.user.id, dateRanges.monthToDate.from, dateRanges.monthToDate.to),
      getSummary(pool, request.user.id, dateRanges.previousMonth.from, dateRanges.previousMonth.to),
    ]);
    daily.readings = await getReadings(pool, request.user.id, dateRanges.daily.from, dateRanges.daily.to);
    return response.json({ daily, monthToDate, previousMonth });
  });

  router.get('/range', async (request, response) => {
    const { from, to } = request.query;
    if (!isValidDateString(from) || !isValidDateString(to)) {
      throw new ApiError(400, 'Please choose both a start and an end date.');
    }
    if (from > to) throw new ApiError(400, 'Start date must be on or before the end date.');
    if (to > getTodayInTimeZone()) throw new ApiError(400, 'End date cannot be in the future.');
    if (getInclusiveDays(from, to) > 366) throw new ApiError(400, 'Please choose a range of 366 days or less.');

    const [summary, readings] = await Promise.all([
      getSummary(pool, request.user.id, from, to),
      getReadings(pool, request.user.id, from, to),
    ]);
    return response.json({ from, to, ...summary, readings });
  });

  return router;
}
