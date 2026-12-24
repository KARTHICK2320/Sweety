import { readingSlots } from '../data/readingData.js';

export const reportLoadErrorMessage = "We couldn't load this report. Please try again.";
export const expiredSessionMessage = 'Your session has expired. Please log in again.';
export const serverUnavailableMessage = "We couldn't reach the server. Please check that the backend is running and try again.";
export const sessionExpiredEventName = 'sweety:session-expired';

const apiBaseUrl = (import.meta.env?.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');
const tokenKey = 'sweety-auth-token';
const userKey = 'sweety-auth-user';

export class ApiRequestError extends Error {
  constructor(message, { status = 0, retryable = false } = {}) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.retryable = retryable;
  }
}

export function getStoredToken() {
  if (typeof localStorage === 'undefined' || typeof sessionStorage === 'undefined') return '';
  return localStorage.getItem(tokenKey) || sessionStorage.getItem(tokenKey) || '';
}

export function getStoredUser() {
  if (typeof localStorage === 'undefined' || typeof sessionStorage === 'undefined') return null;
  const storedUser = localStorage.getItem(userKey) || sessionStorage.getItem(userKey);
  if (!storedUser) return null;
  try {
    return JSON.parse(storedUser);
  } catch {
    return null;
  }
}

export function storeAuthSession(token, user, remember = false) {
  localStorage.removeItem(tokenKey);
  localStorage.removeItem(userKey);
  sessionStorage.removeItem(tokenKey);
  sessionStorage.removeItem(userKey);
  const destination = remember ? localStorage : sessionStorage;
  destination.setItem(tokenKey, token);
  destination.setItem(userKey, JSON.stringify(user));
}

export function clearAuthSession() {
  if (typeof localStorage === 'undefined' || typeof sessionStorage === 'undefined') return;
  [localStorage, sessionStorage].forEach((storage) => {
    storage.removeItem(tokenKey);
    storage.removeItem(userKey);
    storage.removeItem('sweety-demo-user');
    for (const key of Object.keys(storage)) {
      if (key.startsWith('sweety-mock-readings:')) storage.removeItem(key);
    }
  });
}

export function clearLegacyDemoData() {
  if (typeof localStorage === 'undefined' || typeof sessionStorage === 'undefined') return;
  [localStorage, sessionStorage].forEach((storage) => {
    storage.removeItem('sweety-demo-user');
    for (const key of Object.keys(storage)) {
      if (key.startsWith('sweety-mock-readings:')) storage.removeItem(key);
    }
  });
}

export function slotToApiValue(slot) {
  if (Number.isInteger(slot) && readingSlots[slot]) return readingSlots[slot];
  return slot;
}

export function slotFromApiValue(slot) {
  if (Number.isInteger(slot)) return readingSlots[slot] || '';
  return slot;
}

function mapReading(reading) {
  return { ...reading, slot: slotFromApiValue(reading.slot), value: Number(reading.value) };
}

async function parseJsonResponse(response) {
  if (response.status === 204) return null;
  const requestSucceeded = response.ok;
  const contentType = response.headers.get('content-type') || '';
  if (!/^[\w.+-]+\/(?:[\w.+-]+\+)?json(?:\s*;|$)/i.test(contentType.trim())) {
    throw new ApiRequestError(serverUnavailableMessage, { status: response.status, retryable: true });
  }

  let responseData;
  try {
    responseData = await response.json();
  } catch {
    throw new ApiRequestError(serverUnavailableMessage, { status: response.status, retryable: true });
  }

  if (!requestSucceeded) {
    const message = typeof responseData?.message === 'string' && responseData.message
      ? responseData.message
      : serverUnavailableMessage;
    throw new ApiRequestError(message, { status: response.status, retryable: !responseData?.message });
  }
  return responseData;
}

export async function requestApi(path, options = {}, { protectedRequest = false, fetchImplementation = globalThis.fetch } = {}) {
  const headers = { Accept: 'application/json', ...options.headers };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (protectedRequest) {
    const token = getStoredToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetchImplementation(`${apiBaseUrl}${path}`, {
      ...options,
      headers,
      body: options.body === undefined || typeof options.body === 'string' ? options.body : JSON.stringify(options.body),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiRequestError(serverUnavailableMessage, { retryable: true });
  }

  if (protectedRequest && response.status === 401) {
    clearAuthSession();
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(sessionExpiredEventName));
    throw new ApiRequestError(expiredSessionMessage, { status: 401 });
  }
  return parseJsonResponse(response);
}

export function getJson(path, options = {}, fetchImplementation = globalThis.fetch) {
  return requestApi(path, { ...options, method: 'GET' }, { protectedRequest: true, fetchImplementation });
}

export function loginUser({ email, password, remember = false }) {
  return requestApi('/auth/login', { method: 'POST', body: { email, password, remember } });
}

export function registerUser({ name, email, password }) {
  return requestApi('/auth/register', { method: 'POST', body: { name, email, password } });
}

export async function getReadings({ date, from, to, signal } = {}) {
  const query = new URLSearchParams();
  if (date) query.set('date', date);
  if (from) query.set('from', from);
  if (to) query.set('to', to);
  const queryString = query.toString();
  const responseData = await requestApi(`/readings${queryString ? `?${queryString}` : ''}`, { signal }, { protectedRequest: true });
  const readings = Array.isArray(responseData) ? responseData : responseData?.data;
  if (!Array.isArray(readings)) throw new ApiRequestError(serverUnavailableMessage);
  return readings.map(mapReading);
}

export async function createReading(reading) {
  const savedReading = await requestApi('/readings', { method: 'POST', body: { ...reading, slot: slotToApiValue(reading.slot) } }, { protectedRequest: true });
  return mapReading(savedReading);
}

export async function updateReading(reading) {
  const savedReading = await requestApi(`/readings/${encodeURIComponent(reading.id)}`, { method: 'PUT', body: { ...reading, slot: slotToApiValue(reading.slot) } }, { protectedRequest: true });
  return mapReading(savedReading);
}

export function deleteReading(readingId) {
  return requestApi(`/readings/${encodeURIComponent(readingId)}`, { method: 'DELETE' }, { protectedRequest: true });
}

export async function getReports(date, signal) {
  const reportData = await requestApi(`/reports?date=${encodeURIComponent(date)}`, { signal }, { protectedRequest: true });
  return {
    ...reportData,
    daily: { ...reportData.daily, readings: (reportData.daily?.readings || []).map(mapReading) },
  };
}

export async function getRangeReport(from, to, signal) {
  const responseData = await requestApi(`/reports/range?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, { signal }, { protectedRequest: true });
  return { ...responseData, readings: responseData.readings.map(mapReading) };
}
