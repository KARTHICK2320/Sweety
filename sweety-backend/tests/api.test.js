import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db.js';
import { addDays, getTodayInTimeZone } from '../src/utils/dateRanges.js';

let pool;
let app;
let testEmailNumber = 0;
const describeWithDatabase = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeWithDatabase('API integration tests (PostgreSQL)', () => {
beforeAll(async () => {
  pool = createPool(process.env.TEST_DATABASE_URL);
  const schemaPath = fileURLToPath(new URL('../db/schema.sql', import.meta.url));
  await pool.query(await readFile(schemaPath, 'utf8'));
  app = createApp({ pool });
});

beforeEach(async () => {
  await pool.query('TRUNCATE readings, users RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  if (pool) await pool.end();
});

async function registerUser({ name = 'Test user', email, password = 'password123' } = {}) {
  testEmailNumber += 1;
  const userEmail = email || `test-user-${testEmailNumber}@example.com`;
  const response = await request(app).post('/auth/register').send({ name, email: userEmail, password });
  return { response, email: userEmail };
}

async function createAuthorizedUser() {
  const { response, email } = await registerUser();
  return { token: response.body.token, user: response.body.user, email };
}

function authorized(token) {
  return { Authorization: `Bearer ${token}` };
}

function readingPayload(overrides = {}) {
  return { date: getTodayInTimeZone(), slot: 'Morning (fasting)', value: 120, ...overrides };
}

async function addReading(token, overrides = {}) {
  return request(app).post('/readings').set(authorized(token)).send(readingPayload(overrides));
}

describe('authentication', () => {
  test('registers a user with a bcrypt hash and returns a safe public user', async () => {
    const { response, email } = await registerUser({ name: 'New user' });
    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({ name: 'New user', email });
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body).not.toHaveProperty('password_hash');

    const userRow = await pool.query('SELECT password_hash FROM users WHERE email = $1', [email]);
    expect(userRow.rows[0].password_hash).not.toBe('password123');
    const bcrypt = await import('bcryptjs');
    await expect(bcrypt.default.compare('password123', userRow.rows[0].password_hash)).resolves.toBe(true);
  });

  test('returns 409 for a duplicate email', async () => {
    const { email } = await registerUser();
    const duplicateResponse = await request(app).post('/auth/register').send({ name: 'Another', email, password: 'password123' });
    expect(duplicateResponse.status).toBe(409);
    expect(duplicateResponse.body).toEqual({ message: 'This email is already registered. Log in instead.' });
  });

  test('logs in with the correct password and uses one message for wrong credentials', async () => {
    const { email } = await registerUser({ name: 'Login user' });
    const successResponse = await request(app).post('/auth/login').send({ email, password: 'password123' });
    expect(successResponse.status).toBe(200);
    expect(successResponse.body.user).toMatchObject({ name: 'Login user', email });
    expect(successResponse.body.token).toEqual(expect.any(String));

    const wrongPasswordResponse = await request(app).post('/auth/login').send({ email, password: 'wrong-password' });
    const unknownUserResponse = await request(app).post('/auth/login').send({ email: 'missing@example.com', password: 'wrong-password' });
    expect(wrongPasswordResponse.status).toBe(401);
    expect(wrongPasswordResponse.body.message).toBe('Invalid email or password.');
    expect(unknownUserResponse.body.message).toBe('Invalid email or password.');
  });
});

describe('reading validation and CRUD', () => {
  test.each([
    ['', 'Please enter a glucose value.'],
    ['   ', 'Please enter a glucose value.'],
    ['abc', 'Value must be between 40 and 600 mg/dl.'],
    [39, 'Value must be between 40 and 600 mg/dl.'],
    [601, 'Value must be between 40 and 600 mg/dl.'],
    [120.5, 'Value must be between 40 and 600 mg/dl.'],
  ])('rejects glucose value %s with its specified validation message', async (value, message) => {
    const { token } = await createAuthorizedUser();
    const response = await addReading(token, { value });
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message });
  });

  test.each([40, 600])('accepts glucose boundary value %s', async (value) => {
    const { token } = await createAuthorizedUser();
    const response = await addReading(token, { value });
    expect(response.status).toBe(201);
    expect(response.body.value).toBe(value);
  });

  test('rejects a future reading date and accepts today in APP_TIMEZONE', async () => {
    const { token } = await createAuthorizedUser();
    const futureResponse = await addReading(token, { date: addDays(getTodayInTimeZone(), 1) });
    expect(futureResponse.status).toBe(400);
    expect(futureResponse.body.message).toBe('Date cannot be in the future.');

    const todayResponse = await addReading(token);
    expect(todayResponse.status).toBe(201);
    expect(todayResponse.body.date).toBe(getTodayInTimeZone());
  });

  test('rejects duplicate slots and reports the daily limit before duplicate slots', async () => {
    const { token } = await createAuthorizedUser();
    await addReading(token, { slot: 'Morning (fasting)' });
    const duplicateResponse = await addReading(token, { slot: 'Morning (fasting)' });
    expect(duplicateResponse.body.message).toBe('You already have a Morning (fasting) reading for this date.');

    await addReading(token, { slot: 'After breakfast' });
    await addReading(token, { slot: 'After lunch' });
    await addReading(token, { slot: 'After dinner' });
    const fifthResponse = await addReading(token, { slot: 'Morning (fasting)' });
    expect(fifthResponse.body.message).toBe('You can add only 4 readings per day.');
  });

  test('allows editing a reading without changing its slot and rejects moving it into an occupied slot', async () => {
    const { token } = await createAuthorizedUser();
    const firstReading = await addReading(token, { slot: 'Morning (fasting)', value: 100 });
    const secondReading = await addReading(token, { slot: 'After lunch', value: 120 });

    const sameSlotEdit = await request(app).put(`/readings/${firstReading.body.id}`).set(authorized(token)).send({ ...readingPayload({ value: 130 }), slot: 'Morning (fasting)' });
    expect(sameSlotEdit.status).toBe(200);
    expect(sameSlotEdit.body.value).toBe(130);

    const occupiedSlotEdit = await request(app).put(`/readings/${firstReading.body.id}`).set(authorized(token)).send({ ...readingPayload({ value: 130 }), slot: 'After lunch' });
    expect(occupiedSlotEdit.status).toBe(400);
    expect(occupiedSlotEdit.body.message).toBe('You already have an After lunch reading for this date.');
    expect(secondReading.status).toBe(201);
  });

  test('returns 404 when another user tries to update or delete a reading', async () => {
    const firstUser = await createAuthorizedUser();
    const firstReading = await addReading(firstUser.token);
    const secondUser = await createAuthorizedUser();

    const updateResponse = await request(app).put(`/readings/${firstReading.body.id}`).set(authorized(secondUser.token)).send(readingPayload({ value: 125 }));
    const deleteResponse = await request(app).delete(`/readings/${firstReading.body.id}`).set(authorized(secondUser.token));
    expect(updateResponse.status).toBe(404);
    expect(deleteResponse.status).toBe(404);
  });
});

