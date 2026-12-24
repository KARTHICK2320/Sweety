import { afterEach, describe, expect, it, vi } from 'vitest';
import { createReading, getReadings, storeAuthSession } from '../src/services/api.js';

function createJsonResponse(body, { status = 200 } = {}) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: () => 'application/json' },
    json: async () => body,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

describe('authenticated API requests', () => {
  it('attaches the stored bearer token and maps the API slot value to a frontend label', async () => {
    storeAuthSession('session-token', { id: 8, name: 'Asha', email: 'asha@example.com' });
    const fetchMock = vi.fn().mockResolvedValue(createJsonResponse([
      { id: 18, date: '2026-12-24', slot: 2, value: '135' },
    ]));
    vi.stubGlobal('fetch', fetchMock);

    const readings = await getReadings({ date: '2026-12-24' });

    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:3000/readings?date=2026-12-24');
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer session-token');
    expect(readings).toEqual([{ id: 18, date: '2026-12-24', slot: 'After lunch', value: 135 }]);
  });

  it('sends the backend slot label and numeric glucose value when adding a reading', async () => {
    const fetchMock = vi.fn().mockResolvedValue(createJsonResponse({ id: 19, date: '2026-12-24', slot: 'After dinner', value: 160 }, { status: 201 }));
    storeAuthSession('session-token', { id: 8, name: 'Asha', email: 'asha@example.com' });
    vi.stubGlobal('fetch', fetchMock);

    await createReading({ date: '2026-12-24', slot: 'After dinner', value: 160 });

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ date: '2026-12-24', slot: 'After dinner', value: 160 });
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer session-token');
  });
});
