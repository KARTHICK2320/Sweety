import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getTodayInTimeZone, isValidDateString } from '../utils/dateRanges.js';
import { ApiError } from '../utils/errors.js';
import { parsePaginationParameters, readingSlots, validateReadingFields } from '../utils/validation.js';

function serializeReading(reading) {
  return {
    id: reading.id,
    date: reading.date,
    slot: typeof reading.slot === 'number' ? readingSlots[reading.slot] : reading.slot,
    value: Number(reading.value),
  };
}

function getReadingFilters(query) {
  const filters = [];
  const values = [];

  for (const filterName of ['date', 'from', 'to']) {
    const filterValue = query[filterName];
    if (filterValue === undefined) continue;
    if (!isValidDateString(filterValue)) throw new ApiError(400, `${filterName} must be a valid YYYY-MM-DD date.`);
    const comparison = filterName === 'date' ? '=' : filterName === 'from' ? '>=' : '<=';
    values.push(filterValue);
    filters.push(`reading_date ${comparison} $${values.length + 1}`);
  }

  if (query.from && query.to && query.from > query.to) {
    throw new ApiError(400, 'from must be on or before to.');
  }
  return { filters, values };
}

function addUserFilter(filters, values, userId) {
  return {
    whereClause: `user_id = $1${filters.length ? ` AND ${filters.join(' AND ')}` : ''}`,
    values: [userId, ...values],
  };
}

async function withUserTransaction(pool, userId, action) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const userResult = await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);
    if (!userResult.rowCount) throw new ApiError(401, 'Authentication required.');
    const result = await action(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function validateReadingForUser(client, userId, readingPayload, editingId = null) {
  const fieldResult = validateReadingFields(readingPayload, getTodayInTimeZone());
  if (fieldResult.error) throw new ApiError(400, fieldResult.error);
  const { date, slot, slotIndex, value } = fieldResult.value;

  const countResult = await client.query(
    'SELECT COUNT(*)::int AS count FROM readings WHERE user_id = $1 AND reading_date = $2 AND ($3::int IS NULL OR id <> $3)',
    [userId, date, editingId],
  );
  if (countResult.rows[0].count >= 4) throw new ApiError(400, 'You can add only 4 readings per day.');

  const duplicateResult = await client.query(
    'SELECT id FROM readings WHERE user_id = $1 AND reading_date = $2 AND slot = $3 AND ($4::int IS NULL OR id <> $4) LIMIT 1',
    [userId, date, slotIndex, editingId],
  );
  if (duplicateResult.rowCount) {
    const article = slot === 'Morning (fasting)' ? 'a' : 'an';
    throw new ApiError(400, `You already have ${article} ${slot} reading for this date.`);
  }
  return { date, slotIndex, value };
}

function isDuplicateReadingConstraint(error) {
  return error.code === '23505' && error.constraint === 'readings_user_date_slot_unique';
}

function getDuplicateSlotMessage(slotIndex) {
  const slot = readingSlots[slotIndex];
  const article = slot === 'Morning (fasting)' ? 'a' : 'an';
  return `You already have ${article} ${slot} reading for this date.`;
}

export function createReadingsRouter(pool) {
  const router = express.Router();
  router.use(requireAuth);

  router.get('/', async (request, response) => {
    const pagination = parsePaginationParameters(request.query);
    if (pagination.error) throw new ApiError(400, pagination.error);
    const { filters, values: filterValues } = getReadingFilters(request.query);
    const { whereClause, values } = addUserFilter(filters, filterValues, request.user.id);

    if (pagination.hasPagination) {
      const countResult = await pool.query(`SELECT COUNT(*)::int AS total FROM readings WHERE ${whereClause}`, values);
      const total = countResult.rows[0].total;
      const selectValues = [...values, pagination.limit, pagination.offset];
      const limitPosition = values.length + 1;
      const offsetPosition = values.length + 2;
      const readingsResult = await pool.query(
        `SELECT id, reading_date AS date, slot, value FROM readings WHERE ${whereClause} ORDER BY reading_date DESC, slot ASC, id ASC LIMIT $${limitPosition} OFFSET $${offsetPosition}`,
        selectValues,
      );
      return response.json({
        data: readingsResult.rows.map(serializeReading),
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit),
      });
    }

    const readingsResult = await pool.query(
      `SELECT id, reading_date AS date, slot, value FROM readings WHERE ${whereClause} ORDER BY reading_date DESC, slot ASC, id ASC`,
      values,
    );
    return response.json(readingsResult.rows.map(serializeReading));
  });

  router.post('/', async (request, response) => {
    const createdReading = await withUserTransaction(pool, request.user.id, async (client) => {
      const validatedReading = await validateReadingForUser(client, request.user.id, request.body);
      const insertResult = await client.query(
        'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4) RETURNING id, reading_date AS date, slot, value',
        [request.user.id, validatedReading.date, validatedReading.slotIndex, validatedReading.value],
      );
      return insertResult.rows[0];
    }).catch((error) => {
      if (isDuplicateReadingConstraint(error)) throw new ApiError(400, getDuplicateSlotMessage(readingSlots.indexOf(request.body?.slot)));
      throw error;
    });
    return response.status(201).json(serializeReading(createdReading));
  });

  router.put('/:id', async (request, response) => {
    const readingId = Number(request.params.id);
    if (!Number.isSafeInteger(readingId) || readingId < 1) throw new ApiError(404, 'Reading not found.');

    const updatedReading = await withUserTransaction(pool, request.user.id, async (client) => {
      const existingResult = await client.query('SELECT id FROM readings WHERE id = $1 AND user_id = $2', [readingId, request.user.id]);
      if (!existingResult.rowCount) throw new ApiError(404, 'Reading not found.');
      const validatedReading = await validateReadingForUser(client, request.user.id, request.body, readingId);
      const updateResult = await client.query(
        'UPDATE readings SET reading_date = $1, slot = $2, value = $3 WHERE id = $4 AND user_id = $5 RETURNING id, reading_date AS date, slot, value',
        [validatedReading.date, validatedReading.slotIndex, validatedReading.value, readingId, request.user.id],
      );
      return updateResult.rows[0];
    }).catch((error) => {
      if (isDuplicateReadingConstraint(error)) throw new ApiError(400, getDuplicateSlotMessage(readingSlots.indexOf(request.body?.slot)));
      throw error;
    });
    return response.json(serializeReading(updatedReading));
  });

  router.delete('/:id', async (request, response) => {
    const readingId = Number(request.params.id);
    if (!Number.isSafeInteger(readingId) || readingId < 1) throw new ApiError(404, 'Reading not found.');
    const result = await pool.query('DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id', [readingId, request.user.id]);
    if (!result.rowCount) throw new ApiError(404, 'Reading not found.');
    return response.status(204).send();
  });

  return router;
}