describe('GET /readings pagination', () => {
  async function createPaginationDataset(token) {
    const today = getTodayInTimeZone();
    const dataset = [
      { date: today, slot: 'After dinner', value: 130 },
      { date: today, slot: 'Morning (fasting)', value: 110 },
      { date: addDays(today, -1), slot: 'After lunch', value: 140 },
      { date: addDays(today, -1), slot: 'After breakfast', value: 125 },
      { date: addDays(today, -2), slot: 'Morning (fasting)', value: 115 },
    ];
    for (const payload of dataset) await addReading(token, payload);
    return dataset;
  }

  test('no pagination query returns the legacy plain array, and pages are stable and non-overlapping', async () => {
    const { token } = await createAuthorizedUser();
    await createPaginationDataset(token);
    const legacyResponse = await request(app).get('/readings').set(authorized(token));
    expect(Array.isArray(legacyResponse.body)).toBe(true);
    expect(legacyResponse.body).toHaveLength(5);
    expect(legacyResponse.body.slice(0, 2).map(({ slot }) => slot)).toEqual(['Morning (fasting)', 'After dinner']);

    const firstPage = await request(app).get('/readings?page=1&limit=3').set(authorized(token));
    const secondPage = await request(app).get('/readings?page=2&limit=3').set(authorized(token));
    expect(firstPage.body).toMatchObject({ page: 1, limit: 3, total: 5, totalPages: 2 });
    expect(secondPage.body).toMatchObject({ page: 2, limit: 3, total: 5, totalPages: 2 });
    const firstPageIds = firstPage.body.data.map(({ id }) => id);
    const secondPageIds = secondPage.body.data.map(({ id }) => id);
    expect(firstPageIds.some((id) => secondPageIds.includes(id))).toBe(false);
    expect([...firstPageIds, ...secondPageIds].sort((first, second) => first - second))
      .toEqual(legacyResponse.body.map(({ id }) => id).sort((first, second) => first - second));
  });

  test.each([
    [{ limit: '0' }],
    [{ limit: '101' }],
    [{ page: '0' }],
    [{ page: 'abc' }],
  ])('rejects invalid pagination %j', async (query) => {
    const { token } = await createAuthorizedUser();
    const response = await request(app).get('/readings').query(query).set(authorized(token));
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: 'page must be a whole number of 1 or more and limit between 1 and 100.' });
  });

  test('returns an empty page but the correct total beyond the last page', async () => {
    const { token } = await createAuthorizedUser();
    await createPaginationDataset(token);
    const response = await request(app).get('/readings?page=6&limit=1').set(authorized(token));
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [], page: 6, limit: 1, total: 5, totalPages: 5 });
  });

  test('applies date, from, and to filters together with pagination', async () => {
    const { token } = await createAuthorizedUser();
    const today = getTodayInTimeZone();
    await createPaginationDataset(token);
    const response = await request(app).get('/readings').query({ date: today, from: addDays(today, -5), to: today, page: '1', limit: '1' }).set(authorized(token));
    expect(response.body).toMatchObject({ total: 2, totalPages: 2, page: 1, limit: 1 });
    expect(response.body.data[0].date).toBe(today);
  });

  test("doesn't count or return another user's readings", async () => {
    const firstUser = await createAuthorizedUser();
    const secondUser = await createAuthorizedUser();
    await addReading(firstUser.token, { slot: 'Morning (fasting)' });
    await addReading(firstUser.token, { slot: 'After breakfast' });
    await addReading(secondUser.token, { slot: 'After dinner', value: 160 });

    const unpaginated = await request(app).get('/readings').set(authorized(secondUser.token));
    const paginated = await request(app).get('/readings?page=1&limit=10').set(authorized(secondUser.token));
    expect(unpaginated.body).toHaveLength(1);
    expect(unpaginated.body[0].slot).toBe('After dinner');
    expect(paginated.body.total).toBe(1);
    expect(paginated.body.data).toHaveLength(1);
  });
});

