export const reportLoadErrorMessage = "We couldn't load this report. Please try again.";
export const expiredSessionMessage = 'Your session has expired. Please log in again.';

export class ApiRequestError extends Error {
  constructor(message, { status = 0, retryable = false } = {}) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.retryable = retryable;
  }
}

export async function getJson(url, options = {}, fetchImplementation = fetch) {
  let response;
  try {
    response = await fetchImplementation(url, { ...options, method: 'GET', headers: { Accept: 'application/json', ...options.headers } });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiRequestError(reportLoadErrorMessage, { retryable: true });
  }

  if (response.status === 401) throw new ApiRequestError(expiredSessionMessage, { status: 401 });

  const contentType = response.headers.get('content-type') || '';
  if (!/^[\w.+-]+\/(?:[\w.+-]+\+)?json(?:\s*;|$)/i.test(contentType.trim())) {
    throw new ApiRequestError(reportLoadErrorMessage, { status: response.status, retryable: true });
  }

  if (!response.ok) {
    let errorData;
    try {
      errorData = await response.json();
    } catch {
      throw new ApiRequestError(reportLoadErrorMessage, { status: response.status, retryable: true });
    }
    const message = typeof errorData?.message === 'string' && errorData.message
      ? errorData.message
      : reportLoadErrorMessage;
    throw new ApiRequestError(message, { status: response.status, retryable: !errorData?.message });
  }

  let responseData;
  try {
    responseData = await response.json();
  } catch {
    throw new ApiRequestError(reportLoadErrorMessage, { status: response.status, retryable: true });
  }

  return responseData;
}
