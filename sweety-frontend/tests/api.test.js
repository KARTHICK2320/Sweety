import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiRequestError, expiredSessionMessage, getJson, serverUnavailableMessage } from '../src/services/api.js';

function createJsonResponse({ status = 200, ok = true, contentType = 'application/json', body = {} } = {}) {
  return {
    status,
    ok,
    headers: { get: (headerName) => headerName === 'content-type' ? contentType : null },
    json: async () => body,
  };
}

test('reads JSON only when the response is successful and JSON content is returned', async () => {
  const report = { count: 0, readings: [] };
  const result = await getJson('/reports/range', {}, async () => createJsonResponse({ body: report }));
  assert.deepEqual(result, report);
});

test('uses the friendly retry error for network failures and non-JSON responses', async () => {
  await assert.rejects(
    getJson('/reports/range', {}, async () => { throw new Error('network detail'); }),
    (error) => error.message === serverUnavailableMessage && error.retryable,
  );
  await assert.rejects(
    getJson('/reports/range', {}, async () => createJsonResponse({ contentType: 'text/html' })),
    (error) => error.message === serverUnavailableMessage && error.retryable,
  );
});

test('uses JSON error messages and the exact expired-session response', async () => {
  await assert.rejects(
    getJson('/reports/range', {}, async () => createJsonResponse({ status: 400, ok: false, body: { message: 'Invalid range.' } })),
    (error) => error.message === 'Invalid range.' && error.status === 400,
  );
  await assert.rejects(
    getJson('/reports/range', {}, async () => createJsonResponse({ status: 401, ok: false, body: { message: 'Other message' } })),
    (error) => error instanceof ApiRequestError && error.message === expiredSessionMessage && error.status === 401,
  );
});