describe('reports and errors', () => {
  test('returns report totals, one-decimal average, and null statistics for empty periods', async () => {
    const { token } = await createAuthorizedUser();
    const today = getTodayInTimeZone();
    await addReading(token, { slot: 'Morning (fasting)', value: 100 });
    await addReading(token, { slot: 'After breakfast', value: 101 });
    await addReading(token, { slot: 'After lunch', value: 104 });

    const response = await request(app).get('/reports').query({ date: today }).set(authorized(token));
    expect(response.body.daily).toMatchObject({ highest: 104, lowest: 100, average: 101.7, count: 3 });
    expect(response.body.daily.readings.map(({ slot }) => slot)).toEqual(['Morning (fasting)', 'After breakfast', 'After lunch']);
    expect(response.body.monthToDate).toMatchObject({ count: 3, average: 101.7 });
    expect(response.body.previousMonth).toEqual({ highest: null, lowest: null, average: null, count: 0 });
  });

  test('returns custom range readings on inclusive month and year boundaries', async () => {
    const { token } = await createAuthorizedUser();
    await addReading(token, { date: '2024-12-31', slot: 'Morning (fasting)', value: 100 });
    await addReading(token, { date: '2025-01-01', slot: 'After breakfast', value: 103 });
    const response = await request(app).get('/reports/range?from=2024-12-31&to=2025-01-01').set(authorized(token));
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ from: '2024-12-31', to: '2025-01-01', highest: 103, lowest: 100, average: 101.5, count: 2 });
    expect(response.body.readings.map(({ date }) => date)).toEqual(['2024-12-31', '2025-01-01']);
  });

  test.each([
    [{}, 'Please choose both a start and an end date.'],
    [{ from: '2026-02-30', to: '2026-03-01' }, 'Please choose both a start and an end date.'],
    [{ from: '2026-03-02', to: '2026-03-01' }, 'Start date must be on or before the end date.'],
  ])('validates custom range %j', async (range, message) => {
    const { token } = await createAuthorizedUser();
    const response = await request(app).get('/reports/range').query(range).set(authorized(token));
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message });
  });

  test('rejects future and over-366-day custom ranges in the specified order', async () => {
    const { token } = await createAuthorizedUser();
    const today = getTodayInTimeZone();
    const futureResponse = await request(app).get('/reports/range').query({ from: today, to: addDays(today, 1) }).set(authorized(token));
    expect(futureResponse.body.message).toBe('End date cannot be in the future.');

    const tooLongResponse = await request(app).get('/reports/range').query({ from: addDays(today, -366), to: today }).set(authorized(token));
    expect(tooLongResponse.body.message).toBe('Please choose a range of 366 days or less.');
  });

  test('returns a valid empty custom range report and excludes another user', async () => {
    const firstUser = await createAuthorizedUser();
    const secondUser = await createAuthorizedUser();
    const from = addDays(getTodayInTimeZone(), -2);
    const to = getTodayInTimeZone();
    await addReading(firstUser.token, { date: from, value: 140 });
    await addReading(secondUser.token, { date: from, value: 110 });

    const firstUserResponse = await request(app).get('/reports/range').query({ from, to }).set(authorized(firstUser.token));
    const secondUserResponse = await request(app).get('/reports/range').query({ from, to }).set(authorized(secondUser.token));
    const emptyResponse = await request(app).get('/reports/range').query({ from: addDays(to, -10), to }).set(authorized((await registerUser()).response.body.token));
    expect(firstUserResponse.body).toMatchObject({ count: 1, highest: 140, readings: [{ value: 140 }] });
    expect(secondUserResponse.body).toMatchObject({ count: 1, highest: 110, readings: [{ value: 110 }] });
    expect(emptyResponse.body).toMatchObject({ count: 0, highest: null, lowest: null, average: null, readings: [] });
  });

  test('returns JSON 401 for protected requests and JSON 404 for unknown routes', async () => {
    const noTokenResponse = await request(app).get('/readings');
    const badTokenResponse = await request(app).get('/reports').set('Authorization', 'Bearer invalid-token');
    const unknownRouteResponse = await request(app).get('/not-a-route');
    expect(noTokenResponse.status).toBe(401);
    expect(badTokenResponse.status).toBe(401);
    expect(noTokenResponse.headers['content-type']).toMatch(/application\/json/);
    expect(unknownRouteResponse.status).toBe(404);
    expect(unknownRouteResponse.body).toEqual({ message: 'Route not found.' });
  });
});

});
